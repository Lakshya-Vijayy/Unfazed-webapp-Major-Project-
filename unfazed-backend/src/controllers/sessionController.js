
const mongoose = require("mongoose");

const Session = require("../models/Session");
const Client = require("../models/Client");
const Therapist = require("../models/Therapist");
const Availability = require("../models/Availability");
const ScheduleOverride = require("../models/ScheduleOverride");
const Service = require("../models/Service");
const ClientPackage = require("../models/ClientPackage");
const PackageSessionUsage = require("../models/PackageSessionUsage");
const Payment = require("../models/Payment");

const checkSlotAvailability = require("../utils/checkSlotAvailability");
const { createNotification } = require("../services/notificationService");
const {
    initiateSessionRefund,
} = require("../services/refundService");

const {
    assertMonthlySessionLimit,
} = require("../services/entitlementService");

// Convert a therapist's local date and time into a UTC Date.
const localDateTimeToUTC = (date, time, timezone) => {
    const [year, month, day] = date.split("-").map(Number);
    const [hour, minute] = time.split(":").map(Number);

    const targetTime = Date.UTC(
        year,
        month - 1,
        day,
        hour,
        minute
    );

    let utcTime = targetTime;

    for (let i = 0; i < 3; i++) {
        const parts = new Intl.DateTimeFormat("en-GB", {
            timeZone: timezone,
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
            hour: "2-digit",
            minute: "2-digit",
            hourCycle: "h23",
        }).formatToParts(new Date(utcTime));

        const values = Object.fromEntries(
            parts.map((part) => [part.type, part.value])
        );

        const representedTime = Date.UTC(
            Number(values.year),
            Number(values.month) - 1,
            Number(values.day),
            Number(values.hour),
            Number(values.minute)
        );

        utcTime += targetTime - representedTime;
    }

    return new Date(utcTime);
};

// Get publicly available appointment slots.
const getPublicAvailableSlots = async (req, res) => {
    try {
        const { slug } = req.params;
        const { date, serviceId } = req.query;

        if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
            return res.status(400).json({
                success: false,
                message: "A valid date in YYYY-MM-DD format is required",
            });
        }

        if (
            !serviceId ||
            !mongoose.Types.ObjectId.isValid(serviceId)
        ) {
            return res.status(400).json({
                success: false,
                message: "A valid service ID is required",
            });
        }

        const parsedDate = new Date(`${date}T00:00:00.000Z`);

        if (
            Number.isNaN(parsedDate.getTime()) ||
            parsedDate.toISOString().slice(0, 10) !== date
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid date",
            });
        }

        const therapist = await Therapist.findOne({
            slug,
            isActive: true,
        }).select("_id timezone");

        if (!therapist) {
            return res.status(404).json({
                success: false,
                message: "Therapist not found",
            });
        }

        const service = await Service.findOne({
            _id: serviceId,
            therapistId: therapist._id,
            isActive: true,
        });

        if (!service) {
            return res.status(404).json({
                success: false,
                message: "Service not found or inactive",
            });
        }

        const timezone = therapist.timezone || "Asia/Kolkata";

        const availability = await Availability.findOne({
            therapistId: therapist._id,
        });

        if (!availability) {
            return res.status(404).json({
                success: false,
                message: "Therapist availability is not configured",
            });
        }

        const day = parsedDate.getUTCDay();

        const override = await ScheduleOverride.findOne({
            therapistId: therapist._id,
            date,
        });

        if (override?.isBlocked) {
            return res.status(200).json({
                success: true,
                date,
                timezone,
                data: [],
                message: "Therapist is unavailable on this date",
            });
        }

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
                return res.status(200).json({
                    success: true,
                    date,
                    timezone,
                    data: [],
                    message: "Therapist is unavailable on this day",
                });
            }
        }

        const sessionDuration = service.duration;
        const bufferTime = availability.bufferTime;

        if (
            !workingHours.startTime ||
            !workingHours.endTime ||
            !sessionDuration
        ) {
            return res.status(200).json({
                success: true,
                date,
                timezone,
                data: [],
                message: "No available slots",
            });
        }

        const [openHour, openMinute] = workingHours.startTime
            .split(":")
            .map(Number);

        const [closeHour, closeMinute] = workingHours.endTime
            .split(":")
            .map(Number);

        const openingMinutes = openHour * 60 + openMinute;
        const closingMinutes = closeHour * 60 + closeMinute;

        const dayStart = localDateTimeToUTC(
            date,
            "00:00",
            timezone
        );

        const nextDate = new Date(parsedDate);
        nextDate.setUTCDate(nextDate.getUTCDate() + 1);

        const nextDateString = nextDate.toISOString().slice(0, 10);

        const dayEnd = localDateTimeToUTC(
            nextDateString,
            "00:00",
            timezone
        );

        const existingSessions = await Session.find({
            therapistId: therapist._id,
            status: { $in: ["pending", "confirmed"] },
            startTime: { $lt: dayEnd },
            endTime: { $gt: dayStart },
        }).select("startTime endTime");

        const now = new Date();
        const availableSlots = [];

        for (
            let minutes = openingMinutes;
            minutes + sessionDuration <= closingMinutes;
            minutes += sessionDuration + bufferTime
        ) {
            const startHour = String(
                Math.floor(minutes / 60)
            ).padStart(2, "0");

            const startMinute = String(minutes % 60).padStart(2, "0");

            const endMinutes = minutes + sessionDuration;

            const endHour = String(
                Math.floor(endMinutes / 60)
            ).padStart(2, "0");

            const endMinute = String(endMinutes % 60).padStart(2, "0");

            const startTime = `${startHour}:${startMinute}`;
            const endTime = `${endHour}:${endMinute}`;

            const slotStart = localDateTimeToUTC(
                date,
                startTime,
                timezone
            );

            const slotEnd = localDateTimeToUTC(
                date,
                endTime,
                timezone
            );

            if (slotStart <= now) {
                continue;
            }

            const hasConflict = existingSessions.some((session) => {
                const existingStart = new Date(
                    session.startTime.getTime() - bufferTime * 60000
                );

                const existingEnd = new Date(
                    session.endTime.getTime() + bufferTime * 60000
                );

                return (
                    slotStart < existingEnd &&
                    slotEnd > existingStart
                );
            });

            if (!hasConflict) {
                availableSlots.push({
                    startTime,
                    endTime,
                    startDateTime: slotStart.toISOString(),
                    endDateTime: slotEnd.toISOString(),
                });
            }
        }

        return res.status(200).json({
            success: true,
            date,
            timezone,
            service: {
                id: service._id,
                name: service.name,
                duration: service.duration,
                price: service.price,
            },
            sessionDuration,
            bufferTime,
            count: availableSlots.length,
            data: availableSlots,
        });

    } catch (error) {
        console.error("Get public available slots error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch available slots",
        });
    }
};

// Create a new appointment.
const createSession = async (req, res) => {
    let transactionSession;

    try {
        const {
            clientId,
            serviceId,
            startTime,
            clientPackageId,
        } = req.body;

        if (!clientId || !serviceId || !startTime) {
            return res.status(400).json({
                success: false,
                message: "Client, service and start time are required",
            });
        }

        const start = new Date(startTime);

        if (
            Number.isNaN(start.getTime()) ||
            start <= new Date()
        ) {
            return res.status(400).json({
                success: false,
                message: "A valid future appointment time is required",
            });
        }

        const client = await Client.findOne({
            _id: clientId,
            therapistId: req.user.id,
            isArchived: false,
        });

        if (!client) {
            return res.status(404).json({
                success: false,
                message: "Client not found",
            });
        }

        const service = await Service.findOne({
            _id: serviceId,
            therapistId: req.user.id,
            isActive: true,
        });

        if (!service) {
            return res.status(404).json({
                success: false,
                message: "Service not found or inactive",
            });
        }

        let selectedPackage = null;

        if (clientPackageId) {
            if (!mongoose.Types.ObjectId.isValid(clientPackageId)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid client package ID",
                });
            }

            if (!client.clientAccountId) {
                return res.status(400).json({
                    success: false,
                    message: "This client does not have a registered account",
                });
            }

            selectedPackage = await ClientPackage.findOne({
                _id: clientPackageId,
                therapistId: req.user.id,
                clientAccountId: client.clientAccountId,
                status: "active",
                expiryDate: { $gt: new Date() },
                remainingSessions: { $gt: 0 },
            });

            if (!selectedPackage) {
                return res.status(400).json({
                    success: false,
                    message: "Selected package is inactive, expired, exhausted, or does not belong to this client",
                });
            }
        }

        const end = new Date(
            start.getTime() + service.duration * 60000
        );

        const slotCheck = await checkSlotAvailability(
            req.user.id,
            start,
            end
        );

        if (!slotCheck.available) {
            return res.status(409).json({
                success: false,
                message: slotCheck.message,
            });
        }

        transactionSession = await mongoose.startSession();

        let createdAppointment = null;

        await transactionSession.withTransaction(async () => {
            // Check the quota for the requested session month.
            await assertMonthlySessionLimit(
                req.user.id,
                start,
                null,
                transactionSession
            );

            let reservedPackage = null;

            if (selectedPackage) {
                reservedPackage = await ClientPackage.findOneAndUpdate(
                    {
                        _id: selectedPackage._id,
                        therapistId: req.user.id,
                        clientAccountId: client.clientAccountId,
                        status: "active",
                        expiryDate: { $gt: new Date() },
                        remainingSessions: { $gt: 0 },
                    },
                    {
                        $inc: {
                            bookedSessions: 1,
                            remainingSessions: -1,
                        },
                    },
                    {
                        new: true,
                        session: transactionSession,
                    }
                );

                if (!reservedPackage) {
                    const error = new Error(
                        "No unreserved sessions remain in this package, or the package is no longer active."
                    );
                    error.statusCode = 409;
                    throw error;
                }
            }

            const [appointment] = await Session.create(
                [
                    {
                        therapistId: req.user.id,
                        clientId: client._id,
                        clientPackageId: reservedPackage
                            ? reservedPackage._id
                            : null,
                        serviceId: service._id,
                        serviceName: service.name,
                        duration: service.duration,
                        price: service.price,
                        startTime: start,
                        endTime: end,
                        sessionType: service.sessionType,
                        status: reservedPackage
                            ? "confirmed"
                            : "pending",
                    },
                ],
                {
                    session: transactionSession,
                }
            );

            createdAppointment = appointment;
        });

        return res.status(201).json({
            success: true,
            message: "Appointment created successfully",
            data: createdAppointment,
        });

    } catch (error) {
        console.error("Create session error:", error.message);

        if (error.code === "PLAN_LIMIT_REACHED") {
            return res.status(403).json({
                success: false,
                code: error.code,
                message: error.message,
                resource: error.resource,
                limit: error.limit,
                used: error.used,
            });
        }

        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.statusCode
                ? error.message
                : "Unable to create appointment",
        });

    } finally {
        if (transactionSession) {
            await transactionSession.endSession();
        }
    }
};

// Get all appointments for the logged-in therapist.
const getSessions = async (req, res) => {
    try {
        const sessions = await Session.find({
            therapistId: req.user.id,
        })
            .populate("clientId", "name email phone")
            .populate("serviceId", "name duration price")
            .populate({
                path: "clientPackageId",
                select: "totalSessions bookedSessions usedSessions remainingSessions status packageId",
                populate: {
                    path: "packageId",
                    select: "name totalSessions",
                },
            })
            .sort({ startTime: 1 });

        return res.status(200).json({
            success: true,
            count: sessions.length,
            data: sessions,
        });

    } catch (error) {
        console.error("Get sessions error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch appointments",
        });
    }
};

// Update appointment status and maintain package session counters.
const updateSessionStatus = async (req, res) => {
    let transactionSession;

    try {
        const { status } = req.body;

        const allowedStatuses = [
            "confirmed",
            "completed",
            "cancelled",
            "no-show",
        ];

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid appointment status",
            });
        }

        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid appointment ID",
            });
        }

        transactionSession = await mongoose.startSession();

        let updatedSession = null;
        let shouldNotifySessionCompleted = false;
        let shouldNotifySessionCancelled = false;

        await transactionSession.withTransaction(async () => {
            const appointment = await Session.findOne({
                _id: req.params.id,
                therapistId: req.user.id,
            }).session(transactionSession);

            if (!appointment) {
                const error = new Error("Appointment not found");
                error.statusCode = 404;
                throw error;
            }

            const previousStatus = appointment.status;

            if (previousStatus === "completed") {
                if (status !== "completed") {
                    const error = new Error(
                        "Completed appointments cannot be changed to another status"
                    );
                    error.statusCode = 409;
                    throw error;
                }

                updatedSession = appointment;
                return;
            }

            if (previousStatus === status) {
                updatedSession = appointment;
                return;
            }

            const wasReserved = [
                "pending",
                "confirmed",
            ].includes(previousStatus);

            const willBeReserved = status === "confirmed";

            // Check the quota when restoring a cancelled or no-show session.
            if (!wasReserved && willBeReserved) {
                await assertMonthlySessionLimit(
                    req.user.id,
                    appointment.startTime,
                    appointment._id,
                    transactionSession
                );
            }

            if (
                status === "completed" &&
                !wasReserved
            ) {
                const error = new Error(
                    "This appointment must be confirmed before it can be completed"
                );
                error.statusCode = 409;
                throw error;
            }

            if (appointment.clientPackageId) {
                const client = await Client.findOne({
                    _id: appointment.clientId,
                    therapistId: req.user.id,
                }).session(transactionSession);

                if (!client || !client.clientAccountId) {
                    const error = new Error(
                        "Unable to verify the client account for this package"
                    );
                    error.statusCode = 400;
                    throw error;
                }

                if (!wasReserved && willBeReserved) {
                    const reservedPackage =
                        await ClientPackage.findOneAndUpdate(
                            {
                                _id: appointment.clientPackageId,
                                therapistId: req.user.id,
                                clientAccountId: client.clientAccountId,
                                status: "active",
                                expiryDate: { $gt: new Date() },
                                remainingSessions: { $gt: 0 },
                            },
                            {
                                $inc: {
                                    bookedSessions: 1,
                                    remainingSessions: -1,
                                },
                            },
                            {
                                new: true,
                                session: transactionSession,
                            }
                        );

                    if (!reservedPackage) {
                        const error = new Error(
                            "This package has no available sessions to reserve, or it is expired or inactive"
                        );
                        error.statusCode = 409;
                        throw error;
                    }
                } else if (
                    wasReserved &&
                    status === "completed"
                ) {
                    const existingUsage =
                        await PackageSessionUsage.findOne({
                            sessionId: appointment._id,
                        }).session(transactionSession);

                    if (existingUsage) {
                        const error = new Error(
                            "Package usage has already been recorded for this appointment"
                        );
                        error.statusCode = 409;
                        throw error;
                    }

                    const clientPackage =
                        await ClientPackage.findOneAndUpdate(
                            {
                                _id: appointment.clientPackageId,
                                therapistId: req.user.id,
                                clientAccountId: client.clientAccountId,
                                bookedSessions: { $gt: 0 },
                            },
                            {
                                $inc: {
                                    bookedSessions: -1,
                                    usedSessions: 1,
                                },
                            },
                            {
                                new: true,
                                session: transactionSession,
                            }
                        );

                    if (!clientPackage) {
                        const error = new Error(
                            "Unable to update package usage. Please check the package's booked session count."
                        );
                        error.statusCode = 409;
                        throw error;
                    }

                    await PackageSessionUsage.create(
                        [
                            {
                                clientPackageId: clientPackage._id,
                                sessionId: appointment._id,
                                therapistId: req.user.id,
                                clientAccountId: client.clientAccountId,
                                usedAt: new Date(),
                            },
                        ],
                        {
                            session: transactionSession,
                        }
                    );

                    const nextStatus =
                        clientPackage.remainingSessions === 0 &&
                        clientPackage.bookedSessions === 0
                            ? "exhausted"
                            : clientPackage.expiryDate <= new Date()
                                ? "expired"
                                : "active";

                    await ClientPackage.updateOne(
                        {
                            _id: clientPackage._id,
                            therapistId: req.user.id,
                        },
                        {
                            $set: {
                                status: nextStatus,
                            },
                        },
                        {
                            session: transactionSession,
                        }
                    );
                } else if (
                    wasReserved &&
                    ["cancelled", "no-show"].includes(status)
                ) {
                    const clientPackage =
                        await ClientPackage.findOneAndUpdate(
                            {
                                _id: appointment.clientPackageId,
                                therapistId: req.user.id,
                                clientAccountId: client.clientAccountId,
                                bookedSessions: { $gt: 0 },
                            },
                            {
                                $inc: {
                                    bookedSessions: -1,
                                    remainingSessions: 1,
                                },
                            },
                            {
                                new: true,
                                session: transactionSession,
                            }
                        );

                    if (!clientPackage) {
                        const error = new Error(
                            "Unable to release the package reservation. Please check the package's booked session count."
                        );
                        error.statusCode = 409;
                        throw error;
                    }

                    const nextStatus =
                        clientPackage.expiryDate <= new Date()
                            ? "expired"
                            : "active";

                    await ClientPackage.updateOne(
                        {
                            _id: clientPackage._id,
                            therapistId: req.user.id,
                        },
                        {
                            $set: {
                                status: nextStatus,
                            },
                        },
                        {
                            session: transactionSession,
                        }
                    );
                }
            }

            appointment.status = status;

            await appointment.save({
                session: transactionSession,
            });

            if (
                status === "completed" &&
                previousStatus !== "completed"
            ) {
                shouldNotifySessionCompleted = true;
            }

            if (
                status === "cancelled" &&
                previousStatus !== "cancelled"
            ) {
                shouldNotifySessionCancelled = true;
            }

            updatedSession = appointment;
        });

        await transactionSession.endSession();
        transactionSession = null;

        const populatedSession = await Session.findById(
            updatedSession._id
        )
            .populate(
                "clientId",
                "name email phone clientAccountId"
            )
            .populate("serviceId", "name duration price")
            .populate({
                path: "clientPackageId",
                select: "totalSessions bookedSessions usedSessions remainingSessions status packageId",
                populate: {
                    path: "packageId",
                    select: "name totalSessions",
                },
            });

        let refundResult = null;

        // Request a full refund for therapist-cancelled individual sessions.
        if (
            status === "cancelled" &&
            !populatedSession.clientPackageId
        ) {
            try {
                const paidPayment = await Payment.findOne({
                    sessionId: populatedSession._id,
                    gateway: "razorpay",
                    status: "paid",
                    razorpayPaymentId: { $ne: null },
                });

                if (!paidPayment) {
                    console.log(
                        "No eligible Razorpay payment found for session:",
                        populatedSession._id
                    );

                    refundResult = {
                        status: "not_found",
                        amount: 0,
                        message:
                            "No eligible paid Razorpay payment was found for this appointment.",
                    };
                } else {
                    console.log(
                        "Eligible payment found for therapist cancellation:",
                        paidPayment._id
                    );

                    const refundResponse =
                        await initiateSessionRefund(paidPayment._id);

                    const refundedPayment = refundResponse.payment;

                    refundResult = {
                        status:
                            refundedPayment?.refundStatus || "pending",
                        amount:
                            refundedPayment?.refundAmount ||
                            paidPayment.amount,
                        refundId:
                            refundedPayment?.refundId || null,
                    };

                    console.log(
                        "Therapist cancellation refund result:",
                        refundResult
                    );
                }
            } catch (refundError) {
                console.error(
                    "Appointment refund error:",
                    refundError
                );

                const latestPayment = await Payment.findOne({
                    sessionId: populatedSession._id,
                    gateway: "razorpay",
                });

                refundResult = {
                    status:
                        latestPayment?.refundStatus || "pending",
                    amount:
                        latestPayment?.refundAmount ||
                        latestPayment?.amount ||
                        0,
                    refundId: latestPayment?.refundId || null,
                    message:
                        "The appointment was cancelled, but the refund request needs reconciliation.",
                };
            }
        }

        // Notify both parties when an appointment is cancelled.
        if (shouldNotifySessionCancelled) {
            try {
                const clientName =
                    populatedSession.clientId?.name || "Your client";

                const serviceName =
                    populatedSession.serviceId?.name ||
                    populatedSession.serviceName ||
                    "session";

                const notifications = [
                    createNotification({
                        therapistId: req.user.id,
                        recipientId: req.user.id,
                        recipientRole: "therapist",
                        clientId: populatedSession.clientId?._id,
                        type: "appointment",
                        title: "Appointment Cancelled",
                        message: `You cancelled ${clientName}'s ${serviceName} appointment.`,
                        actionUrl: "/therapist-dashboard",
                        relatedId: populatedSession._id,
                        idempotencyKey:
                            `appointment-cancelled:${populatedSession._id}:therapist`,
                    }),
                ];

                if (populatedSession.clientId?.clientAccountId) {
                    notifications.push(
                        createNotification({
                            therapistId: req.user.id,
                            recipientId:
                                populatedSession.clientId.clientAccountId,
                            recipientRole: "client",
                            clientId: populatedSession.clientId._id,
                            type: "appointment",
                            title: "Appointment Cancelled",
                            message: `Your ${serviceName} appointment was cancelled by your therapist.`,
                            actionUrl: "/client-dashboard",
                            relatedId: populatedSession._id,
                            idempotencyKey:
                                `appointment-cancelled:${populatedSession._id}:client`,
                        })
                    );
                }

                await Promise.all(notifications);
            } catch (notificationError) {
                console.error(
                    "Appointment cancellation notification error:",
                    notificationError
                );
            }
        }

        // Send notifications after successful session completion.
        if (shouldNotifySessionCompleted) {
            try {
                const clientName =
                    populatedSession.clientId?.name || "Your client";

                const serviceName =
                    populatedSession.serviceId?.name ||
                    populatedSession.serviceName ||
                    "session";

                const notifications = [
                    createNotification({
                        therapistId: req.user.id,
                        recipientId: req.user.id,
                        recipientRole: "therapist",
                        clientId: populatedSession.clientId?._id,
                        type: "appointment",
                        title: "Session Completed",
                        message: `${clientName}'s ${serviceName} session has been marked as completed.`,
                        actionUrl: "/therapist-dashboard",
                        relatedId: populatedSession._id,
                    }),
                ];

                if (populatedSession.clientId?.clientAccountId) {
                    notifications.push(
                        createNotification({
                            therapistId: req.user.id,
                            recipientId:
                                populatedSession.clientId.clientAccountId,
                            recipientRole: "client",
                            clientId: populatedSession.clientId._id,
                            type: "appointment",
                            title: "Session Completed",
                            message: `Your ${serviceName} session has been marked as completed.`,
                            actionUrl: "/client-dashboard",
                            relatedId: populatedSession._id,
                        })
                    );
                }

                await Promise.all(notifications);
            } catch (notificationError) {
                console.error(
                    "Session completion notification error:",
                    notificationError
                );
            }
        }

        return res.status(200).json({
            success: true,
            message: "Appointment status updated successfully",
            data: populatedSession,
            ...(refundResult && { refund: refundResult }),
        });

    } catch (error) {
        console.error("Update session status error:", error.message);

        if (error.code === "PLAN_LIMIT_REACHED") {
            return res.status(403).json({
                success: false,
                code: error.code,
                message: error.message,
                resource: error.resource,
                limit: error.limit,
                used: error.used,
            });
        }

        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.statusCode
                ? error.message
                : "Unable to update appointment status",
        });

    } finally {
        if (transactionSession) {
            await transactionSession.endSession();
        }
    }
};

module.exports = {
    createSession,
    getSessions,
    updateSessionStatus,
    getPublicAvailableSlots,
};
