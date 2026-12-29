
const mongoose = require("mongoose");

const clientAccountSchema = new mongoose.Schema(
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

        phone: {
            type: String,
            trim: true,
            default: "",
        },

        password_hash: {
            type: String,
            required: true,
            select: false,
        },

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

        isActive: {
            type: Boolean,
            default: true,
        },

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
    },
    {
        timestamps: true,
    }
);

module.exports = mongoose.model(
    "ClientAccount",
    clientAccountSchema
);
