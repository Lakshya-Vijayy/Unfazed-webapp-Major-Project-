
const Therapist = require("../models/Therapist");

const {
    createNotification,
} = require("./notificationService");

const expireSubscriptions = async () => {
    try {
        const now = new Date();

        const expiredTherapists = await Therapist.find({
            tier: { $in: ["pro", "premium"] },
            subscriptionEndDate: {
                $ne: null,
                $lte: now,
            },
            subscriptionStatus: "active",
        }).select(
            "_id tier subscriptionEndDate currentSubscriptionPaymentId"
        );

        let expiredCount = 0;

        for (const therapist of expiredTherapists) {
            const previousPlan = therapist.tier;

            // Atomically downgrade only if this subscription is
            // still the same expired subscription.
            const updatedTherapist = await Therapist.findOneAndUpdate(
                {
                    _id: therapist._id,
                    tier: previousPlan,
                    subscriptionEndDate: therapist.subscriptionEndDate,
                    subscriptionStatus: "active",
                },
                {
                    $set: {
                        tier: "free",
                        subscriptionStatus: "expired",
                        subscriptionStartDate: null,
                        subscriptionEndDate: null,
                        currentSubscriptionPaymentId: null,
                    },
                },
                {
                    new: true,
                }
            );

            // A renewal or upgrade may have happened during the check.
            if (!updatedTherapist) {
                continue;
            }

            expiredCount += 1;

            try {
                const paymentId =
                    therapist.currentSubscriptionPaymentId;

                await createNotification({
                    therapistId: therapist._id,
                    recipientId: therapist._id,
                    recipientRole: "therapist",
                    type: "system",
                    title: "Subscription expired",
                    message: `Your ${previousPlan.toUpperCase()} subscription has expired. Your account has returned to the Free plan.`,
                    actionUrl: "/therapist/dashboard",
                    relatedId: paymentId || null,
                    idempotencyKey: `subscription-expired:${paymentId || therapist._id}`,
                });
            } catch (notificationError) {
                console.error(
                    `Expiry notification failed for therapist ${therapist._id}:`,
                    notificationError
                );
            }
        }

        console.log(
            `Subscription expiry check completed. Downgraded: ${expiredCount}`
        );

        return {
            success: true,
            expiredCount,
        };
    } catch (error) {
        console.error("Subscription expiry service error:", error);

        return {
            success: false,
            expiredCount: 0,
            message: error.message,
        };
    }
};

module.exports = {
    expireSubscriptions,
};
