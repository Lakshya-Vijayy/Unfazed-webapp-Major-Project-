
const mongoose = require("mongoose");

const therapistSubscriptionPaymentSchema = new mongoose.Schema(
    {
        therapistId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Therapist",
            required: true,
            index: true,
        },

        plan: {
            type: String,
            enum: ["pro", "premium"],
            required: true,
        },

        amount: {
            type: Number,
            required: true,
            min: 1,
        },

        currency: {
            type: String,
            default: "INR",
        },

        gateway: {
            type: String,
            enum: ["razorpay"],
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

        status: {
            type: String,
            enum: ["created", "paid", "failed"],
            default: "created",
        },

        paidAt: {
            type: Date,
            default: null,
        },

        activationStatus: {
            type: String,
            enum: ["pending", "completed", "failed"],
            default: "pending",
        },

        subscriptionStartDate: {
            type: Date,
            default: null,
        },

        subscriptionEndDate: {
            type: Date,
            default: null,
        },

        processedWebhookEvents: {
            type: [String],
            default: [],
        },
    },
    {
        timestamps: true,
    }
);

// Only enforce uniqueness when an actual payment ID exists.
therapistSubscriptionPaymentSchema.index(
    { razorpayPaymentId: 1 },
    {
        unique: true,
        partialFilterExpression: {
            razorpayPaymentId: { $type: "string" },
        },
        name: "razorpayPaymentId_unique_string",
    }
);

therapistSubscriptionPaymentSchema.index({
    therapistId: 1,
    createdAt: -1,
});

module.exports = mongoose.model(
    "TherapistSubscriptionPayment",
    therapistSubscriptionPaymentSchema
);
