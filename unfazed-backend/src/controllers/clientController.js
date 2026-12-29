
const mongoose = require("mongoose");
const Client = require("../models/Client");

const {
    assertWithinLimit,
} = require("../services/entitlementService");

// Create a new client.
const createClient = async (req, res) => {
    try {
        const {
            name,
            email,
            phone,
            status,
            tags,
            intake,
        } = req.body;

        if (!name || typeof name !== "string" || !name.trim()) {
            return res.status(400).json({
                success: false,
                message: "Client name is required",
            });
        }

        if (
            status !== undefined &&
            !["lead", "active", "inactive"].includes(status)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid client status",
            });
        }

        const clientStatus = status || "lead";

        if (clientStatus === "active") {
            await assertWithinLimit(req.user.id, "activeClients");
        }

        const client = await Client.create({
            therapistId: req.user.id,
            name: name.trim(),
            email,
            phone,
            status: clientStatus,
            tags,
            intake,
        });

        return res.status(201).json({
            success: true,
            message: "Client created successfully",
            data: client,
        });

    } catch (error) {
        console.error("Create client error:", error.message);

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
                : "Unable to create client",
        });
    }
};

// Get clients with search and filters.
const getClients = async (req, res) => {
    try {
        const { search, status, archived } = req.query;

        const filter = {
            therapistId: req.user.id,
        };

        if (archived === "true") {
            filter.isArchived = true;
        } else {
            filter.isArchived = { $ne: true };
        }

        if (status) {
            if (!["lead", "active", "inactive"].includes(status)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid client status",
                });
            }

            filter.status = status;
        }

        if (search && search.trim()) {
            const searchRegex = new RegExp(
                search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
                "i"
            );

            filter.$or = [
                { name: searchRegex },
                { email: searchRegex },
                { phone: searchRegex },
            ];
        }

        const clients = await Client.find(filter)
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: clients.length,
            data: clients,
        });

    } catch (error) {
        console.error("Get clients error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch clients",
        });
    }
};

// Get one client profile.
const getClientById = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid client ID",
            });
        }

        const client = await Client.findOne({
            _id: id,
            therapistId: req.user.id,
        });

        if (!client) {
            return res.status(404).json({
                success: false,
                message: "Client not found",
            });
        }

        return res.status(200).json({
            success: true,
            data: client,
        });

    } catch (error) {
        console.error("Get client error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch client",
        });
    }
};

// Update client profile.
const updateClient = async (req, res) => {
    try {
        const { id } = req.params;

        const allowedFields = [
            "name",
            "email",
            "phone",
            "status",
            "tags",
            "intake",
        ];

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid client ID",
            });
        }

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
                message: "Client name cannot be empty",
            });
        }

        if (updates.name !== undefined) {
            updates.name = updates.name.trim();
        }

        if (
            updates.status !== undefined &&
            !["lead", "active", "inactive"].includes(updates.status)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid client status",
            });
        }

        if (
            updates.tags !== undefined &&
            (!Array.isArray(updates.tags) ||
                !updates.tags.every(tag => typeof tag === "string"))
        ) {
            return res.status(400).json({
                success: false,
                message: "Tags must be an array of strings",
            });
        }

        if (
            updates.intake !== undefined &&
            (!updates.intake ||
                typeof updates.intake !== "object" ||
                Array.isArray(updates.intake))
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid intake information",
            });
        }

        const existingClient = await Client.findOne({
            _id: id,
            therapistId: req.user.id,
            isArchived: { $ne: true },
        });

        if (!existingClient) {
            return res.status(404).json({
                success: false,
                message: "Active client not found",
            });
        }

        if (
            updates.status === "active" &&
            existingClient.status !== "active"
        ) {
            await assertWithinLimit(
                req.user.id,
                "activeClients"
            );
        }

        const client = await Client.findOneAndUpdate(
            {
                _id: id,
                therapistId: req.user.id,
                isArchived: { $ne: true },
            },
            { $set: updates },
            {
                new: true,
                runValidators: true,
            }
        );

        if (!client) {
            return res.status(404).json({
                success: false,
                message: "Active client not found",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Client updated successfully",
            data: client,
        });

    } catch (error) {
        console.error("Update client error:", error.message);

        return res.status(error.statusCode || 500).json({
            success: false,
            code: error.code || undefined,
            message: error.statusCode
                ? error.message
                : "Unable to update client",
        });
    }
};

// Archive client.
const archiveClient = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid client ID",
            });
        }

        const client = await Client.findOneAndUpdate(
            {
                _id: id,
                therapistId: req.user.id,
                isArchived: { $ne: true },
            },
            { $set: { isArchived: true } },
            { new: true }
        );

        if (!client) {
            return res.status(404).json({
                success: false,
                message: "Active client not found",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Client archived successfully",
            data: client,
        });

    } catch (error) {
        console.error("Archive client error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to archive client",
        });
    }
};

// Restore archived client.
const restoreClient = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid client ID",
            });
        }

        const archivedClient = await Client.findOne({
            _id: id,
            therapistId: req.user.id,
            isArchived: true,
        });

        if (!archivedClient) {
            return res.status(404).json({
                success: false,
                message: "Archived client not found",
            });
        }

        if (archivedClient.status === "active") {
            await assertWithinLimit(
                req.user.id,
                "activeClients"
            );
        }

        const client = await Client.findOneAndUpdate(
            {
                _id: id,
                therapistId: req.user.id,
                isArchived: true,
            },
            { $set: { isArchived: false } },
            { new: true }
        );

        if (!client) {
            return res.status(404).json({
                success: false,
                message: "Archived client not found",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Client restored successfully",
            data: client,
        });

    } catch (error) {
        console.error("Restore client error:", error.message);

        return res.status(error.statusCode || 500).json({
            success: false,
            code: error.code || undefined,
            message: error.statusCode
                ? error.message
                : "Unable to restore client",
        });
    }
};

module.exports = {
    createClient,
    getClients,
    getClientById,
    updateClient,
    archiveClient,
    restoreClient,
};
