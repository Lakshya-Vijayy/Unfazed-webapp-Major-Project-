
const mongoose = require("mongoose");

const SessionPackage = require("../models/SessionPackage");
const ClientPackage = require("../models/ClientPackage");
const Client = require("../models/Client");
const PackageSessionUsage = require("../models/PackageSessionUsage");

const {
    assertWithinLimit,
} = require("../services/entitlementService");

const createPackage = async (req, res) => {
    try {
        const {
            name,
            totalSessions,
            pricePerSession,
            validityDays,
        } = req.body;

        if (
            typeof name !== "string" ||
            !name.trim() ||
            ![3, 6, 12].includes(totalSessions) ||
            !Number.isInteger(pricePerSession) ||
            pricePerSession < 1 ||
            !Number.isInteger(validityDays) ||
            validityDays < 1
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide valid package details",
            });
        }

        const totalPrice = totalSessions * pricePerSession;

        if (!Number.isSafeInteger(totalPrice)) {
            return res.status(400).json({
                success: false,
                message: "Package price is too large",
            });
        }

        await assertWithinLimit(req.user.id, "sessionPackages");

        const sessionPackage = await SessionPackage.create({
            therapistId: req.user.id,
            name: name.trim(),
            totalSessions,
            pricePerSession,
            totalPrice,
            validityDays,
        });

        return res.status(201).json({
            success: true,
            message: "Session package created successfully",
            data: sessionPackage,
        });
    } catch (error) {
        console.error("Create package error:", error);

        if (error.code === "PLAN_LIMIT_REACHED") {
            return res.status(403).json({
                success: false,
                code: error.code,
                message: error.message,
                resource: error.resource,
                limit: error.limit,
                used: error.used,
            });
        }

        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.statusCode
                ? error.message
                : "Unable to create session package",
        });
    }
};

const getMyPackages = async (req, res) => {
    try {
        const packages = await SessionPackage.find({
            therapistId: req.user.id,
        }).sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: packages.length,
            data: packages,
        });
    } catch (error) {
        console.error("Get packages error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch session packages",
        });
    }
};

const getMyClientPackages = async (req, res) => {
    try {
        const clientPackages = await ClientPackage.find({
            therapistId: req.user.id,
        })
            .populate({
                path: "clientAccountId",
                select: "name email",
            })
            .populate({
                path: "packageId",
                select: "name totalSessions pricePerSession validityDays",
            })
            .sort({ purchaseDate: -1 });

        const formattedPackages = clientPackages.map((item) => ({
            _id: item._id,
            client: item.clientAccountId
                ? {
                    _id: item.clientAccountId._id,
                    name: item.clientAccountId.name,
                    email: item.clientAccountId.email,
                }
                : null,
            package: item.packageId
                ? {
                    _id: item.packageId._id,
                    name: item.packageId.name,
                    totalSessions: item.packageId.totalSessions,
                    pricePerSession: item.packageId.pricePerSession,
                    validityDays: item.packageId.validityDays,
                }
                : null,
            totalSessions: item.totalSessions,
            bookedSessions: item.bookedSessions,
            usedSessions: item.usedSessions,
            remainingSessions: item.remainingSessions,
            totalAmount: item.totalAmount,
            purchaseDate: item.purchaseDate,
            expiryDate: item.expiryDate,
            status: item.status,
        }));

        return res.status(200).json({
            success: true,
            count: formattedPackages.length,
            data: formattedPackages,
        });
    } catch (error) {
        console.error("Get client packages error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch client packages",
        });
    }
};

const getActivePackagesForClient = async (req, res) => {
    try {
        const { clientId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(clientId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid client ID",
            });
        }

        const client = await Client.findOne({
            _id: clientId,
            therapistId: req.user.id,
            isArchived: false,
        }).select("clientAccountId");

        if (!client) {
            return res.status(404).json({
                success: false,
                message: "Client not found",
            });
        }

        if (!client.clientAccountId) {
            return res.status(200).json({
                success: true,
                count: 0,
                data: [],
            });
        }

        const packages = await ClientPackage.find({
            therapistId: req.user.id,
            clientAccountId: client.clientAccountId,
            status: "active",
            expiryDate: { $gt: new Date() },
            remainingSessions: { $gt: 0 },
        })
            .populate("packageId", "name totalSessions")
            .sort({ purchaseDate: 1 });

        return res.status(200).json({
            success: true,
            count: packages.length,
            data: packages,
        });
    } catch (error) {
        console.error("Get active client packages error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch active client packages",
        });
    }
};

const getPublicPackages = async (req, res) => {
    try {
        const sessionPackages = await SessionPackage.find({
            therapistId: req.params.therapistId,
            isActive: true,
        })
            .select("name totalSessions pricePerSession totalPrice validityDays")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: sessionPackages.length,
            data: sessionPackages,
        });
    } catch (error) {
        console.error("Get public packages error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch session packages",
        });
    }
};

const updatePackage = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid package ID",
            });
        }

        const allowedFields = [
            "name",
            "totalSessions",
            "pricePerSession",
            "validityDays",
            "isActive",
        ];

        const updates = {};

        for (const field of allowedFields) {
            if (req.body[field] !== undefined) {
                updates[field] = req.body[field];
            }
        }

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                success: false,
                message: "No valid fields provided for update",
            });
        }

        if (
            updates.name !== undefined &&
            (typeof updates.name !== "string" || !updates.name.trim())
        ) {
            return res.status(400).json({
                success: false,
                message: "Package name is required",
            });
        }

        if (
            updates.totalSessions !== undefined &&
            ![3, 6, 12].includes(updates.totalSessions)
        ) {
            return res.status(400).json({
                success: false,
                message: "Package must contain 3, 6, or 12 sessions",
            });
        }

        if (
            updates.pricePerSession !== undefined &&
            (!Number.isInteger(updates.pricePerSession) ||
                updates.pricePerSession < 1)
        ) {
            return res.status(400).json({
                success: false,
                message: "Price per session must be a positive integer in paise",
            });
        }

        if (
            updates.validityDays !== undefined &&
            (!Number.isInteger(updates.validityDays) ||
                updates.validityDays < 1)
        ) {
            return res.status(400).json({
                success: false,
                message: "Validity must be a positive number of days",
            });
        }

        if (
            updates.isActive !== undefined &&
            typeof updates.isActive !== "boolean"
        ) {
            return res.status(400).json({
                success: false,
                message: "isActive must be a boolean",
            });
        }

        if (updates.name !== undefined) {
            updates.name = updates.name.trim();
        }

        const existingPackage = await SessionPackage.findOne({
            _id: id,
            therapistId: req.user.id,
        });

        if (!existingPackage) {
            return res.status(404).json({
                success: false,
                message: "Session package not found",
            });
        }

        // Check the limit only when activating an inactive package.
        if (
            updates.isActive === true &&
            existingPackage.isActive === false
        ) {
            await assertWithinLimit(req.user.id, "sessionPackages");
        }

        const totalSessions =
            updates.totalSessions ?? existingPackage.totalSessions;

        const pricePerSession =
            updates.pricePerSession ?? existingPackage.pricePerSession;

        const totalPrice = totalSessions * pricePerSession;

        if (!Number.isSafeInteger(totalPrice)) {
            return res.status(400).json({
                success: false,
                message: "Package price is too large",
            });
        }

        updates.totalPrice = totalPrice;

        const updatedPackage = await SessionPackage.findOneAndUpdate(
            {
                _id: id,
                therapistId: req.user.id,
            },
            { $set: updates },
            {
                new: true,
                runValidators: true,
            }
        );

        return res.status(200).json({
            success: true,
            message: "Session package updated successfully",
            data: updatedPackage,
        });
    } catch (error) {
        console.error("Update package error:", error);

        if (error.code === "PLAN_LIMIT_REACHED") {
            return res.status(403).json({
                success: false,
                code: error.code,
                message: error.message,
                resource: error.resource,
                limit: error.limit,
                used: error.used,
            });
        }

        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.statusCode
                ? error.message
                : "Unable to update session package",
        });
    }
};

const getPackageUsageHistory = async (req, res) => {
    try {
        const { clientPackageId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(clientPackageId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid client package ID",
            });
        }

        const clientPackage = await ClientPackage.findOne({
            _id: clientPackageId,
            therapistId: req.user.id,
        });

        if (!clientPackage) {
            return res.status(404).json({
                success: false,
                message: "Client package not found",
            });
        }

        const usageHistory = await PackageSessionUsage.find({
            clientPackageId,
            therapistId: req.user.id,
        })
            .populate({
                path: "sessionId",
                select: "startTime endTime serviceName status",
            })
            .sort({ usedAt: -1 });

        return res.status(200).json({
            success: true,
            count: usageHistory.length,
            data: usageHistory,
        });
    } catch (error) {
        console.error("Package usage history error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch package usage history",
        });
    }
};

module.exports = {
    createPackage,
    getMyPackages,
    getMyClientPackages,
    getActivePackagesForClient,
    getPublicPackages,
    updatePackage,
    getPackageUsageHistory,
};
