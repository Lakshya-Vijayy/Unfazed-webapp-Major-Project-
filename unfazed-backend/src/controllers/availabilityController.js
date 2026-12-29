
const Availability = require("../models/Availability");

// Get therapist availability
const getAvailability = async (req, res) => {
    try {
        const availability = await Availability.findOne({
            therapistId: req.user.id,
        });

        if (!availability) {
            return res.status(404).json({
                success: false,
                message: "Availability not configured yet",
            });
        }

        res.status(200).json({
            success: true,
            data: availability,
        });

    } catch (error) {
        console.error("Get availability error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to fetch availability",
        });
    }
};

// Create or update therapist availability
const updateAvailability = async (req, res) => {
    try {
        const {
            weeklySchedule,
            sessionDuration,
            bufferTime,
        } = req.body;

        const updates = {};

        if (weeklySchedule !== undefined) {
            updates.weeklySchedule = weeklySchedule;
        }

        if (sessionDuration !== undefined) {
            updates.sessionDuration = sessionDuration;
        }

        if (bufferTime !== undefined) {
            updates.bufferTime = bufferTime;
        }

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                success: false,
                message: "No availability details provided",
            });
        }

        const availability = await Availability.findOneAndUpdate(
            { therapistId: req.user.id },
            {
                $set: updates,
                $setOnInsert: {
                    therapistId: req.user.id,
                },
            },
            {
                new: true,
                upsert: true,
                runValidators: true,
                setDefaultsOnInsert: true,
            }
        );

        res.status(200).json({
            success: true,
            message: "Availability saved successfully",
            data: availability,
        });

    } catch (error) {
        console.error("Update availability error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to update availability",
        });
    }
};

module.exports = {
    getAvailability,
    updateAvailability,
};
