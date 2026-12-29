
const {
    getSubscriptionSummary,
} = require("../services/entitlementService");

const Therapist = require("../models/Therapist");
const TherapistSubscriptionPayment = require("../models/TherapistSubscriptionPayment");

const getMySubscription = async (req, res) => {
    try {
        const summary = await getSubscriptionSummary(req.user.id);

        const therapist = await Therapist.findById(req.user.id)
            .select("currentSubscriptionPaymentId");

        let payment = null;

        if (therapist?.currentSubscriptionPaymentId) {
            payment = await TherapistSubscriptionPayment.findOne({
                _id: therapist.currentSubscriptionPaymentId,
                therapistId: req.user.id,
                status: "paid",
                activationStatus: "completed",
            }).select(
                "plan amount currency razorpayPaymentId paidAt subscriptionStartDate subscriptionEndDate"
            );
        }

        // Fallback for older subscription records.
        if (!payment && summary.tier !== "free") {
            payment = await TherapistSubscriptionPayment.findOne({
                therapistId: req.user.id,
                status: "paid",
                activationStatus: "completed",
            })
                .sort({ paidAt: -1 })
                .select(
                    "plan amount currency razorpayPaymentId paidAt subscriptionStartDate subscriptionEndDate"
                );
        }

        return res.status(200).json({
            success: true,
            data: {
                ...summary,
                payment: payment
                    ? {
                        // MongoDB document ID used for invoice downloads.
                        paymentId: payment._id,

                        plan: payment.plan,
                        amount: payment.amount,
                        currency: payment.currency,
                        razorpayPaymentId: payment.razorpayPaymentId,
                        paidAt: payment.paidAt,
                        subscriptionStartDate: payment.subscriptionStartDate,
                        subscriptionEndDate: payment.subscriptionEndDate,
                    }
                    : null,
            },
        });
    } catch (error) {
        console.error("Get subscription error:", error);

        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.statusCode
                ? error.message
                : "Unable to fetch subscription details",
        });
    }
};

module.exports = {
    getMySubscription,
};
