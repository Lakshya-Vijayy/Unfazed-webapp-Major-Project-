
const mongoose = require("mongoose");

const sessionPackageSchema = new mongoose.Schema(
    {
        therapistId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Therapist",
            required: true,
            index: true,
        },

        name: {
            type: String,
            required: true,
            trim: true,
        },

        totalSessions: {
            type: Number,
            required: true,
            enum: [3, 6, 12],
        },

        pricePerSession: {
            type: Number,
            required: true,
            min: 1,
        },

        totalPrice: {
            type: Number,
            required: true,
            min: 1,
        },

        validityDays: {
            type: Number,
            required: true,
            min: 1,
        },

        isActive: {
            type: Boolean,
            default: true,
        },
    },
    {
        timestamps: true,
    }
);

sessionPackageSchema.index({
    therapistId: 1,
    isActive: 1,
});

module.exports = mongoose.model("SessionPackage", sessionPackageSchema);
