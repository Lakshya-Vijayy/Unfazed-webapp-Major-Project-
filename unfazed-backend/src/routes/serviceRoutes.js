
const express = require("express");

const protectTherapist = require("../middleware/therapistAuthMiddleware");

const {
    createService,
    getMyServices,
    getPublicServices,
    updateService,
} = require("../controllers/serviceController");

const router = express.Router();

// Public services for a therapist
router.get("/public/:slug", getPublicServices);

// Create a service
router.post("/", protectTherapist, createService);

// Get logged-in therapist's services
router.get("/", protectTherapist, getMyServices);

// Update a service
router.put("/:id", protectTherapist, updateService);

module.exports = router;
