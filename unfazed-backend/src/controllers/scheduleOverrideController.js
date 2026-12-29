const ScheduleOverride = require("../models/ScheduleOverride");

// Get all schedule overrides for the logged-in therapist
const getScheduleOverrides = async (req, res) => {
    try {
        const overrides = await ScheduleOverride.find({
            therapistId: req.user.id,
        }).sort({ date: 1 });

        res.status(200).json({
            success: true,
            data: overrides,
        });

    } catch (error) {
        console.error("Get schedule overrides error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to fetch schedule overrides",
        });
    }
};

// Create or update a schedule override
const saveScheduleOverride = async (req, res) => {
    try {
        const {
            date,
            isBlocked,
            startTime,
            endTime,
            note,
        } = req.body;

        if (!date) {
            return res.status(400).json({
                success: false,
                message: "Date is required",
            });
        }

        const override = await ScheduleOverride.findOneAndUpdate(
            {
                therapistId: req.user.id,
                date,
            },
            {
                $set: {
                    isBlocked,
                    startTime,
                    endTime,
                    note,
                },
                $setOnInsert: {
                    therapistId: req.user.id,
                    date,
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
            message: "Schedule override saved successfully",
            data: override,
        });

    } catch (error) {
        console.error("Save schedule override error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to save schedule override",
        });
    }
};

module.exports = {
    getScheduleOverrides,
    saveScheduleOverride,
};