
const express = require("express");

const protectTherapist = require("../middleware/therapistAuthMiddleware");

const {
    createPackage,
    getMyPackages,
    getMyClientPackages,
    getPublicPackages,
    updatePackage,
    getActivePackagesForClient,
    getPackageUsageHistory,
} = require("../controllers/sessionPackageController");

const router = express.Router();

// Public packages for a therapist
router.get("/public/:therapistId", getPublicPackages);

// Create a session package
router.post("/", protectTherapist, createPackage);

// Get logged-in therapist's packages
router.get("/", protectTherapist, getMyPackages);

// Update or deactivate a package
router.put("/:id", protectTherapist, updatePackage);

// Get packages purchased by the therapist's clients
router.get("/my-clients", protectTherapist, getMyClientPackages);

// Get active packages for a specific client
router.get(
    "/client/:clientId/active",
    protectTherapist,
    getActivePackagesForClient
);

router.get(
    "/:clientPackageId/usage-history",
    protectTherapist,
    getPackageUsageHistory
);

module.exports = router;
