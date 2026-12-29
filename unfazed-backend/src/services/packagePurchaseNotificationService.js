
const Payment = require("../models/Payment");
const ClientPackage = require("../models/ClientPackage");

const { createNotification } = require("./notificationService");

const sendPackagePurchaseNotifications = async (paymentId) => {
    try {
        const payment = await Payment.findOne({
            _id: paymentId,
            status: "paid",
            clientPackageId: { $ne: null },
        });

        if (!payment) {
            return;
        }

        const clientPackage = await ClientPackage.findById(
            payment.clientPackageId
        ).populate("packageId", "name");

        if (!clientPackage || clientPackage.status !== "active") {
            throw new Error(
                "Active client package not found for notification"
            );
        }

        const packageName =
            clientPackage.packageId?.name || "Session Package";

        const notificationResults = await Promise.allSettled([
            createNotification({
                therapistId: payment.therapistId,
                recipientId: payment.therapistId,
                recipientRole: "therapist",
                type: "payment",
                title: "New Package Purchased",
                message: `A client purchased your ${packageName} package.`,
                actionUrl: "/therapist-dashboard",
                relatedId: clientPackage._id,
                idempotencyKey: `package-purchase-${payment._id}-therapist`,
            }),

            createNotification({
                therapistId: payment.therapistId,
                recipientId: payment.clientAccountId,
                recipientRole: "client",
                type: "payment",
                title: "Package Purchase Successful",
                message: `Your ${packageName} package has been activated successfully.`,
                actionUrl: "/client-dashboard",
                relatedId: clientPackage._id,
                idempotencyKey: `package-purchase-${payment._id}-client`,
            }),
        ]);

        const failedNotifications = notificationResults.filter(
            (result) => result.status === "rejected"
        );

        if (failedNotifications.length > 0) {
            throw new Error(
                `${failedNotifications.length} package purchase notification(s) failed.`
            );
        }

        // Mark delivery complete only after both notifications
        // have been successfully created or already existed.
        await Payment.updateOne(
            {
                _id: payment._id,
                packagePurchaseNotificationsSent: false,
            },
            {
                $set: {
                    packagePurchaseNotificationsSent: true,
                },
            }
        );
    } catch (error) {
        console.error(
            "Package purchase notification error:",
            error
        );
    }
};

module.exports = {
    sendPackagePurchaseNotifications,
};
