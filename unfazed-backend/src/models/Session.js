
const mongoose = require("mongoose");

const sessionSchema = new mongoose.Schema(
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

        clientPackageId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "ClientPackage",
            default: null,
        },

        serviceId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Service",
            required: true,
        },

        serviceName: {
            type: String,
            required: true,
            trim: true,
        },

        duration: {
            type: Number,
            required: true,
            min: 1,
        },

        price: {
            type: Number,
            required: true,
            min: 0,
        },

        startTime: {
            type: Date,
            required: true,
        },

        endTime: {
            type: Date,
            required: true,
        },

        status: {
            type: String,
            enum: [
                "pending",
                "confirmed",
                "completed",
                "cancelled",
                "no-show",
            ],
            default: "pending",
        },

        sessionType: {
            type: String,
            enum: ["online", "in-person"],
            default: "online",
        },

        notes: {
            type: String,
            default: "",
        },
    },
    {
        timestamps: true,
    }
);

sessionSchema.index({
    therapistId: 1,
    startTime: 1,
});

sessionSchema.index({
    clientId: 1,
    startTime: 1,
});

module.exports = mongoose.model("Session", sessionSchema);
