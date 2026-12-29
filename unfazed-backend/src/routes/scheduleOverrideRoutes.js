
const express = require("express");
const protectTherapist = require("../middleware/therapistAuthMiddleware");

const {
    getScheduleOverrides,
    saveScheduleOverride,
} = require("../controllers/scheduleOverrideController");

const router = express.Router();

router.get("/", protectTherapist, getScheduleOverrides);

router.put("/", protectTherapist, saveScheduleOverride);

module.exports = router;
