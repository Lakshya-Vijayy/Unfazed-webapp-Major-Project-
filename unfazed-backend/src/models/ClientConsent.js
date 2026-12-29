
const mongoose = require("mongoose");

const clientConsentSchema = new mongoose.Schema(
    {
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

        action: {
            type: String,
            enum: ["granted", "withdrawn"],
            required: true,
        },

        consentVersion: {
            type: String,
            required: true,
            trim: true,
        },

        recordedAt: {
            type: Date,
            default: Date.now,
        },
    },
    {
        timestamps: true,
    }
);

clientConsentSchema.index({
    therapistId: 1,
    clientId: 1,
    recordedAt: -1,
});

module.exports = mongoose.model("ClientConsent", clientConsentSchema);
