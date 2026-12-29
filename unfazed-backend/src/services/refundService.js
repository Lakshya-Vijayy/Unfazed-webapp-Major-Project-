const Razorpay = require("razorpay");
const Payment = require("../models/Payment");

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

const submitRefund = async (
    razorpay,
    payment,
    refundAmount,
    reason,
    notes
) => {
    try {
        const refund = await razorpay.payments.refund(
            payment.razorpayPaymentId,
            {
                amount: refundAmount,
                speed: "normal",
                receipt: `UNF-${payment._id}`,
                notes: {
                    reason,
                    paymentRecordId: String(payment._id),
                    ...notes,
                },
            }
        );

        if (
            !refund.id ||
            !Number.isSafeInteger(refund.amount) ||
            refund.amount !== refundAmount
        ) {
            throw new Error(
                "Invalid refund response from Razorpay"
            );
        }

        const updatedPayment = await Payment.findOneAndUpdate(
            {
                _id: payment._id,
                refundStatus: "pending",
                $or: [
                    { refundId: null },
                    { refundId: refund.id },
                ],
            },
            {
                $set: {
                    refundId: refund.id,
                    refundAmount: refund.amount,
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
                latestPayment?.refundId === refund.id &&
                ["pending", "processed", "failed"].includes(
                    latestPayment.refundStatus
                )
            ) {
                return {
                    success: true,
                    alreadyRequested: false,
                    payment: latestPayment,
                    refund,
                };
            }

            throw new Error(
                "Unable to save Razorpay refund details"
            );
        }

        return {
            success: true,
            alreadyRequested: false,
            payment: updatedPayment,
            refund,
        };
    } catch (error) {
        console.error(
            "Razorpay refund request error:",
            error
        );

        throw new Error(
            "Refund request outcome is uncertain. Manual reconciliation is required before retrying."
        );
    }
};

const initiateSessionRefund = async (
    paymentId,
    requestedRefundAmount = null
) => {
    if (!paymentId) {
        throw new Error(
            "Payment ID is required for refund"
        );
    }

    const existingPayment = await Payment.findById(
        paymentId
    );

    if (!existingPayment) {
        throw new Error("Payment record not found");
    }

    if (
        !existingPayment.sessionId ||
        existingPayment.clientPackageId ||
        existingPayment.gateway !== "razorpay" ||
        existingPayment.status !== "paid" ||
        !existingPayment.razorpayPaymentId
    ) {
        throw new Error(
            "Payment is not eligible for a refund"
        );
    }

    const refundAmount =
        requestedRefundAmount === null
            ? existingPayment.amount
            : requestedRefundAmount;

    if (
        !Number.isSafeInteger(refundAmount) ||
        refundAmount <= 0 ||
        refundAmount > existingPayment.amount
    ) {
        throw new Error("Invalid refund amount");
    }

    const razorpay = getRazorpay();

    const payment = await Payment.findOneAndUpdate(
        {
            _id: paymentId,
            sessionId: { $ne: null },
            clientPackageId: null,
            gateway: "razorpay",
            status: "paid",
            razorpayPaymentId: { $ne: null },
            refundStatus: "not_requested",
        },
        {
            $set: {
                refundStatus: "pending",
                refundAmount,
                refundReason:
                    refundAmount === existingPayment.amount
                        ? "Full appointment cancellation refund"
                        : "Partial appointment cancellation refund",
                refundInitiatedAt: new Date(),
                refundFailureReason: null,
            },
        },
        {
            new: true,
        }
    );

    if (!payment) {
        const latestPayment = await Payment.findById(
            paymentId
        );

        if (!latestPayment) {
            throw new Error("Payment record not found");
        }

        if (
            ["pending", "processed"].includes(
                latestPayment.refundStatus
            )
        ) {
            if (latestPayment.refundAmount !== refundAmount) {
                throw new Error(
                    "A refund request already exists with a different amount"
                );
            }

            return {
                success: true,
                alreadyRequested: true,
                payment: latestPayment,
            };
        }

        throw new Error(
            "Payment is not eligible for a new refund request"
        );
    }

    return submitRefund(
        razorpay,
        payment,
        refundAmount,
        "appointment_cancelled",
        {
            reason: payment.refundReason,
        }
    );
};

const initiatePackageActivationRefund = async (
    paymentId,
    failureReason
) => {
    if (!paymentId) {
        throw new Error(
            "Payment ID is required for refund"
        );
    }

    const reason = String(
        failureReason || "Package activation failed"
    ).trim();

    const existingPayment = await Payment.findById(
        paymentId
    );

    if (!existingPayment) {
        throw new Error("Payment record not found");
    }

    if (
        !existingPayment.clientPackageId ||
        existingPayment.sessionId ||
        existingPayment.gateway !== "razorpay" ||
        existingPayment.status !== "paid" ||
        !existingPayment.razorpayPaymentId ||
        existingPayment.activationStatus !== "failed"
    ) {
        throw new Error(
            "Package payment is not eligible for an activation refund"
        );
    }

    const refundAmount = existingPayment.amount;

    if (
        !Number.isSafeInteger(refundAmount) ||
        refundAmount <= 0
    ) {
        throw new Error("Invalid package refund amount");
    }

    const razorpay = getRazorpay();

    const payment = await Payment.findOneAndUpdate(
        {
            _id: paymentId,
            clientPackageId: { $ne: null },
            sessionId: null,
            gateway: "razorpay",
            status: "paid",
            razorpayPaymentId: { $ne: null },
            activationStatus: "failed",
            refundStatus: "not_requested",
        },
        {
            $set: {
                refundStatus: "pending",
                refundAmount,
                refundReason: `Package activation failed: ${reason}`,
                refundInitiatedAt: new Date(),
                refundFailureReason: null,
            },
        },
        {
            new: true,
        }
    );

    if (!payment) {
        const latestPayment = await Payment.findById(
            paymentId
        );

        if (!latestPayment) {
            throw new Error("Payment record not found");
        }

        if (
            ["pending", "processed"].includes(
                latestPayment.refundStatus
            )
        ) {
            if (latestPayment.refundAmount !== refundAmount) {
                throw new Error(
                    "An existing refund has a different amount"
                );
            }

            return {
                success: true,
                alreadyRequested: true,
                payment: latestPayment,
            };
        }

        throw new Error(
            "Package payment is not eligible for a new activation refund"
        );
    }

    return submitRefund(
        razorpay,
        payment,
        refundAmount,
        "package_activation_failed",
        {
            reason,
            clientPackageId: String(
                payment.clientPackageId
            ),
        }
    );
};

module.exports = {
    initiateSessionRefund,
    initiatePackageActivationRefund,
};