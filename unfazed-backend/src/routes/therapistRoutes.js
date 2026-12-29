
const express = require("express");
const protectTherapist = require("../middleware/therapistAuthMiddleware");

const {
    getMyProfile,
    updateMyProfile,
    getPublicProfile,
    getPublicTherapists,
    getSpecializationOptions,
} = require("../controllers/therapistController");

const router = express.Router();

// Public specialization options
router.get("/specialization-options", getSpecializationOptions);

// Public therapist profile
router.get("/public/:slug", getPublicProfile);

// Public therapist directory
router.get("/public", getPublicTherapists);

// Logged-in therapist profile
router.get("/me", protectTherapist, getMyProfile);

// Update logged-in therapist profile
router.put("/me", protectTherapist, updateMyProfile);

module.exports = router;
