
const mongoose = require("mongoose");

const sessionNoteSchema = new mongoose.Schema(
    {
        sessionId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Session",
            required: true,
        },

        therapistId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Therapist",
            required: true,
        },

        clientId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Client",
            required: true,
        },

        type: {
            type: String,
            enum: ["private", "shared"],
            required: true,
            default: "private",
        },

        content: {
            type: String,
            required: true,
            trim: true,
        },
    },
    {
        timestamps: true,
    }
);

sessionNoteSchema.index({
    therapistId: 1,
    sessionId: 1,
});

sessionNoteSchema.index({
    clientId: 1,
    type: 1,
});

module.exports = mongoose.model("SessionNote", sessionNoteSchema);
