
const Client = require("../models/Client");
const ClientAccount = require("../models/ClientAccount");
const subscriptionTierConfig = require("../config/subscriptionTierConfig");

const getClientForPackagePurchase = async (
    therapistId,
    clientAccountId,
    dbSession = null
) => {
    let query = Client.findOne({
        therapistId,
        clientAccountId,
    });

    if (dbSession) {
        query = query.session(dbSession);
    }

    return query;
};

const checkPackageClientEligibility = async (
    therapistId,
    clientAccountId
) => {
    const client = await getClientForPackagePurchase(
        therapistId,
        clientAccountId
    );

    if (client?.isArchived) {
        const error = new Error(
            "Your previous client record is archived. Please contact the therapist."
        );
        error.statusCode = 409;
        error.code = "CLIENT_ARCHIVED";
        throw error;
    }

    if (client?.status === "active") {
        return client;
    }

    const therapist = await require("../models/Therapist").findById(
        therapistId
    ).select("tier");

    if (!therapist) {
        throw new Error("Therapist not found");
    }

    const tier = subscriptionTierConfig[therapist.tier]
        ? therapist.tier
        : "free";

    const limit = subscriptionTierConfig[tier].limits.activeClients;

    if (limit === null) {
        return client;
    }

    const activeCount = await Client.countDocuments({
        therapistId,
        status: "active",
        isArchived: { $ne: true },
    });

    if (activeCount >= limit) {
        const error = new Error(
            "This therapist has reached their active client limit."
        );
        error.statusCode = 403;
        error.code = "PLAN_LIMIT_REACHED";
        error.resource = "activeClients";
        error.limit = limit;
        error.used = activeCount;
        throw error;
    }

    return client;
};

const activatePackageClient = async (
    therapistId,
    clientAccountId,
    dbSession
) => {
    const account = await ClientAccount.findById(clientAccountId)
        .session(dbSession);

    if (!account) {
        throw new Error("Client account not found");
    }

    let client = await getClientForPackagePurchase(
        therapistId,
        clientAccountId,
        dbSession
    );

    if (client?.isArchived) {
        throw new Error(
            "Archived client records cannot be activated"
        );
    }

    if (client?.status === "active") {
        return client;
    }

    const therapist = await require("../models/Therapist").findById(
        therapistId
    ).select("tier").session(dbSession);

    if (!therapist) {
        throw new Error("Therapist not found");
    }

    const tier = subscriptionTierConfig[therapist.tier]
        ? therapist.tier
        : "free";

    const limit = subscriptionTierConfig[tier].limits.activeClients;

    if (limit !== null) {
        const activeCount = await Client.countDocuments({
            therapistId,
            status: "active",
            isArchived: { $ne: true },
        }).session(dbSession);

        if (activeCount >= limit) {
            throw new Error(
                "The therapist has reached their active client limit."
            );
        }
    }

    if (client) {
        client.status = "active";
        client.name = account.name;
        client.email = account.email;
        client.phone = account.phone || client.phone || "";

        await client.save({ session: dbSession });
        return client;
    }

    const [createdClient] = await Client.create(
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
        { session: dbSession }
    );

    return createdClient;
};

module.exports = {
    checkPackageClientEligibility,
    activatePackageClient,
};
