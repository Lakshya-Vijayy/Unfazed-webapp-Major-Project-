
const Notification = require("../models/Notification");

const {
    getIO,
    getNotificationRoom,
} = require("../sockets/socket");

const createNotification = async ({
    therapistId,
    recipientId,
    recipientRole,
    clientId = null,
    type,
    title,
    message,
    actionUrl = null,
    relatedId = null,
    idempotencyKey = null,
}) => {
    try {
        const notificationData = {
            therapistId,
            recipientId,
            recipientRole,
            clientId,
            type,
            title,
            message,
            actionUrl,
            relatedId,
        };

        let notification;
        let shouldEmit = true;

        if (idempotencyKey) {
            // Atomically create the notification only if this key
            // has not already been used.
            try {
                const result = await Notification.updateOne(
                    { idempotencyKey },
                    {
                        $setOnInsert: {
                            ...notificationData,
                            idempotencyKey,
                        },
                    },
                    { upsert: true }
                );

                shouldEmit = result.upsertedCount > 0;

                notification = await Notification.findOne({
                    idempotencyKey,
                });
            } catch (error) {
                // Another request may have inserted the same key
                // at the same time. Reuse its notification.
                if (error.code === 11000) {
                    shouldEmit = false;

                    notification = await Notification.findOne({
                        idempotencyKey,
                    });
                } else {
                    throw error;
                }
            }
        } else {
            // Preserve existing behavior for notifications
            // that do not require duplicate protection.
            notification = await Notification.create(notificationData);
        }

        if (!notification) {
            throw new Error("Notification could not be retrieved.");
        }

        // Emit only when a new notification was created.
        if (shouldEmit) {
            try {
                const io = getIO();

                const notificationRoom = getNotificationRoom(
                    recipientRole,
                    recipientId.toString()
                );

                io.to(notificationRoom).emit(
                    "new_notification",
                    notification
                );
            } catch (socketError) {
                console.error(
                    "Real-time notification delivery failed:",
                    socketError
                );
            }
        }

        return notification;
    } catch (error) {
        console.error("Create notification error:", error);
        throw error;
    }
};

module.exports = { createNotification };
