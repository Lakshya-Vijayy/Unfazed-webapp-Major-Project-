
const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");

const Client = require("../models/Client");
const ChatMessage = require("../models/ChatMessage");

let io;

const getConversationRoom = (therapistId, clientId) => {
    return `chat:${therapistId}:${clientId}`;
};

// Every user gets a private notification room.
const getNotificationRoom = (role, userId) => {
    return `notifications:${role}:${userId}`;
};

const getAuthorizedClient = async (user, therapistId, clientId) => {
    if (!therapistId || !clientId) {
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

const initializeSocket = (server) => {
    io = new Server(server, {
        cors: {
            origin: process.env.CLIENT_URL,
            methods: ["GET", "POST"],
        },
    });

    // Authenticate every socket connection.
    io.use((socket, next) => {
        try {
            const token = socket.handshake.auth?.token;

            if (!token) {
                return next(new Error("Authentication required."));
            }

            const decoded = jwt.verify(
                token,
                process.env.JWT_SECRET
            );

            if (
                !decoded.sub ||
                !["therapist", "client"].includes(decoded.role)
            ) {
                return next(new Error("Invalid user credentials."));
            }

            socket.user = {
                id: decoded.sub,
                role: decoded.role,
            };

            next();
        } catch (error) {
            next(new Error("Invalid or expired token."));
        }
    });

    io.on("connection", async (socket) => {
        console.log(
            `Authenticated ${socket.user.role} connected: ${socket.user.id}`
        );

        // Automatically join the user's private notification room.
        const notificationRoom = getNotificationRoom(
            socket.user.role,
            socket.user.id
        );

        await socket.join(notificationRoom);

        console.log(
            `${socket.user.role} joined notification room: ${notificationRoom}`
        );

        // Join chat only after checking the CRM relationship.
        socket.on("join_chat", async (data, callback) => {
            try {
                const { therapistId, clientId } = data || {};

                const client = await getAuthorizedClient(
                    socket.user,
                    therapistId,
                    clientId
                );

                if (!client) {
                    return callback?.({
                        success: false,
                        message: "You are not authorized to join this conversation.",
                    });
                }

                const room = getConversationRoom(
                    therapistId,
                    clientId
                );

                await socket.join(room);

                callback?.({
                    success: true,
                    message: "Joined conversation successfully.",
                });
            } catch (error) {
                console.error("Join chat error:", error);

                callback?.({
                    success: false,
                    message: "Failed to join conversation.",
                });
            }
        });

        // Send and persist a message.
        socket.on("send_message", async (data, callback) => {
            try {
                const {
                    therapistId,
                    clientId,
                    message,
                } = data || {};

                if (
                    typeof message !== "string" ||
                    !message.trim() ||
                    message.trim().length > 3000
                ) {
                    return callback?.({
                        success: false,
                        message: "Invalid message.",
                    });
                }

                const client = await getAuthorizedClient(
                    socket.user,
                    therapistId,
                    clientId
                );

                if (!client) {
                    return callback?.({
                        success: false,
                        message: "You are not authorized to send messages.",
                    });
                }

                const room = getConversationRoom(
                    therapistId,
                    clientId
                );

                if (!socket.rooms.has(room)) {
                    return callback?.({
                        success: false,
                        message: "Join the conversation before sending messages.",
                    });
                }

                const newMessage = await ChatMessage.create({
                    therapistId,
                    clientId,
                    senderId: socket.user.id,
                    senderRole: socket.user.role,
                    message: message.trim(),
                });

                io.to(room).emit("new_message", newMessage);

                callback?.({
                    success: true,
                    data: newMessage,
                });
            } catch (error) {
                console.error("Send socket message error:", error);

                callback?.({
                    success: false,
                    message: "Failed to send message.",
                });
            }
        });

        socket.on("disconnect", () => {
            console.log(
                `${socket.user.role} disconnected: ${socket.user.id}`
            );
        });
    });

    console.log("Socket.io initialized successfully");

    return io;
};

const getIO = () => {
    if (!io) {
        throw new Error("Socket.io has not been initialized.");
    }

    return io;
};

module.exports = initializeSocket;
module.exports.getIO = getIO;
module.exports.getNotificationRoom = getNotificationRoom;
