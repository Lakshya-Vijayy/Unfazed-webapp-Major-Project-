
const mongoose = require("mongoose");

const chatMessageSchema = new mongoose.Schema(
    {
        therapistId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Therapist",
            required: true,
            index: true,
        },

        clientId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Client",
            required: true,
            index: true,
        },

        senderId: {
            type: mongoose.Schema.Types.ObjectId,
            required: true,
        },

        senderRole: {
            type: String,
            enum: ["therapist", "client"],
            required: true,
        },

        message: {
            type: String,
            required: true,
            trim: true,
            maxlength: 3000,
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

chatMessageSchema.index({
    therapistId: 1,
    clientId: 1,
    createdAt: -1,
});

module.exports = mongoose.model("ChatMessage", chatMessageSchema);
