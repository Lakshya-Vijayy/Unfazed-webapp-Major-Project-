
const mongoose = require("mongoose");

const clientSchema = new mongoose.Schema(
    {
        therapistId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Therapist",
            required: true,
        },

        clientAccountId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "ClientAccount",
            default: null,
        },

        name: {
            type: String,
            required: true,
            trim: true,
        },

        email: {
            type: String,
            lowercase: true,
            trim: true,
            default: "",
        },

        phone: {
            type: String,
            trim: true,
            default: "",
        },

        status: {
            type: String,
            enum: ["lead", "active", "inactive"],
            default: "lead",
        },

        isArchived: {
            type: Boolean,
            default: false,
        },

        consent: {
            hasConsented: {
                type: Boolean,
                default: false,
            },

            consentedAt: {
                type: Date,
                default: null,
            },

            consentVersion: {
                type: String,
                default: "",
            },

            withdrawnAt: {
                type: Date,
                default: null,
            },
        },

        tags: {
            type: [String],
            default: [],
        },

        intake: {
            occupation: {
                type: String,
                trim: true,
                default: "",
                maxlength: 100,
            },

            preferredLanguage: {
                type: String,
                trim: true,
                default: "",
                maxlength: 50,
            },

            presentingConcern: {
                type: String,
                trim: true,
                default: "",
                maxlength: 3000,
            },

            relevantHistory: {
                type: String,
                trim: true,
                default: "",
                maxlength: 5000,
            },

            goals: {
                type: String,
                trim: true,
                default: "",
                maxlength: 3000,
            },

            concerns: {
                type: String,
                trim: true,
                default: "",
                maxlength: 3000,
            },
        },
    },
    {
        timestamps: true,
    }
);

clientSchema.index({ therapistId: 1, createdAt: -1 });

clientSchema.index(
    { therapistId: 1, clientAccountId: 1 },
    {
        unique: true,
        partialFilterExpression: {
            clientAccountId: { $type: "objectId" },
        },
    }
);

module.exports = mongoose.model("Client", clientSchema);
