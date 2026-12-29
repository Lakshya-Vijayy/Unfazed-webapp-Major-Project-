
const crypto = require("crypto");
const mongoose = require("mongoose");

const Payment = require("../models/Payment");
const Session = require("../models/Session");
const Client = require("../models/Client");
const ClientPackage = require("../models/ClientPackage");

const {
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

// Release a reservation only when no other payment needs it.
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

// Send appointment booking notifications.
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

        const appointment = await Session.findOne({
            _id: payment.sessionId,
            therapistId: payment.therapistId,
            status: "confirmed",
        });

        if (!appointment) return;

        const client = await Client.findOne({
            _id: appointment.clientId,
            therapistId: payment.therapistId,
            clientAccountId: payment.clientAccountId,
        });

        if (!client || !client.clientAccountId) return;

        const clientName = client.name || "Your client";
        const serviceName =
            appointment.serviceName || "your session";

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
                relatedId: appointment._id,
                idempotencyKey: `appointment-booking:${appointment._id}:therapist`,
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
                relatedId: appointment._id,
                idempotencyKey: `appointment-booking:${appointment._id}:client`,
            }),
        ]);
    } catch (error) {
        console.error(
            "Appointment booking notification error:",
            error
        );
    }
};

// Send refund notifications.
const sendRefundNotifications = async (
    payment,
    refund,
    eventType
) => {
    const appointment = payment.sessionId
        ? await Session.findById(payment.sessionId)
        : null;

    const client = await Client.findOne({
        therapistId: payment.therapistId,
        clientAccountId: payment.clientAccountId,
    });

    const clientId =
        appointment?.clientId || client?._id || null;

    const relatedId =
        payment.sessionId || payment.clientPackageId;

    const refundAmount = (
        Number(refund.amount || payment.refundAmount || 0) / 100
    ).toFixed(2);

    const purchaseType = payment.clientPackageId
        ? "package purchase"
        : "appointment";

    let title;
    let message;

    if (eventType === "refund.created") {
        title = "Refund Initiated";
        message = `A refund of ₹${refundAmount} has been initiated for your ${purchaseType}.`;
    } else if (eventType === "refund.processed") {
        title = "Refund Processed Successfully";
        message = `Your refund of ₹${refundAmount} has been successfully processed for your ${purchaseType}.`;
    } else if (eventType === "refund.failed") {
        title = "Refund Failed";
        message = `Your refund of ₹${refundAmount} could not be processed. Please contact support for assistance.`;
    } else {
        return;
    }

    if (!refund.id) {
        throw new Error("Refund ID missing for notification");
    }

    const notificationKey = `refund:${refund.id}:${eventType}`;

    await Promise.all([
        createNotification({
            therapistId: payment.therapistId,
            recipientId: payment.therapistId,
            recipientRole: "therapist",
            clientId,
            type: "payment",
            title,
            message: `Client refund update: ${message}`,
            actionUrl: "/therapist-dashboard",
            relatedId,
            idempotencyKey: `${notificationKey}:therapist`,
        }),

        createNotification({
            therapistId: payment.therapistId,
            recipientId: payment.clientAccountId,
            recipientRole: "client",
            clientId,
            type: "payment",
            title,
            message,
            actionUrl: "/client-dashboard",
            relatedId,
            idempotencyKey: `${notificationKey}:client`,
        }),
    ]);
};

// Process refund webhook events.
const handleRefundWebhook = async (event, eventId) => {
    const refund = event.payload?.refund?.entity;
    const paymentEntity = event.payload?.payment?.entity;

    if (!refund?.id) {
        return {
            success: true,
            message: "Refund details unavailable",
        };
    }

    const razorpayPaymentId =
        refund.payment_id || paymentEntity?.id;

    if (!razorpayPaymentId) {
        return {
            success: true,
            message: "Refund payment ID unavailable",
        };
    }

    const payment = await Payment.findOne({
        razorpayPaymentId,
        gateway: "razorpay",
        $or: [
            { sessionId: { $ne: null } },
            { clientPackageId: { $ne: null } },
        ],
    });

    if (!payment) {
        return {
            success: true,
            message: "Associated payment not found",
        };
    }

    if (payment.processedWebhookEvents?.includes(eventId)) {
        return {
            success: true,
            message: "Refund webhook event already processed",
        };
    }

    const refundAmount = Number(refund.amount);

    if (
        !Number.isSafeInteger(refundAmount) ||
        refundAmount <= 0 ||
        refundAmount > payment.amount
    ) {
        throw new Error("Invalid refund amount received");
    }

    if (
        payment.refundId &&
        payment.refundId !== refund.id
    ) {
        throw new Error(
            "Refund ID does not match the existing payment refund"
        );
    }

    let refundStatus;

    if (event.event === "refund.created") {
        refundStatus = "pending";
    } else if (event.event === "refund.processed") {
        refundStatus = "processed";
    } else if (event.event === "refund.failed") {
        refundStatus = "failed";
    } else {
        return {
            success: true,
            message: "Unsupported refund event",
        };
    }

    const currentStatus = payment.refundStatus;

    const alreadyFinal =
        currentStatus === "processed" ||
        currentStatus === "failed";

    if (!alreadyFinal) {
        const update = {
            refundId: refund.id,
            refundAmount,
            refundStatus,
        };

        if (refundStatus === "processed") {
            const totalRefunded = Number(
                paymentEntity?.amount_refunded || refundAmount
            );

            if (totalRefunded >= payment.amount) {
                update.status = "refunded";
            }

            update.refundedAt = new Date();
            update.refundFailureReason = null;
        }

        if (refundStatus === "failed") {
            update.refundFailureReason =
                refund.error_description ||
                "Razorpay reported that the refund failed";
        }

        const updatedPayment = await Payment.findOneAndUpdate(
            {
                _id: payment._id,
                processedWebhookEvents: { $ne: eventId },
                refundStatus: {
                    $nin: ["processed", "failed"],
                },
                $or: [
                    { refundId: null },
                    { refundId: refund.id },
                ],
            },
            {
                $set: update,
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
                latestPayment?.processedWebhookEvents?.includes(
                    eventId
                )
            ) {
                return {
                    success: true,
                    message: "Refund event already processed",
                };
            }

            if (
                latestPayment?.refundStatus !== "processed" &&
                latestPayment?.refundStatus !== "failed"
            ) {
                throw new Error(
                    "Unable to update refund payment record"
                );
            }
        }
    }

    await sendRefundNotifications(
        payment,
        refund,
        event.event
    );

    await Payment.updateOne(
        {
            _id: payment._id,
            processedWebhookEvents: { $ne: eventId },
        },
        {
            $addToSet: {
                processedWebhookEvents: eventId,
            },
        }
    );

    return {
        success: true,
        message: `${event.event} processed successfully`,
    };
};

// Retry package activation for an already captured payment.
const retryPackageActivation = async (payment) => {
    const result = await activatePaidPackage(payment._id);

    if (result.activationStatus === "pending") {
        throw new Error(
            "Package activation is pending. Razorpay webhook retry is required."
        );
    }

    if (result.activationStatus === "completed") {
        await sendPackagePurchaseNotifications(payment._id);
    }

    return result;
};

// Handle Razorpay webhooks.
const handleRazorpayWebhook = async (req, res) => {
    try {
        const webhookSecret =
            process.env.RAZORPAY_WEBHOOK_SECRET;

        if (!webhookSecret) {
            console.error(
                "Razorpay webhook secret is not configured."
            );

            return res.status(500).json({
                success: false,
                message: "Webhook configuration error",
            });
        }

        const signature =
            req.headers["x-razorpay-signature"];

        const eventId =
            req.headers["x-razorpay-event-id"];

        if (
            typeof signature !== "string" ||
            !/^[a-f0-9]{64}$/i.test(signature) ||
            typeof eventId !== "string" ||
            !eventId ||
            !Buffer.isBuffer(req.body)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid webhook request",
            });
        }

        const expectedSignature = crypto
            .createHmac("sha256", webhookSecret)
            .update(req.body)
            .digest("hex");

        const receivedBuffer = Buffer.from(
            signature,
            "hex"
        );

        const expectedBuffer = Buffer.from(
            expectedSignature,
            "hex"
        );

        if (
            receivedBuffer.length !== expectedBuffer.length ||
            !crypto.timingSafeEqual(
                receivedBuffer,
                expectedBuffer
            )
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid webhook signature",
            });
        }

        const event = JSON.parse(
            req.body.toString("utf8")
        );

        if (
            [
                "refund.created",
                "refund.processed",
                "refund.failed",
            ].includes(event.event)
        ) {
            const result = await handleRefundWebhook(
                event,
                eventId
            );

            return res.status(200).json(result);
        }

        if (
            event.event !== "payment.captured" &&
            event.event !== "payment.failed" &&
            event.event !== "order.paid"
        ) {
            return res.status(200).json({
                success: true,
                message: "Event ignored",
            });
        }

        const paymentEntity =
            event.payload?.payment?.entity;

        const orderEntity =
            event.payload?.order?.entity;

        const orderId =
            paymentEntity?.order_id || orderEntity?.id;

        if (!orderId) {
            return res.status(200).json({
                success: true,
                message: "No payment order found in event",
            });
        }

        const payment = await Payment.findOne({
            razorpayOrderId: orderId,
            gateway: "razorpay",
        });

        if (!payment) {
            return res.status(200).json({
                success: true,
                message: "Payment record not found",
            });
        }

        if (
            payment.processedWebhookEvents?.includes(eventId)
        ) {
            if (
                payment.status === "paid" &&
                payment.clientPackageId &&
                payment.activationStatus !== "completed" &&
                payment.activationStatus !== "failed"
            ) {
                await retryPackageActivation(payment);
            } else if (
                payment.status === "paid" &&
                payment.clientPackageId &&
                payment.activationStatus === "completed"
            ) {
                await sendPackagePurchaseNotifications(
                    payment._id
                );
            } else if (
                payment.status === "paid" &&
                payment.sessionId
            ) {
                await sendAppointmentBookingNotifications(
                    payment._id
                );
            }

            return res.status(200).json({
                success: true,
                message: "Webhook event already processed",
            });
        }

        // Handle failed payments.
        if (event.event === "payment.failed") {
            const updatedPayment =
                await Payment.findOneAndUpdate(
                    {
                        _id: payment._id,
                        status: { $ne: "paid" },
                        processedWebhookEvents: {
                            $ne: eventId,
                        },
                    },
                    {
                        $set: {
                            status: "failed",
                        },
                        $addToSet: {
                            processedWebhookEvents: eventId,
                        },
                    },
                    {
                        new: true,
                    }
                );

            if (
                updatedPayment &&
                updatedPayment.clientPackageId
            ) {
                await releaseReservationIfUnused(
                    updatedPayment.therapistId,
                    updatedPayment.clientAccountId
                );
            }

            return res.status(200).json({
                success: true,
                message: "Payment failure event processed",
            });
        }

        if (event.event === "order.paid" && !paymentEntity) {
            return res.status(200).json({
                success: true,
                message: "Captured payment details unavailable",
            });
        }

        if (
            !paymentEntity ||
            paymentEntity.status !== "captured" ||
            paymentEntity.order_id !== payment.razorpayOrderId ||
            paymentEntity.amount !== payment.amount ||
            paymentEntity.currency !== payment.currency
        ) {
            return res.status(400).json({
                success: false,
                message: "Payment details do not match",
            });
        }

        // Save the captured payment separately from package activation.
        const dbSession = await mongoose.startSession();

        try {
            await dbSession.withTransaction(async () => {
                const currentPayment = await Payment.findOne({
                    _id: payment._id,
                    processedWebhookEvents: {
                        $ne: eventId,
                    },
                    $or: [
                        { status: "created" },
                        {
                            status: "paid",
                            razorpayPaymentId: paymentEntity.id,
                        },
                    ],
                }).session(dbSession);

                if (!currentPayment) {
                    const latestPayment =
                        await Payment.findById(
                            payment._id
                        ).session(dbSession);

                    if (
                        latestPayment?.status === "paid" &&
                        latestPayment.razorpayPaymentId ===
                            paymentEntity.id
                    ) {
                        return;
                    }

                    // Temporary diagnostic logging.
                    console.error(
                        "PAYMENT WEBHOOK CONFLICT:",
                        {
                            paymentRecordId:
                                latestPayment?._id?.toString(),
                            applicationStatus:
                                latestPayment?.status,
                            existingRazorpayPaymentId:
                                latestPayment?.razorpayPaymentId,
                            incomingRazorpayPaymentId:
                                paymentEntity.id,
                            orderId: payment.razorpayOrderId,
                            eventId,
                        }
                    );

                    throw new Error(
                        "Payment is already processed or associated with another transaction"
                    );
                }

                currentPayment.status = "paid";
                currentPayment.razorpayPaymentId =
                    paymentEntity.id;

                currentPayment.gatewayTransactionId =
                    paymentEntity.id;

                currentPayment.paidAt =
                    currentPayment.paidAt || new Date();

                if (currentPayment.clientPackageId) {
                    currentPayment.activationStatus =
                        currentPayment.activationStatus === "completed"
                            ? "completed"
                            : currentPayment.activationStatus === "failed"
                                ? "failed"
                                : "pending";
                } else {
                    currentPayment.activationStatus =
                        "not_required";
                }

                currentPayment.processedWebhookEvents.push(
                    eventId
                );

                await currentPayment.save({
                    session: dbSession,
                });
            });
        } finally {
            await dbSession.endSession();
        }

        // Activate packages outside the payment capture transaction.
        if (payment.clientPackageId) {
            const activationResult =
                await retryPackageActivation(payment);

            if (
                activationResult.activationStatus === "failed"
            ) {
                return res.status(200).json({
                    success: true,
                    message:
                        "Payment captured. Package activation failed and refund recovery has started.",
                    activationStatus: "failed",
                });
            }

            return res.status(200).json({
                success: true,
                message:
                    "Payment captured and package activation completed",
                activationStatus:
                    activationResult.activationStatus,
            });
        }

        // Confirm appointments after recording their payment.
        if (payment.sessionId) {
            const appointmentSession =
                await mongoose.startSession();

            try {
                await appointmentSession.withTransaction(
                    async () => {
                        const appointment =
                            await Session.findOne({
                                _id: payment.sessionId,
                                status: {
                                    $in: [
                                        "pending",
                                        "confirmed",
                                    ],
                                },
                            }).session(appointmentSession);

                        if (!appointment) {
                            throw new Error(
                                "Appointment is not eligible for confirmation"
                            );
                        }

                        if (
                            appointment.status === "pending"
                        ) {
                            appointment.status = "confirmed";

                            await appointment.save({
                                session: appointmentSession,
                            });
                        }
                    }
                );
            } finally {
                await appointmentSession.endSession();
            }

            await sendAppointmentBookingNotifications(
                payment._id
            );

            return res.status(200).json({
                success: true,
                message:
                    "Payment reconciled and appointment confirmed",
            });
        }

        return res.status(200).json({
            success: true,
            message:
                "Payment captured but no associated appointment or package was found",
        });
    } catch (error) {
        console.error(
            "Razorpay webhook error:",
            error
        );

        return res.status(500).json({
            success: false,
            message: "Webhook processing failed",
        });
    }
};

module.exports = {
    handleRazorpayWebhook,
};
