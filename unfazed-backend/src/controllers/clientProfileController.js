
const mongoose = require("mongoose");

const ClientAccount = require("../models/ClientAccount");
const Client = require("../models/Client");
const ClientConsent = require("../models/ClientConsent");
const ClientPackage = require("../models/ClientPackage");
const SavedPackage = require("../models/SavedPackage");
const SessionPackage = require("../models/SessionPackage");

// Get logged-in client profile
const getClientProfile = async (req, res) => {
    try {
        const client = await ClientAccount.findOne({
            _id: req.user.id,
            isActive: true,
        }).select("-password_hash");

        if (!client) {
            return res.status(404).json({
                success: false,
                message: "Client account not found",
            });
        }

        return res.status(200).json({
            success: true,
            data: {
                id: client._id,
                name: client.name,
                email: client.email,
                phone: client.phone,
                emailVerified: client.emailVerified,
                createdAt: client.createdAt,
            },
        });
    } catch (error) {
        console.error("Client profile error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve client profile",
        });
    }
};

// Get all packages purchased by the logged-in client
const getMyPackages = async (req, res) => {
    try {
        const packages = await ClientPackage.find({
            clientAccountId: req.user.id,
        })
            .populate(
                "packageId",
                "name pricePerSession totalPrice validityDays"
            )
            .populate("therapistId", "name slug")
            .sort({ purchaseDate: -1 })
            .lean();

        return res.status(200).json({
            success: true,
            data: packages,
        });
    } catch (error) {
        console.error("Get client packages error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve purchased packages",
        });
    }
};

// Save a session package for later
const savePackageForLater = async (req, res) => {
    try {
        const { packageId } = req.body;

        if (!mongoose.isValidObjectId(packageId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid package ID",
            });
        }

        const sessionPackage = await SessionPackage.findOne({
            _id: packageId,
            isActive: true,
        });

        if (!sessionPackage) {
            return res.status(404).json({
                success: false,
                message: "Package not found or is no longer available",
            });
        }

        const savedPackage = await SavedPackage.findOneAndUpdate(
            {
                clientAccountId: req.user.id,
                packageId: sessionPackage._id,
            },
            {
                $setOnInsert: {
                    clientAccountId: req.user.id,
                    packageId: sessionPackage._id,
                    therapistId: sessionPackage.therapistId,
                },
            },
            {
                new: true,
                upsert: true,
                runValidators: true,
            }
        );

        return res.status(200).json({
            success: true,
            message: "Package saved for later",
            data: savedPackage,
        });
    } catch (error) {
        console.error("Save package error:", error);

        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Package is already saved",
            });
        }

        return res.status(500).json({
            success: false,
            message: "Unable to save package",
        });
    }
};

// Get all saved packages of the logged-in client
const getMySavedPackages = async (req, res) => {
    try {
        const savedPackages = await SavedPackage.find({
            clientAccountId: req.user.id,
        })
            .populate(
                "packageId",
                "name totalSessions pricePerSession totalPrice validityDays isActive"
            )
            .populate("therapistId", "name slug")
            .sort({ createdAt: -1 })
            .lean();

        return res.status(200).json({
            success: true,
            data: savedPackages,
        });
    } catch (error) {
        console.error("Get saved packages error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve saved packages",
        });
    }
};

// Remove a saved package
const removeSavedPackage = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid saved package ID",
            });
        }

        const savedPackage = await SavedPackage.findOneAndDelete({
            _id: id,
            clientAccountId: req.user.id,
        });

        if (!savedPackage) {
            return res.status(404).json({
                success: false,
                message: "Saved package not found",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Saved package removed successfully",
        });
    } catch (error) {
        console.error("Remove saved package error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to remove saved package",
        });
    }
};

// Get client intake
const getClientIntake = async (req, res) => {
    try {
        const { therapistId } = req.params;

        if (!mongoose.isValidObjectId(therapistId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid therapist ID",
            });
        }

        const clientRecord = await Client.findOne({
            clientAccountId: req.user.id,
            therapistId,
            isArchived: false,
        }).select("intake");

        if (!clientRecord) {
            return res.status(404).json({
                success: false,
                message: "No active client record found for this therapist",
            });
        }

        return res.status(200).json({
            success: true,
            data: clientRecord.intake,
        });
    } catch (error) {
        console.error("Get client intake error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve intake information",
        });
    }
};

// Submit or update client intake
const submitClientIntake = async (req, res) => {
    try {
        const { therapistId } = req.params;

        if (!mongoose.isValidObjectId(therapistId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid therapist ID",
            });
        }

        const {
            occupation,
            preferredLanguage,
            presentingConcern,
            relevantHistory,
            goals,
            concerns,
        } = req.body;

        const intakeFields = {
            occupation,
            preferredLanguage,
            presentingConcern,
            relevantHistory,
            goals,
            concerns,
        };

        const allowedFields = Object.keys(intakeFields);

        for (const field of allowedFields) {
            const value = intakeFields[field];

            const maxLength =
                field === "relevantHistory" ? 5000 :
                ["presentingConcern", "goals", "concerns"].includes(field) ? 3000 :
                field === "occupation" ? 100 : 50;

            if (
                value !== undefined &&
                (typeof value !== "string" || value.length > maxLength)
            ) {
                return res.status(400).json({
                    success: false,
                    message: `Invalid ${field} value`,
                });
            }
        }

        const intake = {};

        for (const field of allowedFields) {
            if (intakeFields[field] !== undefined) {
                intake[field] = intakeFields[field].trim();
            }
        }

        if (Object.keys(intake).length === 0) {
            return res.status(400).json({
                success: false,
                message: "Please provide intake information",
            });
        }

        const clientRecord = await Client.findOneAndUpdate(
            {
                clientAccountId: req.user.id,
                therapistId,
                isArchived: false,
            },
            {
                $set: Object.fromEntries(
                    Object.entries(intake).map(([key, value]) => [
                        `intake.${key}`,
                        value,
                    ])
                ),
            },
            {
                new: true,
                runValidators: true,
            }
        ).select("intake");

        if (!clientRecord) {
            return res.status(404).json({
                success: false,
                message: "No active client record found for this therapist",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Intake information saved successfully",
            data: clientRecord.intake,
        });
    } catch (error) {
        console.error("Submit client intake error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to save intake information",
        });
    }
};

// Update consent by the logged-in client
const updateMyConsent = async (req, res) => {
    const { therapistId } = req.params;
    const { action, consentVersion } = req.body;

    if (!mongoose.isValidObjectId(therapistId)) {
        return res.status(400).json({
            success: false,
            message: "Invalid therapist ID",
        });
    }

    if (!["grant", "withdraw"].includes(action)) {
        return res.status(400).json({
            success: false,
            message: "Action must be grant or withdraw",
        });
    }

    if (
        action === "grant" &&
        (typeof consentVersion !== "string" || !consentVersion.trim())
    ) {
        return res.status(400).json({
            success: false,
            message: "Consent version is required",
        });
    }

    const session = await mongoose.startSession();

    try {
        let updatedClient;

        await session.withTransaction(async () => {
            const client = await Client.findOne({
                clientAccountId: req.user.id,
                therapistId,
                isArchived: false,
            }).session(session);

            if (!client) {
                const error = new Error("Client relationship not found");
                error.statusCode = 404;
                throw error;
            }

            if (action === "withdraw" && !client.consent.hasConsented) {
                const error = new Error("No active consent to withdraw");
                error.statusCode = 400;
                throw error;
            }

            const now = new Date();

            const eventVersion =
                action === "grant"
                    ? consentVersion.trim()
                    : client.consent.consentVersion || "legacy";

            if (action === "grant") {
                client.consent.hasConsented = true;
                client.consent.consentedAt = now;
                client.consent.consentVersion = eventVersion;
                client.consent.withdrawnAt = null;
            } else {
                client.consent.hasConsented = false;
                client.consent.withdrawnAt = now;
            }

            await client.save({ session });

            await ClientConsent.create(
                [{
                    therapistId,
                    clientId: client._id,
                    action: action === "grant" ? "granted" : "withdrawn",
                    consentVersion: eventVersion,
                    recordedAt: now,
                }],
                { session }
            );

            updatedClient = client;
        });

        return res.status(200).json({
            success: true,
            message:
                action === "grant"
                    ? "Your consent has been recorded"
                    : "Your consent withdrawal has been recorded",
            data: updatedClient.consent,
        });
    } catch (error) {
        console.error("Client consent update error:", error);

        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.statusCode
                ? error.message
                : "Unable to update consent",
        });
    } finally {
        await session.endSession();
    }
};

// Get the logged-in client's consent status for a therapist
const getMyConsent = async (req, res) => {
    try {
        const { therapistId } = req.params;

        if (!mongoose.isValidObjectId(therapistId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid therapist ID",
            });
        }

        const client = await Client.findOne({
            clientAccountId: req.user.id,
            therapistId,
            isArchived: false,
        }).select("consent");

        if (!client) {
            return res.status(404).json({
                success: false,
                message: "Client relationship not found",
            });
        }

        return res.status(200).json({
            success: true,
            data: client.consent,
        });
    } catch (error) {
        console.error("Get client consent error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve consent status",
        });
    }
};

module.exports = {
    getClientProfile,
    getMyPackages,
    savePackageForLater,
    getMySavedPackages,
    removeSavedPackage,
    getClientIntake,
    submitClientIntake,
    updateMyConsent,
    getMyConsent,
};
