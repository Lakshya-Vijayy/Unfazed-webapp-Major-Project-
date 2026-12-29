
const express = require("express");

const protectTherapist = require("../middleware/therapistAuthMiddleware");

const {
    createNote,
    getSessionNotes,
    updateNote,
    deleteNote,
} = require("../controllers/noteController");

const router = express.Router();

// Therapist routes.
router.post("/", protectTherapist, createNote);
router.get("/session/:sessionId", protectTherapist, getSessionNotes);
router.put("/:noteId", protectTherapist, updateNote);
router.delete("/:noteId", protectTherapist, deleteNote);

module.exports = router;
