const mongoose = require("mongoose");

const clientPackageSchema = new mongoose.Schema(
    {
        packageId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "SessionPackage",
            required: true,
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

        totalSessions: {
            type: Number,
            required: true,
            enum: [3, 6, 12],
        },

        validityDays: {
            type: Number,
            required: true,
            min: 1,
        },

        bookedSessions: {
            type: Number,
            default: 0,
            min: 0,
        },

        usedSessions: {
            type: Number,
            default: 0,
            min: 0,
        },

        remainingSessions: {
            type: Number,
            required: true,
            min: 0,
        },

        totalAmount: {
            type: Number,
            required: true,
            min: 1,
        },

        purchaseDate: {
            type: Date,
            default: null,
        },

        expiryDate: {
            type: Date,
            default: null,
            required: function () {
                return this.status !== "pending";
            },
        },

        status: {
            type: String,
            enum: ["pending", "active", "expired", "exhausted", "cancelled"],
            default: "pending",
        },
    },
    {
        timestamps: true,
    }
);

clientPackageSchema.index({
    clientAccountId: 1,
    therapistId: 1,
    status: 1,
});

module.exports = mongoose.model("ClientPackage", clientPackageSchema);