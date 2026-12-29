
const crypto = require("crypto");
const mongoose = require("mongoose");
const Razorpay = require("razorpay");

const Payment = require("../models/Payment");
const Session = require("../models/Session");
const Client = require("../models/Client");
const SessionPackage = require("../models/SessionPackage");
const ClientPackage = require("../models/ClientPackage");

const {
    reserveClientSlot,
    releaseClientSlot,
} = require("../services/clientSlotReservationService");

const {
    activatePaidPackage,
} = require("../services/packageActivationService");

const {
    sendPackagePurchaseNotifications,
} = require("../services/packagePurchaseNotificationService");

const {
    createNotification,
} = require("../services/notificationService");

const getRazorpay = () => {
    if (
        !process.env.RAZORPAY_KEY_ID ||
        !process.env.RAZORPAY_KEY_SECRET ||
        process.env.RAZORPAY_KEY_ID === "PLACEHOLDER" ||
        process.env.RAZORPAY_KEY_SECRET === "PLACEHOLDER"
    ) {
        throw new Error("Razorpay credentials are not configured");
    }

    return new Razorpay({
        key_id: process.env.RAZORPAY_KEY_ID,
        key_secret: process.env.RAZORPAY_KEY_SECRET,
    });
};

// All monetary values are stored in paise.
const calculatePaymentAmounts = (amount) => {
    const feePercentage = Number(
        process.env.PLATFORM_FEE_PERCENT || 0
    );

    if (
        !Number.isFinite(feePercentage) ||
        feePercentage < 0 ||
        feePercentage > 100
    ) {
        throw new Error("Invalid platform fee configuration");
    }

    const platformFee = Math.round(
        (amount * feePercentage) / 100
    );

    return {
        platformFee,
        netAmount: amount - platformFee,
    };
};

// Release a reservation only when no pending or paid package payment needs it.
const releaseReservationIfUnused = async (
    therapistId,
    clientAccountId
) => {
    const pendingPackages = await ClientPackage.find({
        therapistId,
        clientAccountId,
        status: "pending",
    }).select("_id");

    const packageIds = pendingPackages.map(
        (item) => item._id
    );

    if (packageIds.length > 0) {
        const pendingPayment = await Payment.exists({
            clientPackageId: { $in: packageIds },
            status: { $in: ["created", "paid"] },
            gateway: "razorpay",
            activationStatus: { $ne: "failed" },
        });

        if (pendingPayment) return;
    }

    await releaseClientSlot(
        therapistId,
        clientAccountId
    );
};

// Send appointment notifications after payment and confirmation.
const sendAppointmentBookingNotifications = async (paymentId) => {
    try {
        const payment = await Payment.findById(paymentId);

        if (
            !payment ||
            payment.status !== "paid" ||
            !payment.sessionId ||
            payment.clientPackageId
        ) {
            return;
        }

        const session = await Session.findOne({
            _id: payment.sessionId,
            therapistId: payment.therapistId,
            status: "confirmed",
        });

        if (!session) return;

        const client = await Client.findOne({
            _id: session.clientId,
            therapistId: payment.therapistId,
            clientAccountId: payment.clientAccountId,
        });

        if (!client || !client.clientAccountId) return;

        const clientName = client.name || "Your client";
        const serviceName = session.serviceName || "your session";

        await Promise.all([
            createNotification({
                therapistId: payment.therapistId,
                recipientId: payment.therapistId,
                recipientRole: "therapist",
                clientId: client._id,
                type: "appointment",
                title: "New Appointment Booked",
                message: `${clientName} successfully booked ${serviceName} and completed the payment.`,
                actionUrl: "/therapist-dashboard",
                relatedId: session._id,
                idempotencyKey: `appointment-booking:${session._id}:therapist`,
            }),

            createNotification({
                therapistId: payment.therapistId,
                recipientId: client.clientAccountId,
                recipientRole: "client",
                clientId: client._id,
                type: "appointment",
                title: "Appointment Booking Confirmed",
                message: `Your ${serviceName} appointment has been confirmed successfully.`,
                actionUrl: "/client-dashboard",
                relatedId: session._id,
                idempotencyKey: `appointment-booking:${session._id}:client`,
            }),
        ]);
    } catch (error) {
        console.error(
            "Appointment booking notification error:",
            error
        );
    }
};

// Create Razorpay order for an appointment.
const createPaymentOrder = async (req, res) => {
    try {
        const { sessionId } = req.body;

        if (!sessionId) {
            return res.status(400).json({
                success: false,
                message: "Appointment ID is required",
            });
        }

        if (!mongoose.Types.ObjectId.isValid(sessionId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid appointment ID",
            });
        }

        let razorpay;

        try {
            razorpay = getRazorpay();
        } catch (error) {
            return res.status(503).json({
                success: false,
                message: "Payment service is not configured",
            });
        }

        const session = await Session.findById(sessionId);

        if (!session || session.status !== "pending") {
            return res.status(404).json({
                success: false,
                message: "Pending appointment not found",
            });
        }

        const client = await Client.findOne({
            _id: session.clientId,
            clientAccountId: req.user.id,
        });

        if (!client) {
            return res.status(403).json({
                success: false,
                message: "You cannot pay for this appointment",
            });
        }

        if (
            !Number.isSafeInteger(session.price) ||
            session.price <= 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid appointment amount",
            });
        }

        const existingPayment = await Payment.findOne({
            sessionId: session._id,
        });

        if (existingPayment?.status === "paid") {
            return res.status(409).json({
                success: false,
                message: "This appointment has already been paid",
            });
        }

        if (existingPayment?.gateway === "mock") {
            return res.status(409).json({
                success: false,
                message: "This appointment has a previous simulated payment record",
            });
        }

        const { platformFee, netAmount } =
            calculatePaymentAmounts(session.price);

        let payment = existingPayment;
        let order;

        if (
            payment &&
            payment.status === "created" &&
            payment.razorpayOrderId &&
            payment.amount === session.price &&
            payment.currency === "INR"
        ) {
            order = {
                id: payment.razorpayOrderId,
                amount: payment.amount,
                currency: payment.currency,
            };
        } else {
            order = await razorpay.orders.create({
                amount: session.price,
                currency: "INR",
                receipt: `session_${session._id}`,
            });

            if (payment) {
                payment.amount = session.price;
                payment.platformFee = platformFee;
                payment.netAmount = netAmount;
                payment.currency = "INR";
                payment.gateway = "razorpay";
                payment.razorpayOrderId = order.id;
                payment.razorpayPaymentId = null;
                payment.gatewayTransactionId = null;
                payment.status = "created";
                payment.paidAt = null;
                payment.activationStatus = "not_required";
                payment.activationFailureReason = null;
                payment.activationAttempts = 0;
                payment.activationCompletedAt = null;
                payment.activationFailedAt = null;
                payment.processedWebhookEvents = [];

                await payment.save();
            } else {
                payment = await Payment.create({
                    sessionId: session._id,
                    therapistId: session.therapistId,
                    clientAccountId: req.user.id,
                    amount: session.price,
                    platformFee,
                    netAmount,
                    currency: "INR",
                    gateway: "razorpay",
                    razorpayOrderId: order.id,
                    status: "created",
                    activationStatus: "not_required",
                });
            }
        }

        return res.status(201).json({
            success: true,
            message: "Razorpay order created",
            data: {
                paymentId: payment._id,
                orderId: order.id,
                amount: order.amount,
                currency: order.currency,
                keyId: process.env.RAZORPAY_KEY_ID,
                platformFee: payment.platformFee,
                netAmount: payment.netAmount,
            },
        });
    } catch (error) {
        console.error("Create payment order error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to create payment order",
        });
    }
};

// Create Razorpay order for a session package.
const createPackagePaymentOrder = async (req, res) => {
    let reservationAttempted = false;
    let reservationTherapistId = null;

    try {
        const { packageId } = req.body;

        if (
            !packageId ||
            !mongoose.Types.ObjectId.isValid(packageId)
        ) {
            return res.status(400).json({
                success: false,
                message: "Valid package ID is required",
            });
        }

        let razorpay;

        try {
            razorpay = getRazorpay();
        } catch (error) {
            return res.status(503).json({
                success: false,
                message: "Payment service is not configured",
            });
        }

        const sessionPackage = await SessionPackage.findOne({
            _id: packageId,
            isActive: true,
        });

        if (!sessionPackage) {
            return res.status(404).json({
                success: false,
                message: "Active session package not found",
            });
        }

        if (
            ![3, 6, 12].includes(sessionPackage.totalSessions) ||
            !Number.isSafeInteger(sessionPackage.totalPrice) ||
            sessionPackage.totalPrice <= 0 ||
            !Number.isSafeInteger(sessionPackage.validityDays) ||
            sessionPackage.validityDays <= 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid session package configuration",
            });
        }

        let clientPackage = await ClientPackage.findOne({
            packageId: sessionPackage._id,
            clientAccountId: req.user.id,
            therapistId: sessionPackage.therapistId,
            status: "pending",
        });

        let payment = null;

        if (clientPackage) {
            payment = await Payment.findOne({
                clientPackageId: clientPackage._id,
            }).sort({ createdAt: -1 });
        }

        if (payment?.gateway === "mock") {
            return res.status(409).json({
                success: false,
                message: "This package has a previous simulated payment record",
            });
        }

        // Never reuse a payment that has already been captured.
        if (payment?.status === "paid") {
            return res.status(409).json({
                success: false,
                message:
                    "This payment has already been captured. Please contact support if activation or refund is pending.",
            });
        }

        // A failed or uncertain refund needs reconciliation first.
        if (
            payment &&
            ["pending", "processed", "failed"].includes(
                payment.refundStatus
            )
        ) {
            return res.status(409).json({
                success: false,
                message:
                    "The previous purchase has a refund record. Please contact support before purchasing again.",
            });
        }

        // A completed full refund can have a new payment record.
        if (
            payment?.status === "refunded" &&
            payment.refundStatus === "processed"
        ) {
            payment = null;
        }

        reservationTherapistId = sessionPackage.therapistId;
        reservationAttempted = true;

        await reserveClientSlot(
            sessionPackage.therapistId,
            req.user.id
        );

        const { platformFee, netAmount } =
            calculatePaymentAmounts(sessionPackage.totalPrice);

        let order;

        if (
            payment &&
            payment.status === "created" &&
            payment.razorpayOrderId &&
            payment.amount === sessionPackage.totalPrice &&
            payment.currency === "INR"
        ) {
            order = {
                id: payment.razorpayOrderId,
                amount: payment.amount,
                currency: payment.currency,
            };

            payment.activationStatus = "pending";
            payment.activationFailureReason = null;
            payment.activationAttempts = 0;
            payment.activationCompletedAt = null;
            payment.activationFailedAt = null;

            await payment.save();
        } else {
            order = await razorpay.orders.create({
                amount: sessionPackage.totalPrice,
                currency: "INR",
                receipt: `package_${sessionPackage._id}_${Date.now()}`,
            });

            if (!clientPackage) {
                clientPackage = await ClientPackage.create({
                    packageId: sessionPackage._id,
                    therapistId: sessionPackage.therapistId,
                    clientAccountId: req.user.id,
                    totalSessions: sessionPackage.totalSessions,
                    validityDays: sessionPackage.validityDays,
                    usedSessions: 0,
                    remainingSessions: sessionPackage.totalSessions,
                    totalAmount: sessionPackage.totalPrice,
                    purchaseDate: null,
                    expiryDate: null,
                    status: "pending",
                });
            } else {
                clientPackage.totalSessions =
                    sessionPackage.totalSessions;

                clientPackage.validityDays =
                    sessionPackage.validityDays;

                clientPackage.usedSessions = 0;

                clientPackage.remainingSessions =
                    sessionPackage.totalSessions;

                clientPackage.totalAmount =
                    sessionPackage.totalPrice;

                clientPackage.purchaseDate = null;
                clientPackage.expiryDate = null;
                clientPackage.status = "pending";

                await clientPackage.save();
            }

            if (payment) {
                payment.amount = sessionPackage.totalPrice;
                payment.platformFee = platformFee;
                payment.netAmount = netAmount;
                payment.currency = "INR";
                payment.gateway = "razorpay";
                payment.razorpayOrderId = order.id;
                payment.razorpayPaymentId = null;
                payment.gatewayTransactionId = null;
                payment.status = "created";
                payment.paidAt = null;
                payment.activationStatus = "pending";
                payment.activationFailureReason = null;
                payment.activationAttempts = 0;
                payment.activationCompletedAt = null;
                payment.activationFailedAt = null;
                payment.refundId = null;
                payment.refundAmount = 0;
                payment.refundStatus = "not_requested";
                payment.refundReason = null;
                payment.refundInitiatedAt = null;
                payment.refundedAt = null;
                payment.refundFailureReason = null;
                payment.processedWebhookEvents = [];

                await payment.save();
            } else {
                payment = await Payment.create({
                    clientPackageId: clientPackage._id,
                    therapistId: sessionPackage.therapistId,
                    clientAccountId: req.user.id,
                    amount: sessionPackage.totalPrice,
                    platformFee,
                    netAmount,
                    currency: "INR",
                    gateway: "razorpay",
                    razorpayOrderId: order.id,
                    status: "created",
                    activationStatus: "pending",
                });
            }
        }

        return res.status(201).json({
            success: true,
            message: "Package payment order created",
            data: {
                paymentId: payment._id,
                clientPackageId: clientPackage._id,
                orderId: order.id,
                amount: order.amount,
                currency: order.currency,
                keyId: process.env.RAZORPAY_KEY_ID,
                platformFee: payment.platformFee,
                netAmount: payment.netAmount,
                totalSessions: clientPackage.totalSessions,
                validityDays: clientPackage.validityDays,
                expiryDate: clientPackage.expiryDate,
            },
        });
    } catch (error) {
        console.error("Create package payment order error:", error);

        if (reservationAttempted && reservationTherapistId) {
            try {
                await releaseReservationIfUnused(
                    reservationTherapistId,
                    req.user.id
                );
            } catch (releaseError) {
                console.error(
                    "Client slot reservation cleanup error:",
                    releaseError
                );
            }
        }

        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.statusCode
                ? error.message
                : "Unable to create package payment order",
            code: error.code || undefined,
        });
    }
};

// Verify Razorpay payment.
const verifyPayment = async (req, res) => {
    try {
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
                message: "Payment verification details are required",
            });
        }

        if (!/^[a-f0-9]{64}$/i.test(razorpay_signature)) {
            return res.status(400).json({
                success: false,
                message: "Invalid payment signature format",
            });
        }

        const payment = await Payment.findOne({
            razorpayOrderId: razorpay_order_id,
            clientAccountId: req.user.id,
            gateway: "razorpay",
        });

        if (!payment) {
            return res.status(404).json({
                success: false,
                message: "Payment record not found",
            });
        }

        if (
            payment.status === "paid" &&
            payment.razorpayPaymentId !== razorpay_payment_id
        ) {
            return res.status(409).json({
                success: false,
                message: "This order has already been paid",
            });
        }

        const expectedSignature = crypto
            .createHmac(
                "sha256",
                process.env.RAZORPAY_KEY_SECRET
            )
            .update(
                `${razorpay_order_id}|${razorpay_payment_id}`
            )
            .digest("hex");

        const received = Buffer.from(razorpay_signature, "hex");
        const expected = Buffer.from(expectedSignature, "hex");

        if (
            received.length !== expected.length ||
            !crypto.timingSafeEqual(received, expected)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid payment signature",
            });
        }

        const razorpay = getRazorpay();

        const razorpayPayment = await razorpay.payments.fetch(
            razorpay_payment_id
        );

        if (
            razorpayPayment.order_id !== razorpay_order_id ||
            razorpayPayment.status !== "captured" ||
            razorpayPayment.amount !== payment.amount ||
            razorpayPayment.currency !== payment.currency
        ) {
            return res.status(400).json({
                success: false,
                message: "Payment has not been captured or details do not match",
            });
        }

        // Save the captured payment before attempting activation.
        if (payment.status !== "paid") {
            const updatedPayment = await Payment.findOneAndUpdate(
                {
                    _id: payment._id,
                    status: "created",
                },
                {
                    $set: {
                        status: "paid",
                        razorpayPaymentId: razorpay_payment_id,
                        gatewayTransactionId: razorpay_payment_id,
                        paidAt: new Date(),
                        activationStatus: payment.clientPackageId
                            ? "pending"
                            : "not_required",
                    },
                },
                {
                    new: true,
                }
            );

            if (!updatedPayment) {
                const latestPayment = await Payment.findById(
                    payment._id
                );

                if (
                    latestPayment?.status !== "paid" ||
                    latestPayment.razorpayPaymentId !==
                        razorpay_payment_id
                ) {
                    return res.status(409).json({
                        success: false,
                        message: "Payment could not be recorded",
                    });
                }
            }
        }

        // Activate a package after its payment is recorded.
        if (payment.clientPackageId) {
            const activationResult = await activatePaidPackage(
                payment._id
            );

            if (
                activationResult.activationStatus === "completed"
            ) {
                await sendPackagePurchaseNotifications(payment._id);

                return res.status(200).json({
                    success: true,
                    message: "Payment verified and package activated",
                    activationStatus: "completed",
                });
            }

            return res.status(202).json({
                success: true,
                message: activationResult.message,
                activationStatus:
                    activationResult.activationStatus,
                refundStatus:
                    activationResult.refundStatus || undefined,
            });
        }

        // Confirm an appointment after its payment is recorded.
        if (payment.sessionId) {
            const dbSession = await mongoose.startSession();

            try {
                await dbSession.withTransaction(async () => {
                    const session = await Session.findOne({
                        _id: payment.sessionId,
                        status: {
                            $in: ["pending", "confirmed"],
                        },
                    }).session(dbSession);

                    if (!session) {
                        throw new Error(
                            "Appointment is no longer eligible for confirmation"
                        );
                    }

                    if (session.status === "pending") {
                        session.status = "confirmed";

                        await session.save({
                            session: dbSession,
                        });
                    }
                });
            } finally {
                await dbSession.endSession();
            }

            await sendAppointmentBookingNotifications(payment._id);

            return res.status(200).json({
                success: true,
                message: "Payment verified and appointment confirmed",
            });
        }

        return res.status(400).json({
            success: false,
            message: "Payment has no associated appointment or package",
        });
    } catch (error) {
        console.error("Verify payment error:", error);

        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.statusCode
                ? error.message
                : "Unable to verify payment",
            code: error.code || undefined,
        });
    }
};

module.exports = {
    createPaymentOrder,
    createPackagePaymentOrder,
    verifyPayment,
};
