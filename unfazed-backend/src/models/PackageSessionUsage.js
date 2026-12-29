
const mongoose = require("mongoose");

const packageSessionUsageSchema = new mongoose.Schema(
    {
        clientPackageId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "ClientPackage",
            required: true,
        },

        sessionId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Session",
            required: true,
            unique: true,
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

        usedAt: {
            type: Date,
            default: Date.now,
        },
    },
    {
        timestamps: true,
    }
);

packageSessionUsageSchema.index({
    clientPackageId: 1,
    usedAt: -1,
});

packageSessionUsageSchema.index({
    therapistId: 1,
    usedAt: -1,
});

module.exports = mongoose.model(
    "PackageSessionUsage",
    packageSessionUsageSchema
);
