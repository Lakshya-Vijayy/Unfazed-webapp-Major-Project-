
const mongoose = require("mongoose");
const ChatMessage = require("../models/ChatMessage");
const Client = require("../models/Client");
const { getIO } = require("../sockets/socket");

// Find the CRM client record connecting the authenticated user
// to the requested therapist.
const getAuthorizedClient = async (user, therapistId, clientId) => {
    if (
        !mongoose.Types.ObjectId.isValid(therapistId) ||
        !mongoose.Types.ObjectId.isValid(clientId)
    ) {
        return null;
    }

    if (user.role === "therapist") {
        if (user.id !== therapistId) {
            return null;
        }

        return Client.findOne({
            _id: clientId,
            therapistId: user.id,
            clientAccountId: { $ne: null },
            isArchived: false,
        });
    }

    if (user.role === "client") {
        return Client.findOne({
            _id: clientId,
            therapistId,
            clientAccountId: user.id,
            isArchived: false,
        });
    }

    return null;
};

// Get conversation history.
const getMessages = async (req, res) => {
    try {
        const { therapistId, clientId } = req.params;

        const client = await getAuthorizedClient(
            req.user,
            therapistId,
            clientId
        );

        if (!client) {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to access this conversation.",
            });
        }

        const messages = await ChatMessage.find({
            therapistId,
            clientId,
        }).sort({ createdAt: 1 });

        return res.status(200).json({
            success: true,
            messages,
        });
    } catch (error) {
        console.error("Get chat messages error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve messages.",
        });
    }
};

// Send a message.
const sendMessage = async (req, res) => {
    try {
        const { therapistId, clientId } = req.params;
        const { message } = req.body;

        if (
            typeof message !== "string" ||
            !message.trim() ||
            message.trim().length > 3000
        ) {
            return res.status(400).json({
                success: false,
                message: "Message must contain between 1 and 3000 characters.",
            });
        }

        const client = await getAuthorizedClient(
            req.user,
            therapistId,
            clientId
        );

        if (!client) {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to send messages in this conversation.",
            });
        }

        const newMessage = await ChatMessage.create({
            therapistId,
            clientId,
            senderId: req.user.id,
            senderRole: req.user.role,
            message: message.trim(),
        });

        return res.status(201).json({
            success: true,
            message: "Message sent successfully.",
            data: newMessage,
        });
    } catch (error) {
        console.error("Send chat message error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to send message.",
        });
    }
};

// Mark messages from the other participant as read.
const markMessagesAsRead = async (req, res) => {
    try {
        const { therapistId, clientId } = req.params;

        const client = await getAuthorizedClient(
            req.user,
            therapistId,
            clientId
        );

        if (!client) {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to access this conversation.",
            });
        }

        const result = await ChatMessage.updateMany(
            {
                therapistId,
                clientId,
                senderId: { $ne: req.user.id },
                isRead: false,
            },
            {
                $set: {
                    isRead: true,
                    readAt: new Date(),
                },
            }
        );

        // Notify both participants when messages are marked as read.
        if (result.modifiedCount > 0) {
            const room = `chat:${therapistId}:${clientId}`;

            getIO().to(room).emit("messages_read", {
                therapistId,
                clientId,
                readerRole: req.user.role,
                updatedCount: result.modifiedCount,
            });
        }

        return res.status(200).json({
            success: true,
            message: "Messages marked as read.",
            updatedCount: result.modifiedCount,
        });
    } catch (error) {
        console.error("Mark chat messages as read error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to update message read status.",
        });
    }
};

module.exports = {
    getMessages,
    sendMessage,
    markMessagesAsRead,
};
