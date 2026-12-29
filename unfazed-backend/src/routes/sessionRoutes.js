
const express = require("express");

const protectTherapist = require("../middleware/therapistAuthMiddleware");
const protectClient = require("../middleware/clientAuthMiddleware");

const {
    createSession,
    getSessions,
    updateSessionStatus,
    getPublicAvailableSlots,
} = require("../controllers/sessionController");

const {
    createClientBooking,
} = require("../controllers/clientBookingController");

const {
    getMyAppointments,
    getCancellationPreview,
    cancelMyAppointment,
} = require("../controllers/clientSessionController");

const router = express.Router();

// Public route: Get available appointment slots.
router.get("/public/:slug/slots", getPublicAvailableSlots);

// Client routes.
router.post("/client-booking", protectClient, createClientBooking);

router.get(
    "/client-appointments",
    protectClient,
    getMyAppointments
);

router.get(
    "/client-appointments/:sessionId/cancellation-preview",
    protectClient,
    getCancellationPreview
);

router.patch(
    "/client-appointments/:sessionId/cancel",
    protectClient,
    cancelMyAppointment
);

// Therapist routes.
router.post("/", protectTherapist, createSession);
router.get("/", protectTherapist, getSessions);
router.patch("/:id/status", protectTherapist, updateSessionStatus);

module.exports = router;
