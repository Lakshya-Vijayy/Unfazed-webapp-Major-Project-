
const mongoose = require("mongoose");

const paymentSchema = new mongoose.Schema(
    {
        sessionId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Session",
            default: null,
        },

        clientPackageId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "ClientPackage",
            default: null,
        },

        therapistId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Therapist",
            required: true,
        },

        clientAccountId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "ClientAccount",
            required: true,
        },

        amount: {
            type: Number,
            required: true,
            min: 0,
        },

        platformFee: {
            type: Number,
            default: 0,
            min: 0,
        },

        netAmount: {
            type: Number,
            default: 0,
            min: 0,
        },

        currency: {
            type: String,
            default: "INR",
        },

        gateway: {
            type: String,
            enum: ["razorpay", "mock"],
            default: "razorpay",
        },

        razorpayOrderId: {
            type: String,
            unique: true,
            sparse: true,
        },

        razorpayPaymentId: {
            type: String,
            default: null,
        },

        gatewayTransactionId: {
            type: String,
            default: null,
        },

        mockPaymentId: {
            type: String,
            default: null,
        },

        status: {
            type: String,
            enum: ["created", "paid", "failed", "refunded"],
            default: "created",
        },

        paidAt: {
            type: Date,
            default: null,
        },

        activationStatus: {
            type: String,
            enum: [
                "not_required",
                "pending",
                "completed",
                "failed",
            ],
            default: "not_required",
        },

        activationFailureReason: {
            type: String,
            default: null,
        },

        activationAttempts: {
            type: Number,
            default: 0,
            min: 0,
        },

        activationCompletedAt: {
            type: Date,
            default: null,
        },

        activationFailedAt: {
            type: Date,
            default: null,
        },

        refundId: {
            type: String,
            default: null,
        },

        refundAmount: {
            type: Number,
            default: 0,
            min: 0,
        },

        refundStatus: {
            type: String,
            enum: [
                "not_requested",
                "pending",
                "processed",
                "failed",
            ],
            default: "not_requested",
        },

        refundReason: {
            type: String,
            default: null,
            trim: true,
        },

        refundInitiatedAt: {
            type: Date,
            default: null,
        },

        refundedAt: {
            type: Date,
            default: null,
        },

        refundFailureReason: {
            type: String,
            default: null,
        },

        invoiceNumber: {
            type: String,
            unique: true,
            sparse: true,
        },

        invoiceIssuedAt: {
            type: Date,
            default: null,
        },

        processedWebhookEvents: {
            type: [String],
            default: [],
        },

        packagePurchaseNotificationsSent: {
            type: Boolean,
            default: false,
        },
    },
    {
        timestamps: true,
    }
);

// Every payment belongs to exactly one appointment or package.
paymentSchema.pre("validate", function () {
    const hasSession = !!this.sessionId;
    const hasPackage = !!this.clientPackageId;

    if (hasSession === hasPackage) {
        this.invalidate(
            "sessionId",
            "Payment must belong to either a session or a client package, not both."
        );
    }
});

paymentSchema.index({
    clientAccountId: 1,
    createdAt: -1,
});

paymentSchema.index({
    therapistId: 1,
    createdAt: -1,
});

paymentSchema.index({
    activationStatus: 1,
    refundStatus: 1,
    status: 1,
});

module.exports = mongoose.model("Payment", paymentSchema);
