
const crypto = require("crypto");
const Razorpay = require("razorpay");

const Therapist = require("../models/Therapist");
const TherapistSubscriptionPayment = require("../models/TherapistSubscriptionPayment");

const subscriptionTierConfig = require("../config/subscriptionTierConfig");

const {
    createNotification,
} = require("../services/notificationService");

const getRazorpay = () => {
    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (
        !keyId ||
        !keySecret ||
        keyId.includes("PLACEHOLDER") ||
        keySecret.includes("PLACEHOLDER")
    ) {
        const error = new Error("Razorpay credentials are not configured");
        error.statusCode = 500;
        throw error;
    }

    return new Razorpay({
        key_id: keyId,
        key_secret: keySecret,
    });
};

// Create subscription upgrade notification.
// Notification failure must not undo a successful payment.
const sendSubscriptionUpgradeNotification = async (
    therapistId,
    subscriptionPayment
) => {
    try {
        const planName =
            subscriptionTierConfig[subscriptionPayment.plan].name;

        await createNotification({
            therapistId,
            recipientId: therapistId,
            recipientRole: "therapist",
            type: "system",
            title: "Subscription upgraded successfully",
            message: `Your subscription has been upgraded to ${planName}. Your plan is active for 30 days.`,
            actionUrl: "/therapist/dashboard",
            relatedId: subscriptionPayment._id,
            idempotencyKey: `subscription-upgraded:${subscriptionPayment._id}`,
        });
    } catch (error) {
        console.error(
            "Subscription upgrade notification error:",
            error
        );
    }
};

// Create Razorpay order for therapist subscription
const createSubscriptionOrder = async (req, res) => {
    try {
        const therapistId = req.user.id;
        const { plan } = req.body;

        if (!["pro", "premium"].includes(plan)) {
            return res.status(400).json({
                success: false,
                message: "Please select a valid subscription plan",
            });
        }

        const therapist = await Therapist.findById(therapistId);

        if (!therapist) {
            return res.status(404).json({
                success: false,
                message: "Therapist not found",
            });
        }

        const selectedPlan = subscriptionTierConfig[plan];

        if (!selectedPlan || !selectedPlan.price) {
            return res.status(400).json({
                success: false,
                message: "Invalid subscription plan configuration",
            });
        }

        const amount = selectedPlan.price * 100;

        const razorpay = getRazorpay();

        const order = await razorpay.orders.create({
            amount,
            currency: "INR",
            receipt: `sub_${Date.now()}`,
            notes: {
                therapistId: therapistId.toString(),
                plan,
                purpose: "therapist_subscription",
            },
        });

        const subscriptionPayment =
            await TherapistSubscriptionPayment.create({
                therapistId,
                plan,
                amount,
                currency: "INR",
                gateway: "razorpay",
                razorpayOrderId: order.id,
                status: "created",
                activationStatus: "pending",
            });

        return res.status(201).json({
            success: true,
            message: "Subscription payment order created",
            data: {
                paymentRecordId: subscriptionPayment._id,
                orderId: order.id,
                amount: order.amount,
                currency: order.currency,
                keyId: process.env.RAZORPAY_KEY_ID,
                plan,
                planName: selectedPlan.name,
            },
        });
    } catch (error) {
        console.error("Create subscription order error:", error);

        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.statusCode
                ? error.message
                : "Unable to create subscription payment order",
        });
    }
};

// Verify Razorpay payment and activate subscription
const verifySubscriptionPayment = async (req, res) => {
    try {
        const therapistId = req.user.id;

        const {
            razorpay_order_id,
            razorpay_payment_id,
            razorpay_signature,
        } = req.body;

        if (
            !razorpay_order_id ||
            !razorpay_payment_id ||
            !razorpay_signature
        ) {
            return res.status(400).json({
                success: false,
                message: "Payment verification details are incomplete",
            });
        }

        const subscriptionPayment =
            await TherapistSubscriptionPayment.findOne({
                therapistId,
                razorpayOrderId: razorpay_order_id,
            });

        if (!subscriptionPayment) {
            return res.status(404).json({
                success: false,
                message: "Subscription payment record not found",
            });
        }

        // Already activated: do not extend the subscription again.
        if (
            subscriptionPayment.status === "paid" &&
            subscriptionPayment.activationStatus === "completed"
        ) {
            await sendSubscriptionUpgradeNotification(
                therapistId,
                subscriptionPayment
            );

            return res.status(200).json({
                success: true,
                message: "Subscription is already activated",
                data: {
                    plan: subscriptionPayment.plan,
                    subscriptionStartDate:
                        subscriptionPayment.subscriptionStartDate,
                    subscriptionEndDate:
                        subscriptionPayment.subscriptionEndDate,
                },
            });
        }

        if (subscriptionPayment.status === "failed") {
            return res.status(400).json({
                success: false,
                message: "This subscription payment has already failed",
            });
        }

        const keySecret = process.env.RAZORPAY_KEY_SECRET;

        if (
            !keySecret ||
            keySecret.includes("PLACEHOLDER")
        ) {
            return res.status(500).json({
                success: false,
                message: "Razorpay credentials are not configured",
            });
        }

        // Verify Razorpay signature.
        const generatedSignature = crypto
            .createHmac("sha256", keySecret)
            .update(`${razorpay_order_id}|${razorpay_payment_id}`)
            .digest("hex");

        const generatedBuffer = Buffer.from(
            generatedSignature,
            "hex"
        );

        const receivedBuffer = Buffer.from(
            razorpay_signature,
            "hex"
        );

        if (
            generatedBuffer.length !== receivedBuffer.length ||
            !crypto.timingSafeEqual(
                generatedBuffer,
                receivedBuffer
            )
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid payment signature",
            });
        }

        const razorpay = getRazorpay();

        // Confirm payment status directly with Razorpay.
        const razorpayPayment =
            await razorpay.payments.fetch(razorpay_payment_id);

        if (
            razorpayPayment.order_id !== razorpay_order_id ||
            razorpayPayment.status !== "captured" ||
            razorpayPayment.amount !== subscriptionPayment.amount ||
            razorpayPayment.currency !== subscriptionPayment.currency
        ) {
            return res.status(400).json({
                success: false,
                message: "Payment could not be verified as captured",
            });
        }

        // Prevent attaching a different payment to an already-paid order.
        if (
            subscriptionPayment.status === "paid" &&
            subscriptionPayment.razorpayPaymentId !== razorpay_payment_id
        ) {
            return res.status(400).json({
                success: false,
                message: "Payment ID does not match this subscription order",
            });
        }

        const now = new Date();

        // Preserve the original payment date during retry.
        const paidAt = subscriptionPayment.paidAt || now;

        const subscriptionStartDate = paidAt;

        const subscriptionEndDate = new Date(
            subscriptionStartDate.getTime() +
            30 * 24 * 60 * 60 * 1000
        );

        const therapist = await Therapist.findById(therapistId);

        if (!therapist) {
            return res.status(404).json({
                success: false,
                message: "Therapist not found",
            });
        }

        // Save the payment as paid.
        subscriptionPayment.status = "paid";
        subscriptionPayment.razorpayPaymentId =
            razorpay_payment_id;
        subscriptionPayment.paidAt = paidAt;
        subscriptionPayment.subscriptionStartDate =
            subscriptionStartDate;
        subscriptionPayment.subscriptionEndDate =
            subscriptionEndDate;

        await subscriptionPayment.save();

        // Immediately replace the therapist's previous plan.
        therapist.tier = subscriptionPayment.plan;
        therapist.subscriptionStatus = "active";
        therapist.subscriptionStartDate = subscriptionStartDate;
        therapist.subscriptionEndDate = subscriptionEndDate;
        therapist.currentSubscriptionPaymentId =
            subscriptionPayment._id;

        await therapist.save();

        // Mark activation completed only after therapist update.
        subscriptionPayment.activationStatus = "completed";

        await subscriptionPayment.save();

        // Notify therapist after successful activation.
        await sendSubscriptionUpgradeNotification(
            therapistId,
            subscriptionPayment
        );

        return res.status(200).json({
            success: true,
            message: `${subscriptionTierConfig[subscriptionPayment.plan].name} subscription activated successfully`,
            data: {
                plan: subscriptionPayment.plan,
                planName:
                    subscriptionTierConfig[subscriptionPayment.plan].name,
                subscriptionStartDate,
                subscriptionEndDate,
            },
        });
    } catch (error) {
        console.error("Verify subscription payment error:", error);

        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.statusCode
                ? error.message
                : "Unable to verify subscription payment",
        });
    }
};

module.exports = {
    createSubscriptionOrder,
    verifySubscriptionPayment,
};
