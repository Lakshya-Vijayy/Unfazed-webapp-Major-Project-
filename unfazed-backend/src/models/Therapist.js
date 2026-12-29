const mongoose = require("mongoose");

const clientSlotReservationSchema = new mongoose.Schema(
    {
        clientAccountId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "ClientAccount",
            required: true,
        },

        createdAt: {
            type: Date,
            default: Date.now,
        },
    },
    {
        _id: false,
    }
);

const therapistSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true,
        },

        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
        },

        password_hash: {
            type: String,
            required: true,
        },

        // Email verification
        emailVerified: {
            type: Boolean,
            default: false,
        },

        emailVerificationTokenHash: {
            type: String,
            default: "",
            select: false,
        },

        emailVerificationExpiresAt: {
            type: Date,
            default: null,
            select: false,
        },

        // Password reset
        passwordResetTokenHash: {
            type: String,
            default: "",
            select: false,
        },

        passwordResetExpiresAt: {
            type: Date,
            default: null,
            select: false,
        },

        slug: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
        },

        bio: {
            type: String,
            default: "",
        },

        gender: {
            type: String,
            enum: ["Male", "Female", "Other"],
            default: "Other",
        },

        specializations: {
            type: [String],
            default: [],
        },

        languages: {
            type: [String],
            default: [],
        },

        services: {
            type: [String],
            default: [],
        },

        timezone: {
            type: String,
            default: "Asia/Kolkata",
        },

        tier: {
            type: String,
            default: "free",
            enum: ["free", "pro", "premium"],
        },

        subscriptionStartDate: {
            type: Date,
            default: null,
        },

        subscriptionEndDate: {
            type: Date,
            default: null,
        },

        subscriptionStatus: {
            type: String,
            enum: ["inactive", "active", "expired"],
            default: "inactive",
        },

        currentSubscriptionPaymentId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "TherapistSubscriptionPayment",
            default: null,
        },

        clientSlotReservations: {
            type: [clientSlotReservationSchema],
            default: [],
        },

        clientSlotReservationVersion: {
            type: Number,
            default: 0,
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

module.exports = mongoose.model("Therapist", therapistSchema);
