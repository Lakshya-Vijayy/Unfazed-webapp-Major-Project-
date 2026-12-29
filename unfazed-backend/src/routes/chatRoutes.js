
const express = require("express");
const protect = require("../middleware/authMiddleware");

const {
    getMessages,
    sendMessage,
    markMessagesAsRead,
} = require("../controllers/chatController");

const router = express.Router();

// All chat routes require authentication.
router.use(protect);

// Get conversation history.
router.get(
    "/:therapistId/:clientId",
    getMessages
);

// Send a message.
router.post(
    "/:therapistId/:clientId",
    sendMessage
);

// Mark received messages as read.
router.patch(
    "/:therapistId/:clientId/read",
    markMessagesAsRead
);

module.exports = router;
