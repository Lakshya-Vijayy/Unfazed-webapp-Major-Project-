
const Therapist = require("../models/Therapist");
const Service = require("../models/Service");

const specializationOptions = require("../config/specializationOptions");

const allowedGenders = ["Male", "Female", "Other"];

// Get specialization options for therapist profiles and client search
const getSpecializationOptions = async (req, res) => {
    try {
        const customTags = await Therapist.distinct("specializations", {
            isActive: true,
        });

        const predefinedSet = new Set(
            specializationOptions.map((tag) => tag.toLowerCase())
        );

        const customSpecializations = customTags
            .filter((tag) => {
                return (
                    typeof tag === "string" &&
                    tag.trim() &&
                    !predefinedSet.has(tag.trim().toLowerCase())
                );
            })
            .map((tag) => tag.trim())
            .sort((a, b) => a.localeCompare(b));

        res.status(200).json({
            success: true,
            data: {
                predefined: specializationOptions,
                custom: customSpecializations,
            },
        });
    } catch (error) {
        console.error("Get specialization options error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to fetch specialization options",
        });
    }
};

// Validate specialization selections
const validateSpecializations = (specializations) => {
    if (!Array.isArray(specializations)) {
        return {
            valid: false,
            message: "Specializations must be an array",
        };
    }

    const cleaned = specializations
        .filter((tag) => typeof tag === "string")
        .map((tag) => tag.trim())
        .filter(Boolean);

    if (cleaned.length !== specializations.length) {
        return {
            valid: false,
            message: "Invalid specialization values",
        };
    }

    const uniqueTags = new Set();

    for (const tag of cleaned) {
        const normalized = tag.toLowerCase();

        if (uniqueTags.has(normalized)) {
            return {
                valid: false,
                message: `Duplicate specialization: ${tag}`,
            };
        }

        uniqueTags.add(normalized);

        if (tag.length > 60) {
            return {
                valid: false,
                message: "Each specialization must be 60 characters or fewer",
            };
        }

        // Custom tags are allowed.
    }

    return {
        valid: true,
        data: cleaned,
    };
};

// Get logged-in therapist profile
const getMyProfile = async (req, res) => {
    try {
        const therapist = await Therapist.findById(req.user.id)
            .select("-password_hash");

        if (!therapist) {
            return res.status(404).json({
                success: false,
                message: "Therapist not found",
            });
        }

        res.status(200).json({
            success: true,
            data: therapist,
        });
    } catch (error) {
        console.error("Get profile error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to fetch profile",
        });
    }
};

// Update logged-in therapist profile
const updateMyProfile = async (req, res) => {
    try {
        const allowedFields = [
            "name",
            "bio",
            "gender",
            "specializations",
            "languages",
            "services",
            "timezone",
        ];

        const updates = {};

        allowedFields.forEach((field) => {
            if (req.body[field] !== undefined) {
                updates[field] = req.body[field];
            }
        });

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                success: false,
                message: "No valid profile fields provided",
            });
        }

        if (
            updates.gender !== undefined &&
            (
                typeof updates.gender !== "string" ||
                !allowedGenders.includes(updates.gender)
            )
        ) {
            return res.status(400).json({
                success: false,
                message: "Please select a valid gender",
            });
        }

        if (updates.specializations !== undefined) {
            const validation = validateSpecializations(
                updates.specializations
            );

            if (!validation.valid) {
                return res.status(400).json({
                    success: false,
                    message: validation.message,
                });
            }

            updates.specializations = validation.data;
        }

        const therapist = await Therapist.findByIdAndUpdate(
            req.user.id,
            { $set: updates },
            {
                new: true,
                runValidators: true,
            }
        ).select("-password_hash");

        if (!therapist) {
            return res.status(404).json({
                success: false,
                message: "Therapist not found",
            });
        }

        res.status(200).json({
            success: true,
            message: "Profile updated successfully",
            data: therapist,
        });
    } catch (error) {
        console.error("Update profile error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to update profile",
        });
    }
};

// Get public therapist profile by slug
const getPublicProfile = async (req, res) => {
    try {
        const { slug } = req.params;

        const therapist = await Therapist.findOne({
            slug,
            isActive: true,
        }).select(
            "name slug bio gender specializations languages services timezone"
        );

        if (!therapist) {
            return res.status(404).json({
                success: false,
                message: "Therapist profile not found",
            });
        }

        res.status(200).json({
            success: true,
            data: therapist,
        });
    } catch (error) {
        console.error("Public profile error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to fetch public profile",
        });
    }
};

// Get all active therapists who offer active services
const getPublicTherapists = async (req, res) => {
    try {
        const therapistIds = await Service.distinct("therapistId", {
            isActive: true,
        });

        const therapists = await Therapist.find({
            _id: { $in: therapistIds },
            isActive: true,
        }).select(
            "name slug bio gender specializations languages"
        ).sort({ name: 1 });

        res.status(200).json({
            success: true,
            count: therapists.length,
            data: therapists,
        });
    } catch (error) {
        console.error("Public therapists error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to fetch therapists",
        });
    }
};

module.exports = {
    getMyProfile,
    updateMyProfile,
    getPublicProfile,
    getPublicTherapists,
    getSpecializationOptions,
};
