const mongoose = require("mongoose");

const scheduleOverrideSchema = new mongoose.Schema(
    {
        therapistId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Therapist",
            required: true,
        },

        date: {
            type: String,
            required: true,
        },

        isBlocked: {
            type: Boolean,
            default: true,
        },

        startTime: {
            type: String,
        },

        endTime: {
            type: String,
        },

        note: {
            type: String,
            default: "",
            trim: true,
        },
    },
    {
        timestamps: true,
    }
);

scheduleOverrideSchema.index(
    { therapistId: 1, date: 1 },
    { unique: true }
);

module.exports = mongoose.model(
    "ScheduleOverride",
    scheduleOverrideSchema
);