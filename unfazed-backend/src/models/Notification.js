
const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema(
    {
        therapistId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Therapist",
            required: true,
            index: true,
        },

        recipientId: {
            type: mongoose.Schema.Types.ObjectId,
            required: true,
            index: true,
        },

        recipientRole: {
            type: String,
            enum: ["therapist", "client"],
            required: true,
        },

        clientId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Client",
            default: null,
        },

        type: {
            type: String,
            enum: [
                "appointment",
                "payment",
                "chat",
                "reminder",
                "follow_up",
                "system",
            ],
            required: true,
        },

        title: {
            type: String,
            required: true,
            trim: true,
            maxlength: 150,
        },

        message: {
            type: String,
            required: true,
            trim: true,
            maxlength: 500,
        },

        actionUrl: {
            type: String,
            default: null,
        },

        relatedId: {
            type: mongoose.Schema.Types.ObjectId,
            default: null,
        },

        // Prevents duplicate notifications for the same event.
        idempotencyKey: {
            type: String,
            trim: true,
            default: undefined,
        },

        isRead: {
            type: Boolean,
            default: false,
        },

        readAt: {
            type: Date,
            default: null,
        },
    },
    {
        timestamps: true,
    }
);

notificationSchema.index({
    recipientId: 1,
    recipientRole: 1,
    isRead: 1,
    createdAt: -1,
});

// Only notifications with an idempotency key must be unique.
notificationSchema.index(
    { idempotencyKey: 1 },
    { unique: true, sparse: true }
);

module.exports = mongoose.model("Notification", notificationSchema);
