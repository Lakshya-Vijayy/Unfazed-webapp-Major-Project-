
const express = require("express");

const protectTherapist = require("../middleware/therapistAuthMiddleware");

const {
    createClient,
    getClients,
    getClientById,
    updateClient,
    archiveClient,
    restoreClient,
} = require("../controllers/clientController");

const {
    getClientConsentHistory,
} = require("../controllers/clientConsentController");

const router = express.Router();

// Therapist CRM routes
router.post("/", protectTherapist, createClient);
router.get("/", protectTherapist, getClients);
router.get("/:id", protectTherapist, getClientById);
router.put("/:id", protectTherapist, updateClient);
router.patch("/:id/archive", protectTherapist, archiveClient);
router.patch("/:id/restore", protectTherapist, restoreClient);

// Therapist: view consent history only
router.get("/:id/consent", protectTherapist, getClientConsentHistory);

module.exports = router;
