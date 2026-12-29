
const mongoose = require("mongoose");

const Therapist = require("../models/Therapist");
const Client = require("../models/Client");
const ClientAccount = require("../models/ClientAccount");

const subscriptionTierConfig = require("../config/subscriptionTierConfig");

const createError = (message, statusCode = 400, code = null) => {
    const error = new Error(message);
    error.statusCode = statusCode;

    if (code) {
        error.code = code;
    }

    return error;
};

// Reserve one slot for a client who is not active yet.
const reserveClientSlot = async (therapistId, clientAccountId) => {
    if (
        !mongoose.Types.ObjectId.isValid(therapistId) ||
        !mongoose.Types.ObjectId.isValid(clientAccountId)
    ) {
        throw createError("Invalid therapist or client account ID");
    }

    const dbSession = await mongoose.startSession();

    let result;

    try {
        await dbSession.withTransaction(async () => {
            // Lock the therapist document to prevent simultaneous reservations.
            await Therapist.updateOne(
                { _id: therapistId },
                {
                    $inc: {
                        clientSlotReservationVersion: 1,
                    },
                },
                { session: dbSession }
            );

            const therapist = await Therapist.findById(
                therapistId
            ).session(dbSession);

            if (!therapist) {
                throw createError("Therapist not found", 404);
            }

            const existingClient = await Client.findOne({
                therapistId,
                clientAccountId,
            }).session(dbSession);

            if (existingClient?.isArchived) {
                throw createError(
                    "This client record is archived. Please contact the therapist.",
                    409,
                    "CLIENT_ARCHIVED"
                );
            }

            if (existingClient?.status === "active") {
                result = {
                    reserved: false,
                    existingActiveClient: true,
                };

                return;
            }

            const existingReservation =
                therapist.clientSlotReservations.find(
                    (reservation) =>
                        reservation.clientAccountId.toString() ===
                        clientAccountId.toString()
                );

            if (existingReservation) {
                result = {
                    reserved: true,
                    existingReservation: true,
                    existingActiveClient: false,
                };

                return;
            }

            const tier = subscriptionTierConfig[therapist.tier]
                ? therapist.tier
                : "free";

            const limit =
                subscriptionTierConfig[tier].limits.activeClients;

            const activeClients = await Client.countDocuments({
                therapistId,
                status: "active",
                isArchived: { $ne: true },
            }).session(dbSession);

            const reservedSlots =
                therapist.clientSlotReservations.length;

            if (
                limit !== null &&
                activeClients + reservedSlots >= limit
            ) {
                throw createError(
                    "The therapist has reached the active client limit. Please try again later.",
                    403,
                    "PLAN_LIMIT_REACHED"
                );
            }

            therapist.clientSlotReservations.push({
                clientAccountId,
                createdAt: new Date(),
            });

            await therapist.save({
                session: dbSession,
            });

            result = {
                reserved: true,
                existingReservation: false,
                existingActiveClient: false,
            };
        });
    } finally {
        await dbSession.endSession();
    }

    return result;
};

// Release a reservation when its pending purchase is no longer valid.
const releaseClientSlot = async (
    therapistId,
    clientAccountId,
    session = null
) => {
    return Therapist.updateOne(
        { _id: therapistId },
        {
            $pull: {
                clientSlotReservations: {
                    clientAccountId,
                },
            },
        },
        session ? { session } : {}
    );
};

// Create or activate the CRM client after successful payment.
// Call this inside the payment activation transaction.
const activateClientForPackage = async ({
    therapistId,
    clientAccountId,
    session,
}) => {
    if (!session) {
        throw new Error(
            "A database transaction session is required"
        );
    }

    const existingClient = await Client.findOne({
        therapistId,
        clientAccountId,
    }).session(session);

    if (existingClient?.isArchived) {
        throw createError(
            "This client record is archived. Please contact the therapist.",
            409,
            "CLIENT_ARCHIVED"
        );
    }

    if (existingClient) {
        if (existingClient.status !== "active") {
            existingClient.status = "active";

            await existingClient.save({
                session,
            });
        }

        await releaseClientSlot(
            therapistId,
            clientAccountId,
            session
        );

        return existingClient;
    }

    const account = await ClientAccount.findById(
        clientAccountId
    ).session(session);

    if (!account) {
        throw createError("Client account not found", 404);
    }

    const [client] = await Client.create(
        [
            {
                therapistId,
                clientAccountId,
                name: account.name,
                email: account.email,
                phone: account.phone || "",
                status: "active",
                isArchived: false,
            },
        ],
        { session }
    );

    await releaseClientSlot(
        therapistId,
        clientAccountId,
        session
    );

    return client;
};

module.exports = {
    reserveClientSlot,
    releaseClientSlot,
    activateClientForPackage,
};
