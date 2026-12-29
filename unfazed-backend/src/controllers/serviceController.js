
const mongoose = require("mongoose");
const Service = require("../models/Service");
const Therapist = require("../models/Therapist");

const {
    assertWithinLimit,
} = require("../services/entitlementService");

const createService = async (req, res) => {
    try {
        const {
            name,
            description,
            duration,
            price,
            sessionType,
        } = req.body;

        if (
            !name ||
            typeof duration !== "number" ||
            typeof price !== "number" ||
            !Number.isInteger(duration) ||
            !Number.isInteger(price) ||
            duration < 1 ||
            price < 0 ||
            !["online", "in-person"].includes(sessionType || "online")
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide valid service details",
            });
        }

        await assertWithinLimit(req.user.id, "services");

        const service = await Service.create({
            therapistId: req.user.id,
            name,
            description: description || "",
            duration,
            price,
            sessionType: sessionType || "online",
        });

        return res.status(201).json({
            success: true,
            message: "Service created successfully",
            data: service,
        });
    } catch (error) {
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

        console.error("Create service error:", error);

        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.statusCode
                ? error.message
                : "Unable to create service",
        });
    }
};

const getMyServices = async (req, res) => {
    try {
        const services = await Service.find({
            therapistId: req.user.id,
        }).sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: services.length,
            data: services,
        });
    } catch (error) {
        console.error("Get services error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch services",
        });
    }
};

const getPublicServices = async (req, res) => {
    try {
        const { slug } = req.params;

        const therapist = await Therapist.findOne({
            slug,
            isActive: true,
        }).select("_id");

        if (!therapist) {
            return res.status(404).json({
                success: false,
                message: "Therapist not found",
            });
        }

        const services = await Service.find({
            therapistId: therapist._id,
            isActive: true,
        })
            .select("name description duration price sessionType")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: services.length,
            data: services,
        });
    } catch (error) {
        console.error("Get public services error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch public services",
        });
    }
};

const updateService = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid service ID",
            });
        }

        const allowedFields = [
            "name",
            "description",
            "duration",
            "price",
            "sessionType",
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
                message: "Service name is required",
            });
        }

        if (
            updates.duration !== undefined &&
            (!Number.isInteger(updates.duration) || updates.duration < 1)
        ) {
            return res.status(400).json({
                success: false,
                message: "Duration must be a positive integer",
            });
        }

        if (
            updates.price !== undefined &&
            (!Number.isInteger(updates.price) || updates.price < 0)
        ) {
            return res.status(400).json({
                success: false,
                message: "Price must be a non-negative integer in paise",
            });
        }

        if (
            updates.sessionType !== undefined &&
            !["online", "in-person"].includes(updates.sessionType)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid session type",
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

        if (
            updates.description !== undefined &&
            typeof updates.description !== "string"
        ) {
            return res.status(400).json({
                success: false,
                message: "Description must be a string",
            });
        }

        if (updates.name !== undefined) {
            updates.name = updates.name.trim();
        }

        const existingService = await Service.findOne({
            _id: id,
            therapistId: req.user.id,
        });

        if (!existingService) {
            return res.status(404).json({
                success: false,
                message: "Service not found",
            });
        }

        if (
            updates.isActive === true &&
            existingService.isActive !== true
        ) {
            await assertWithinLimit(req.user.id, "services");
        }

        const service = await Service.findOneAndUpdate(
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
            message: "Service updated successfully",
            data: service,
        });
    } catch (error) {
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

        console.error("Update service error:", error);

        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.statusCode
                ? error.message
                : "Unable to update service",
        });
    }
};

module.exports = {
    createService,
    getMyServices,
    getPublicServices,
    updateService,
};
