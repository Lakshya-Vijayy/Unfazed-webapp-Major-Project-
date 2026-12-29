
const express = require("express");
const protectTherapist = require("../middleware/therapistAuthMiddleware");

const {
    getAvailability,
    updateAvailability,
} = require("../controllers/availabilityController");

const router = express.Router();

// Get therapist availability
router.get("/", protectTherapist, getAvailability);

// Create or update therapist availability
router.put("/", protectTherapist, updateAvailability);

module.exports = router;
