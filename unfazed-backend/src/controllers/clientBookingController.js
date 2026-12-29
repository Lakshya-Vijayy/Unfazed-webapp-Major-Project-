
const mongoose = require("mongoose");

const ClientAccount = require("../models/ClientAccount");
const Client = require("../models/Client");
const Therapist = require("../models/Therapist");
const Service = require("../models/Service");
const Session = require("../models/Session");
const ClientPackage = require("../models/ClientPackage");

const checkSlotAvailability = require("../utils/checkSlotAvailability");
const { createNotification } = require("../services/notificationService");

const {
    assertWithinLimit,
    assertMonthlySessionLimit,
} = require("../services/entitlementService");

// Create an appointment from an authenticated client account.
const createClientBooking = async (req, res) => {
    try {
        const {
            slug,
            serviceId,
            startTime,
            clientPackageId,
        } = req.body;

        // 1. Validate required fields.
        if (!slug || !serviceId || !startTime) {
            return res.status(400).json({
                success: false,
                message: "Therapist, service and appointment time are required",
            });
        }

        if (!mongoose.Types.ObjectId.isValid(serviceId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid service ID",
            });
        }

        // Require an ISO timestamp with an explicit timezone.
        if (
            typeof startTime !== "string" ||
            !/(Z|[+-]\d{2}:\d{2})$/i.test(startTime)
        ) {
            return res.status(400).json({
                success: false,
                message: "Appointment time must include a valid timezone",
            });
        }

        const start = new Date(startTime);

        if (Number.isNaN(start.getTime())) {
            return res.status(400).json({
                success: false,
                message: "Invalid appointment start time",
            });
        }

        if (start <= new Date()) {
            return res.status(400).json({
                success: false,
                message: "Appointment time must be in the future",
            });
        }

        // 2. Verify the authenticated client account.
        const account = await ClientAccount.findById(req.user.id);

        if (!account || !account.isActive) {
            return res.status(403).json({
                success: false,
                message: "Client account is inactive or unavailable",
            });
        }

        if (!account.emailVerified) {
            return res.status(403).json({
                success: false,
                message: "Please verify your email before booking",
            });
        }

        // 3. Find the active therapist.
        const therapist = await Therapist.findOne({
            slug,
            isActive: true,
        });

        if (!therapist) {
            return res.status(404).json({
                success: false,
                message: "Therapist not found or inactive",
            });
        }

        // 4. Find the active service belonging to this therapist.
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

        // 5. Validate the purchased package when one is selected.
        let selectedPackage = null;

        if (clientPackageId) {
            if (!mongoose.Types.ObjectId.isValid(clientPackageId)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid client package ID",
                });
            }

            selectedPackage = await ClientPackage.findOne({
                _id: clientPackageId,
                therapistId: therapist._id,
                clientAccountId: account._id,
                status: "active",
                expiryDate: { $gt: new Date() },
                remainingSessions: { $gt: 0 },
            }).populate("packageId", "name");

            if (!selectedPackage) {
                return res.status(400).json({
                    success: false,
                    message: "This package is inactive, expired, exhausted, or does not belong to your account or this therapist.",
                });
            }
        }

        // 6. Find the existing CRM record linked to this account.
        const existingClient = await Client.findOne({
            therapistId: therapist._id,
            clientAccountId: account._id,
        });

        if (existingClient?.isArchived) {
            return res.status(409).json({
                success: false,
                message: "Your existing client record is archived. Please contact the therapist.",
            });
        }

        // 7. Check the active-client limit only when needed.
        if (!existingClient || existingClient.status !== "active") {
            await assertWithinLimit(
                therapist._id,
                "activeClients"
            );
        }

        // Check the limit for the appointment's month.
        await assertMonthlySessionLimit(
            therapist._id,
            start
        );

        // 8. Calculate the appointment end time on the server.
        const end = new Date(
            start.getTime() + service.duration * 60000
        );

        // 9. Recheck the selected appointment slot.
        const slotCheck = await checkSlotAvailability(
            therapist._id,
            start,
            end
        );

        if (!slotCheck.available) {
            return res.status(409).json({
                success: false,
                message: slotCheck.message,
            });
        }

        // 10. Create or activate the CRM record, reserve the package
        // session, and create the appointment in one transaction.
        const mongoSession = await mongoose.startSession();

        let createdSession = null;
        let client = null;

        try {
            await mongoSession.withTransaction(async () => {
                // Recheck the CRM record inside the transaction.
                client = await Client.findOne({
                    therapistId: therapist._id,
                    clientAccountId: account._id,
                }).session(mongoSession);

                if (client?.isArchived) {
                    const error = new Error(
                        "Your existing client record is archived. Please contact the therapist."
                    );

                    error.code = "CLIENT_ARCHIVED";
                    throw error;
                }

                // Create the CRM record if it does not exist.
                if (!client) {
                    const [newClient] = await Client.create(
                        [
                            {
                                therapistId: therapist._id,
                                clientAccountId: account._id,
                                name: account.name,
                                email: account.email,
                                phone: account.phone || "",
                                status: "active",
                            },
                        ],
                        {
                            session: mongoSession,
                        }
                    );

                    client = newClient;
                } else if (client.status !== "active") {
                    // Activate an existing lead or inactive client.
                    client.status = "active";

                    await client.save({
                        session: mongoSession,
                    });
                }

                // Reserve a package session when selected.
                let reservedPackage = null;

                if (selectedPackage) {
                    reservedPackage = await ClientPackage.findOneAndUpdate(
                        {
                            _id: selectedPackage._id,
                            therapistId: therapist._id,
                            clientAccountId: account._id,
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
                            session: mongoSession,
                        }
                    );

                    if (!reservedPackage) {
                        const error = new Error(
                            "No unreserved sessions remain in this package, or the package is no longer active."
                        );

                        error.code = "PACKAGE_UNAVAILABLE";
                        throw error;
                    }
                }

                // Create the appointment.
                const [appointment] = await Session.create(
                    [
                        {
                            therapistId: therapist._id,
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
                        session: mongoSession,
                    }
                );

                createdSession = appointment;
            });
        } finally {
            await mongoSession.endSession();
        }

        // 11. Only package bookings receive immediate notifications.
        // Regular appointments wait for successful Razorpay payment.
        if (selectedPackage) {
            try {
                const packageName =
                    selectedPackage?.packageId?.name || "your package";

                await Promise.all([
                    // Notify therapist.
                    createNotification({
                        therapistId: therapist._id,
                        recipientId: therapist._id,
                        recipientRole: "therapist",
                        clientId: client._id,
                        type: "appointment",
                        title: "Package Session Booked",
                        message: `${account.name} booked ${service.name} using the ${packageName} package.`,
                        actionUrl: "/therapist-dashboard",
                        relatedId: createdSession._id,
                        idempotencyKey: `package-booking:${createdSession._id}:therapist`,
                    }),

                    // Notify client.
                    createNotification({
                        therapistId: therapist._id,
                        recipientId: account._id,
                        recipientRole: "client",
                        clientId: client._id,
                        type: "appointment",
                        title: "Package Session Booking Confirmed",
                        message: `Your ${service.name} session has been booked successfully using ${packageName}.`,
                        actionUrl: "/client-dashboard",
                        relatedId: createdSession._id,
                        idempotencyKey: `package-booking:${createdSession._id}:client`,
                    }),
                ]);
            } catch (notificationError) {
                console.error(
                    "Package booking notification creation failed:",
                    notificationError
                );
            }
        }

        return res.status(201).json({
            success: true,
            message: selectedPackage
                ? "Appointment booked successfully using your package"
                : "Appointment booking created successfully. Payment is pending.",
            data: createdSession,
        });

    } catch (error) {
        console.error("Create client booking error:", error);

        if (error.code === "PACKAGE_UNAVAILABLE") {
            return res.status(409).json({
                success: false,
                message: error.message,
            });
        }

        if (error.code === "CLIENT_ARCHIVED") {
            return res.status(409).json({
                success: false,
                message: error.message,
            });
        }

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

        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "A linked client record already exists. Please try again.",
            });
        }

        return res.status(500).json({
            success: false,
            message: "Unable to create appointment booking",
        });
    }
};

module.exports = {
    createClientBooking,
};
