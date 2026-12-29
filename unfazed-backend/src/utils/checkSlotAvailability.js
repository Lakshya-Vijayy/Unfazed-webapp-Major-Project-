
const Availability = require("../models/Availability");
const ScheduleOverride = require("../models/ScheduleOverride");
const Session = require("../models/Session");
const Therapist = require("../models/Therapist");

const checkSlotAvailability = async (
    therapistId,
    startTime,
    endTime
) => {
    // 1. Validate appointment dates.
    if (
        !(startTime instanceof Date) ||
        !(endTime instanceof Date) ||
        Number.isNaN(startTime.getTime()) ||
        Number.isNaN(endTime.getTime()) ||
        endTime <= startTime
    ) {
        return {
            available: false,
            message: "Invalid appointment time",
        };
    }

    // 2. Reject appointments in the past.
    const now = new Date();

    if (startTime <= now) {
        return {
            available: false,
            message: "Cannot create appointments in the past",
        };
    }

    // 3. Get therapist's availability.
    const availability = await Availability.findOne({ therapistId });

    if (!availability) {
        return {
            available: false,
            message: "Therapist availability is not configured",
        };
    }

    // 4. Get therapist's configured timezone.
    const therapist = await Therapist.findById(therapistId)
        .select("timezone");

    const timezone = therapist?.timezone || "Asia/Kolkata";

    // 5. Convert UTC dates into therapist-local date parts.
    const getLocalParts = (date) => {
        const parts = new Intl.DateTimeFormat("en-GB", {
            timeZone: timezone,
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
            weekday: "short",
            hour: "2-digit",
            minute: "2-digit",
            hourCycle: "h23",
        }).formatToParts(date);

        return Object.fromEntries(
            parts.map((part) => [part.type, part.value])
        );
    };

    const localStart = getLocalParts(startTime);
    const localEnd = getLocalParts(endTime);

    const dayMap = {
        Sun: 0,
        Mon: 1,
        Tue: 2,
        Wed: 3,
        Thu: 4,
        Fri: 5,
        Sat: 6,
    };

    const day = dayMap[localStart.weekday];

    const requestedStart = `${localStart.hour}:${localStart.minute}`;
    const requestedEnd = `${localEnd.hour}:${localEnd.minute}`;

    const startDate = `${localStart.year}-${localStart.month}-${localStart.day}`;
    const endDate = `${localEnd.year}-${localEnd.month}-${localEnd.day}`;

    // 6. Reject appointments crossing local calendar days.
    if (startDate !== endDate) {
        return {
            available: false,
            message: "Appointments cannot cross calendar days",
        };
    }

    // 7. Check date-specific schedule override.
    const override = await ScheduleOverride.findOne({
        therapistId,
        date: startDate,
    });

    if (override?.isBlocked) {
        return {
            available: false,
            message: "Therapist is unavailable on this date",
        };
    }

    // 8. Determine working hours.
    let workingHours;

    if (override) {
        workingHours = {
            startTime: override.startTime,
            endTime: override.endTime,
        };
    } else {
        workingHours = availability.weeklySchedule.find(
            (item) => item.day === day
        );

        if (!workingHours || !workingHours.isAvailable) {
            return {
                available: false,
                message: "Therapist is not available on this day",
            };
        }
    }

    // 9. Check working hours.
    if (
        !workingHours.startTime ||
        !workingHours.endTime ||
        requestedStart < workingHours.startTime ||
        requestedEnd > workingHours.endTime
    ) {
        return {
            available: false,
            message: "Appointment is outside working hours",
        };
    }

    // 10. Validate the selected service duration.
    // Duration is now determined by the selected service,
    // not by the therapist's global availability setting.
    const duration = (endTime - startTime) / 60000;

    if (!Number.isInteger(duration) || duration <= 0) {
        return {
            available: false,
            message: "Invalid appointment duration",
        };
    }

    // 11. Check overlapping appointments and buffer time.
    const bufferMinutes = availability.bufferTime || 0;
    const bufferMilliseconds = bufferMinutes * 60000;

    const overlappingSession = await Session.findOne({
        therapistId,
        status: { $in: ["pending", "confirmed"] },
        startTime: {
            $lt: new Date(endTime.getTime() + bufferMilliseconds),
        },
        endTime: {
            $gt: new Date(startTime.getTime() - bufferMilliseconds),
        },
    });

    if (overlappingSession) {
        return {
            available: false,
            message: "This time slot conflicts with another appointment or buffer time",
        };
    }

    return {
        available: true,
        message: "Time slot is available",
    };
};

module.exports = checkSlotAvailability;
    