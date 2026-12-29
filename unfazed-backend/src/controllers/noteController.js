
const mongoose = require("mongoose");

const Session = require("../models/Session");
const SessionNote = require("../models/SessionNote");

// Create a clinical note for a therapist's appointment.
const createNote = async (req, res) => {
    try {
        const { sessionId, type, content } = req.body;

        if (!mongoose.Types.ObjectId.isValid(sessionId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid session ID",
            });
        }

        if (!["private", "shared"].includes(type)) {
            return res.status(400).json({
                success: false,
                message: "Note type must be private or shared",
            });
        }

        if (typeof content !== "string" || !content.trim()) {
            return res.status(400).json({
                success: false,
                message: "Note content is required",
            });
        }

        const session = await Session.findOne({
            _id: sessionId,
            therapistId: req.user.id,
        });

        if (!session) {
            return res.status(404).json({
                success: false,
                message: "Appointment not found",
            });
        }

        const note = await SessionNote.create({
            sessionId: session._id,
            therapistId: req.user.id,
            clientId: session.clientId,
            type,
            content: content.trim(),
        });

        return res.status(201).json({
            success: true,
            message: "Clinical note created successfully",
            data: note,
        });
    } catch (error) {
        console.error("Create clinical note error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to create clinical note",
        });
    }
};

// Get all notes belonging to a therapist's appointment.
const getSessionNotes = async (req, res) => {
    try {
        const { sessionId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(sessionId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid session ID",
            });
        }

        const session = await Session.findOne({
            _id: sessionId,
            therapistId: req.user.id,
        }).select("_id");

        if (!session) {
            return res.status(404).json({
                success: false,
                message: "Appointment not found",
            });
        }

        const notes = await SessionNote.find({
            sessionId: session._id,
            therapistId: req.user.id,
        }).sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: notes.length,
            data: notes,
        });
    } catch (error) {
        console.error("Get clinical notes error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve clinical notes",
        });
    }
};

// Update a therapist's existing note.
const updateNote = async (req, res) => {
    try {
        const { noteId } = req.params;
        const { type, content } = req.body;

        if (!mongoose.Types.ObjectId.isValid(noteId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid note ID",
            });
        }

        if (
            type !== undefined &&
            !["private", "shared"].includes(type)
        ) {
            return res.status(400).json({
                success: false,
                message: "Note type must be private or shared",
            });
        }

        if (
            content !== undefined &&
            (typeof content !== "string" || !content.trim())
        ) {
            return res.status(400).json({
                success: false,
                message: "Note content cannot be empty",
            });
        }

        const updates = {};

        if (type !== undefined) updates.type = type;
        if (content !== undefined) updates.content = content.trim();

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                success: false,
                message: "No changes provided",
            });
        }

        const note = await SessionNote.findOneAndUpdate(
            {
                _id: noteId,
                therapistId: req.user.id,
            },
            { $set: updates },
            {
                new: true,
                runValidators: true,
            }
        );

        if (!note) {
            return res.status(404).json({
                success: false,
                message: "Clinical note not found",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Clinical note updated successfully",
            data: note,
        });
    } catch (error) {
        console.error("Update clinical note error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to update clinical note",
        });
    }
};

// Delete a therapist's existing note.
const deleteNote = async (req, res) => {
    try {
        const { noteId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(noteId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid note ID",
            });
        }

        const note = await SessionNote.findOneAndDelete({
            _id: noteId,
            therapistId: req.user.id,
        });

        if (!note) {
            return res.status(404).json({
                success: false,
                message: "Clinical note not found",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Clinical note deleted successfully",
        });
    } catch (error) {
        console.error("Delete clinical note error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to delete clinical note",
        });
    }
};

module.exports = {
    createNote,
    getSessionNotes,
    updateNote,
    deleteNote,
};
