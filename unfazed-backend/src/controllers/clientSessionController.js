
const mongoose = require("mongoose");

const Client = require("../models/Client");
const Session = require("../models/Session");
const SessionNote = require("../models/SessionNote");
const Payment = require("../models/Payment");
const ClientPackage = require("../models/ClientPackage");

const {
    initiateSessionRefund,
} = require("../services/refundService");

const CANCELLATION_WINDOW_MS = 24 * 60 * 60 * 1000;

// Find active CRM records belonging to the logged-in client.
const getClientIds = async (clientAccountId) => {
    const clientRecords = await Client.find({
        clientAccountId,
        isArchived: false,
    }).select("_id");

    return clientRecords.map((client) => client._id);
};

// Calculate the cancellation policy using the actual paid payment amount.
const calculateCancellationDetails = ({
    session,
    payment,
    now = new Date(),
}) => {
    if (session.clientPackageId) {
        return {
            isPackageSession: true,
            refundAmount: 0,
            cancellationFee: 0,
            refundPercentage: 0,
            restoredSessions: 1,
            paymentAmount: 0,
        };
    }

    if (!payment) {
        return {
            isPackageSession: false,
            refundAmount: 0,
            cancellationFee: 0,
            refundPercentage: 0,
            restoredSessions: 0,
            paymentAmount: 0,
        };
    }

    const timeUntilSession =
        new Date(session.startTime).getTime() - now.getTime();

    const refundPercentage =
        timeUntilSession > CANCELLATION_WINDOW_MS ? 100 : 60;

    const refundAmount =
        refundPercentage === 100
            ? payment.amount
            : Math.floor(payment.amount * 0.6);

    return {
        isPackageSession: false,
        paymentAmount: payment.amount,
        refundAmount,
        cancellationFee: payment.amount - refundAmount,
        refundPercentage,
        restoredSessions: 0,
    };
};

// Get appointments belonging to the logged-in client.
const getMyAppointments = async (req, res) => {
    try {
        const clientIds = await getClientIds(req.user.id);

        const appointments = await Session.find({
            clientId: { $in: clientIds },
        })
            .select(
                "clientId therapistId serviceName duration price startTime endTime status sessionType clientPackageId createdAt"
            )
            .populate("clientId", "name email")
            .populate("therapistId", "name slug")
            .populate({
                path: "clientPackageId",
                select:
                    "packageId totalSessions bookedSessions usedSessions remainingSessions status",
                populate: {
                    path: "packageId",
                    select: "name totalSessions",
                },
            })
            .sort({ startTime: -1 });

        return res.status(200).json({
            success: true,
            count: appointments.length,
            data: appointments,
        });
    } catch (error) {
        console.error("Get client appointments error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve your appointments",
        });
    }
};

// Get shared clinical notes for one of the logged-in client's sessions.
const getMySharedSessionNotes = async (req, res) => {
    try {
        const { sessionId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(sessionId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid session ID",
            });
        }

        const clientIds = await getClientIds(req.user.id);

        const session = await Session.findOne({
            _id: sessionId,
            clientId: { $in: clientIds },
        }).select("_id clientId");

        if (!session) {
            return res.status(404).json({
                success: false,
                message: "Session not found",
            });
        }

        const notes = await SessionNote.find({
            sessionId: session._id,
            clientId: session.clientId,
            type: "shared",
        })
            .select("sessionId type content createdAt updatedAt")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: notes.length,
            data: notes,
        });
    } catch (error) {
        console.error("Get shared session notes error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve shared session notes",
        });
    }
};

// Preview cancellation details before the client confirms.
const getCancellationPreview = async (req, res) => {
    try {
        const { sessionId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(sessionId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid session ID",
            });
        }

        const clientIds = await getClientIds(req.user.id);

        const session = await Session.findOne({
            _id: sessionId,
            clientId: { $in: clientIds },
        });

        if (!session) {
            return res.status(404).json({
                success: false,
                message: "Appointment not found",
            });
        }

        if (!["pending", "confirmed"].includes(session.status)) {
            return res.status(400).json({
                success: false,
                message: "This appointment cannot be cancelled",
            });
        }

        const now = new Date();

        if (new Date(session.startTime) <= now) {
            return res.status(400).json({
                success: false,
                message: "Past or ongoing appointments cannot be cancelled",
            });
        }

        let payment = null;

        if (!session.clientPackageId) {
            payment = await Payment.findOne({
                sessionId: session._id,
                clientPackageId: null,
                status: "paid",
                gateway: "razorpay",
            }).sort({ createdAt: -1 });
        }

        const details = calculateCancellationDetails({
            session,
            payment,
            now,
        });

        return res.status(200).json({
            success: true,
            message: "Cancellation preview generated",
            data: {
                sessionId: session._id,
                startTime: session.startTime,
                ...details,
            },
        });
    } catch (error) {
        console.error("Cancellation preview error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to calculate cancellation details",
        });
    }
};

// Cancel an appointment after the client confirms.
const cancelMyAppointment = async (req, res) => {
    let mongoSession;

    try {
        const { sessionId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(sessionId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid session ID",
            });
        }

        const clientIds = await getClientIds(req.user.id);

        if (clientIds.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Appointment not found",
            });
        }

        mongoSession = await mongoose.startSession();

        let cancellationResult = null;

        await mongoSession.withTransaction(async () => {
            const now = new Date();

            const session = await Session.findOne({
                _id: sessionId,
                clientId: { $in: clientIds },
            }).session(mongoSession);

            if (!session) {
                throw new Error("APPOINTMENT_NOT_FOUND");
            }

            if (!["pending", "confirmed"].includes(session.status)) {
                throw new Error("APPOINTMENT_NOT_CANCELLABLE");
            }

            if (new Date(session.startTime) <= now) {
                throw new Error("APPOINTMENT_ALREADY_STARTED");
            }

            let payment = null;

            if (!session.clientPackageId) {
                payment = await Payment.findOne({
                    sessionId: session._id,
                    clientPackageId: null,
                    status: "paid",
                    gateway: "razorpay",
                })
                    .sort({ createdAt: -1 })
                    .session(mongoSession);
            }

            const details = calculateCancellationDetails({
                session,
                payment,
                now,
            });

            // Restore one session credit for package appointments.
            if (session.clientPackageId) {
                const clientPackage = await ClientPackage.findOne({
                    _id: session.clientPackageId,
                    clientAccountId: req.user.id,
                    therapistId: session.therapistId,
                    bookedSessions: { $gt: 0 },
                }).session(mongoSession);

                if (!clientPackage) {
                    throw new Error("PACKAGE_CREDIT_NOT_AVAILABLE");
                }

                const packageStatus =
                    new Date(clientPackage.expiryDate) <= now
                        ? "expired"
                        : "active";

                const updatedPackage =
                    await ClientPackage.findOneAndUpdate(
                        {
                            _id: clientPackage._id,
                            clientAccountId: req.user.id,
                            bookedSessions: { $gt: 0 },
                        },
                        {
                            $inc: {
                                bookedSessions: -1,
                                remainingSessions: 1,
                            },
                            $set: {
                                status: packageStatus,
                            },
                        },
                        {
                            new: true,
                            session: mongoSession,
                        }
                    );

                if (!updatedPackage) {
                    throw new Error("PACKAGE_CREDIT_RESTORATION_FAILED");
                }
            }

            // Conditional update prevents duplicate cancellation.
            const updatedSession = await Session.findOneAndUpdate(
                {
                    _id: session._id,
                    clientId: { $in: clientIds },
                    status: { $in: ["pending", "confirmed"] },
                    startTime: { $gt: now },
                },
                {
                    $set: {
                        status: "cancelled",
                    },
                },
                {
                    new: true,
                    session: mongoSession,
                }
            );

            if (!updatedSession) {
                throw new Error("APPOINTMENT_CANCELLATION_FAILED");
            }

            cancellationResult = {
                sessionId: updatedSession._id,
                therapistId: updatedSession.therapistId,
                paymentId: payment ? payment._id : null,
                ...details,
            };
        });

        await mongoSession.endSession();
        mongoSession = null;

        // Razorpay API call happens outside the MongoDB transaction.
        let refundStatus = "not_applicable";
        let refundMessage = null;

        if (
            cancellationResult.paymentId &&
            cancellationResult.refundAmount > 0
        ) {
            try {
                const refundResult = await initiateSessionRefund(
                    cancellationResult.paymentId,
                    cancellationResult.refundAmount
                );

                refundStatus =
                    refundResult.payment.refundStatus;

                refundMessage =
                    refundStatus === "processed"
                        ? "Your refund has been processed."
                        : "Your refund request has been submitted and is being processed.";
            } catch (refundError) {
                console.error(
                    "Client cancellation refund error:",
                    refundError
                );

                const latestPayment = await Payment.findById(
                    cancellationResult.paymentId
                );

                refundStatus = latestPayment
                    ? latestPayment.refundStatus
                    : "pending";

                refundMessage =
                    "Your appointment is cancelled, but the refund requires reconciliation. Please contact support if it does not update.";
            }
        }

        return res.status(200).json({
            success: true,
            message: "Appointment cancelled successfully",
            data: {
                sessionId: cancellationResult.sessionId,
                refundAmount: cancellationResult.refundAmount,
                cancellationFee: cancellationResult.cancellationFee,
                refundPercentage: cancellationResult.refundPercentage,
                restoredSessions: cancellationResult.restoredSessions,
                refundStatus,
                refundMessage,
            },
        });
    } catch (error) {
        if (mongoSession) {
            await mongoSession.endSession();
        }

        console.error("Client appointment cancellation error:", error);

        const errors = {
            APPOINTMENT_NOT_FOUND: {
                status: 404,
                message: "Appointment not found",
            },
            APPOINTMENT_NOT_CANCELLABLE: {
                status: 400,
                message: "This appointment cannot be cancelled",
            },
            APPOINTMENT_ALREADY_STARTED: {
                status: 400,
                message: "Past or ongoing appointments cannot be cancelled",
            },
            PACKAGE_CREDIT_NOT_AVAILABLE: {
                status: 400,
                message: "The package session credit could not be restored",
            },
            PACKAGE_CREDIT_RESTORATION_FAILED: {
                status: 500,
                message: "Unable to restore the package session credit",
            },
            APPOINTMENT_CANCELLATION_FAILED: {
                status: 409,
                message: "The appointment could not be cancelled. Please refresh and try again.",
            },
        };

        const knownError = errors[error.message];

        if (knownError) {
            return res.status(knownError.status).json({
                success: false,
                message: knownError.message,
            });
        }

        return res.status(500).json({
            success: false,
            message: "Unable to cancel appointment",
        });
    }
};

module.exports = {
    getMyAppointments,
    getMySharedSessionNotes,
    getCancellationPreview,
    cancelMyAppointment,
};
