
const Therapist = require("../models/Therapist");
const Client = require("../models/Client");
const Service = require("../models/Service");
const SessionPackage = require("../models/SessionPackage");
const Session = require("../models/Session");

const subscriptionTierConfig = require("../config/subscriptionTierConfig");

const sessionStatuses = [
    "pending",
    "confirmed",
    "completed",
];

const getTherapistPlan = async (therapistId) => {
    const therapist = await Therapist.findById(therapistId).select(
        "tier timezone subscriptionStartDate subscriptionEndDate subscriptionStatus currentSubscriptionPaymentId"
    );

    if (!therapist) {
        const error = new Error("Therapist not found");
        error.statusCode = 404;
        throw error;
    }

    let tier = subscriptionTierConfig[therapist.tier]
        ? therapist.tier
        : "free";

    // Automatically expire paid subscriptions.
    if (
        tier !== "free" &&
        therapist.subscriptionEndDate &&
        new Date() >= new Date(therapist.subscriptionEndDate)
    ) {
        await Therapist.updateOne(
            {
                _id: therapist._id,
                tier: therapist.tier,
                subscriptionEndDate: therapist.subscriptionEndDate,
            },
            {
                $set: {
                    tier: "free",
                    subscriptionStatus: "expired",
                    subscriptionStartDate: null,
                    subscriptionEndDate: null,
                    currentSubscriptionPaymentId: null,
                },
            }
        );

        tier = "free";

        // Keep the in-memory document consistent with MongoDB.
        therapist.tier = "free";
        therapist.subscriptionStatus = "expired";
        therapist.subscriptionStartDate = null;
        therapist.subscriptionEndDate = null;
        therapist.currentSubscriptionPaymentId = null;
    }

    return {
        therapist,
        tier,
        plan: subscriptionTierConfig[tier],
    };
};

const getZonedDateAsUTC = (year, month, day, timezone) => {
    const targetTime = Date.UTC(year, month, day);

    let result = targetTime;

    for (let i = 0; i < 3; i++) {
        const parts = new Intl.DateTimeFormat("en-US", {
            timeZone: timezone,
            year: "numeric",
            month: "numeric",
            day: "numeric",
            hour: "numeric",
            minute: "numeric",
            second: "numeric",
            hourCycle: "h23",
        }).formatToParts(new Date(result));

        const values = {};

        parts.forEach((part) => {
            if (part.type !== "literal") {
                values[part.type] = Number(part.value);
            }
        });

        const representedTime = Date.UTC(
            values.year,
            values.month - 1,
            values.day,
            values.hour,
            values.minute,
            values.second
        );

        result += targetTime - representedTime;
    }

    return new Date(result);
};

const getMonthRange = (date, timezone) => {
    const parts = new Intl.DateTimeFormat("en-US", {
        timeZone: timezone,
        year: "numeric",
        month: "numeric",
    }).formatToParts(date);

    const values = {};

    parts.forEach((part) => {
        if (part.type !== "literal") {
            values[part.type] = Number(part.value);
        }
    });

    const year = values.year;
    const month = values.month - 1;

    return {
        start: getZonedDateAsUTC(year, month, 1, timezone),
        end: getZonedDateAsUTC(year, month + 1, 1, timezone),
    };
};

const getCurrentMonthRange = (timezone) => {
    return getMonthRange(new Date(), timezone);
};

const getUsage = async (therapistId, timezone = "Asia/Kolkata") => {
    const { start, end } = getCurrentMonthRange(timezone);

    const [
        activeClients,
        activeServices,
        activeSessionPackages,
        monthlySessions,
    ] = await Promise.all([
        Client.countDocuments({
            therapistId,
            status: "active",
            isArchived: { $ne: true },
        }),

        Service.countDocuments({
            therapistId,
            isActive: true,
        }),

        SessionPackage.countDocuments({
            therapistId,
            isActive: true,
        }),

        Session.countDocuments({
            therapistId,
            startTime: {
                $gte: start,
                $lt: end,
            },
            status: {
                $in: sessionStatuses,
            },
        }),
    ]);

    return {
        activeClients,
        monthlySessions,
        services: activeServices,
        sessionPackages: activeSessionPackages,
    };
};

const getSubscriptionSummary = async (therapistId) => {
    const { therapist, tier, plan } = await getTherapistPlan(therapistId);

    const usage = await getUsage(
        therapistId,
        therapist.timezone || "Asia/Kolkata"
    );

    return {
        tier,
        planName: plan.name,
        price: plan.price,
        limits: plan.limits,
        features: plan.features,
        usage,
        subscriptionStartDate: therapist.subscriptionStartDate,
        subscriptionEndDate: therapist.subscriptionEndDate,
        subscriptionStatus: therapist.subscriptionStatus,
    };
};

const canAccess = async (therapistId, featureKey) => {
    const { plan } = await getTherapistPlan(therapistId);

    return plan.features[featureKey] === true;
};

const checkLimit = async (therapistId, resource) => {
    const summary = await getSubscriptionSummary(therapistId);

    const allowed = summary.limits[resource];
    const used = summary.usage[resource];

    if (allowed === undefined || used === undefined) {
        throw new Error(`Unknown subscription resource: ${resource}`);
    }

    return {
        allowed: allowed === null || used < allowed,
        limit: allowed,
        used,
        remaining:
            allowed === null ? null : Math.max(allowed - used, 0),
    };
};

// Check the monthly limit for the appointment's month.
const assertMonthlySessionLimit = async (
    therapistId,
    appointmentDate
) => {
    const date = new Date(appointmentDate);

    if (Number.isNaN(date.getTime())) {
        throw new Error("Invalid appointment date for subscription check");
    }

    const { therapist, plan } = await getTherapistPlan(therapistId);

    const limit = plan.limits.monthlySessions;

    if (limit === null) {
        return {
            allowed: true,
            limit: null,
            used: 0,
            remaining: null,
        };
    }

    const timezone = therapist.timezone || "Asia/Kolkata";
    const { start, end } = getMonthRange(date, timezone);

    const used = await Session.countDocuments({
        therapistId,
        startTime: {
            $gte: start,
            $lt: end,
        },
        status: {
            $in: sessionStatuses,
        },
    });

    const result = {
        allowed: used < limit,
        limit,
        used,
        remaining: Math.max(limit - used, 0),
    };

    if (!result.allowed) {
        const monthName = new Intl.DateTimeFormat("en-US", {
            month: "long",
            year: "numeric",
            timeZone: timezone,
        }).format(date);

        const error = new Error(
            `The therapist's appointments are full for ${monthName}. Please try booking in another month.`
        );

        error.statusCode = 403;
        error.code = "PLAN_LIMIT_REACHED";
        error.resource = "monthlySessions";
        error.limit = limit;
        error.used = used;

        throw error;
    }

    return result;
};

const assertWithinLimit = async (therapistId, resource) => {
    const result = await checkLimit(therapistId, resource);

    if (!result.allowed) {
        const error = new Error(
            `You have reached your ${resource} limit. Please upgrade your subscription.`
        );

        error.statusCode = 403;
        error.code = "PLAN_LIMIT_REACHED";
        error.resource = resource;
        error.limit = result.limit;
        error.used = result.used;

        throw error;
    }

    return result;
};

module.exports = {
    getTherapistPlan,
    getUsage,
    getSubscriptionSummary,
    canAccess,
    checkLimit,
    assertWithinLimit,
    assertMonthlySessionLimit,
};
