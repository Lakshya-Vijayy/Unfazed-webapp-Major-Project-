
const mongoose = require("mongoose");

const availabilitySchema = new mongoose.Schema(
    {
        therapistId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Therapist",
            required: true,
            unique: true,
        },

        weeklySchedule: {
            type: [
                {
                    day: {
                        type: Number,
                        required: true,
                        min: 0,
                        max: 6,
                    },

                    isAvailable: {
                        type: Boolean,
                        default: false,
                    },

                    startTime: {
                        type: String,
                        default: "09:00",
                    },

                    endTime: {
                        type: String,
                        default: "17:00",
                    },
                },
            ],
            default: [],
        },

        sessionDuration: {
            type: Number,
            default: 60,
            min: 15,
        },

        bufferTime: {
            type: Number,
            default: 15,
            min: 0,
        },
    },
    {
        timestamps: true,
    }
);

module.exports = mongoose.model(
    "Availability",
    availabilitySchema
);
