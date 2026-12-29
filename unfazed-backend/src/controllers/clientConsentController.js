
const mongoose = require("mongoose");

const Client = require("../models/Client");
const ClientConsent = require("../models/ClientConsent");

const updateClientConsent = async (req, res) => {
    const { action, consentVersion } = req.body;
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
        return res.status(400).json({
            success: false,
            message: "Invalid client ID",
        });
    }

    if (!["grant", "withdraw"].includes(action)) {
        return res.status(400).json({
            success: false,
            message: "Action must be grant or withdraw",
        });
    }

    if (
        action === "grant" &&
        (!consentVersion || typeof consentVersion !== "string" || !consentVersion.trim())
    ) {
        return res.status(400).json({
            success: false,
            message: "Consent version is required when granting consent",
        });
    }

    const session = await mongoose.startSession();

    try {
        let updatedClient;

        await session.withTransaction(async () => {
            const client = await Client.findOne({
                _id: id,
                therapistId: req.user.id,
                isArchived: false,
            }).session(session);

            if (!client) {
                const error = new Error("Client not found");
                error.statusCode = 404;
                throw error;
            }

            if (action === "withdraw" && !client.consent.hasConsented) {
                const error = new Error("This client has not granted consent");
                error.statusCode = 400;
                throw error;
            }

            const now = new Date();

            let eventVersion;

            if (action === "grant") {
                eventVersion = consentVersion.trim();

                client.consent.hasConsented = true;
                client.consent.consentedAt = now;
                client.consent.consentVersion = eventVersion;
                client.consent.withdrawnAt = null;
            } else {
                eventVersion = client.consent.consentVersion || "legacy";

                client.consent.hasConsented = false;
                client.consent.withdrawnAt = now;
            }

            await client.save({ session });

            const consentRecord = new ClientConsent({
                therapistId: req.user.id,
                clientId: client._id,
                action: action === "grant" ? "granted" : "withdrawn",
                consentVersion: eventVersion,
                recordedAt: now,
            });

            await consentRecord.save({ session });

            updatedClient = client;
        });

        return res.status(200).json({
            success: true,
            message:
                action === "grant"
                    ? "Consent recorded successfully"
                    : "Consent withdrawal recorded successfully",
            data: {
                clientId: updatedClient._id,
                consent: updatedClient.consent,
            },
        });
    } catch (error) {
        console.error("Update client consent error:", error);

        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.statusCode
                ? error.message
                : "Unable to update client consent",
        });
    } finally {
        await session.endSession();
    }
};


const getClientConsentHistory = async (req, res) => {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
        return res.status(400).json({
            success: false,
            message: "Invalid client ID",
        });
    }

    try {
        const client = await Client.findOne({
            _id: id,
            therapistId: req.user.id,
        }).select("_id");

        if (!client) {
            return res.status(404).json({
                success: false,
                message: "Client not found",
            });
        }

        const history = await ClientConsent.find({
            clientId: id,
            therapistId: req.user.id,
        }).sort({ recordedAt: -1 });

        return res.status(200).json({
            success: true,
            count: history.length,
            data: history,
        });
    } catch (error) {
        console.error("Get consent history error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve consent history",
        });
    }
};

module.exports = {
    updateClientConsent,
    getClientConsentHistory,
};
