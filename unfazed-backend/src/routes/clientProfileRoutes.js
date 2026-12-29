
const express = require("express");

const protectClient = require("../middleware/clientAuthMiddleware");

const {
    getClientProfile,
    getMyPackages,
    savePackageForLater,
    getMySavedPackages,
    removeSavedPackage,
    getClientIntake,
    submitClientIntake,
    updateMyConsent,
    getMyConsent,
} = require("../controllers/clientProfileController");

const {
    getMySharedSessionNotes,
} = require("../controllers/clientSessionController");

const router = express.Router();

// Client profile
router.get("/me", protectClient, getClientProfile);

// Client intake
router.get("/intake/:therapistId", protectClient, getClientIntake);
router.put("/intake/:therapistId", protectClient, submitClientIntake);

// Client consent
router.get("/consent/:therapistId", protectClient, getMyConsent);
router.patch("/consent/:therapistId", protectClient, updateMyConsent);

// Purchased packages
router.get("/packages", protectClient, getMyPackages);

// Saved packages
router.post("/saved-packages", protectClient, savePackageForLater);
router.get("/saved-packages", protectClient, getMySavedPackages);
router.delete("/saved-packages/:id", protectClient, removeSavedPackage);

// Shared clinical notes
router.get(
    "/sessions/:sessionId/notes",
    protectClient,
    getMySharedSessionNotes
);

module.exports = router;
