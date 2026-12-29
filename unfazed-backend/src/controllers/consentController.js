
const mongoose = require("mongoose");
const Client = require("../models/Client");
const ClientConsent = require("../models/ClientConsent");

// Record client consent or withdrawal
const updateClientConsent = async (req, res) => {
    const { action, consentVersion } = req.body;
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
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
        let consentRecord;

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

            const now = new Date();

            if (action === "grant") {
                client.consent.hasConsented = true;
                client.consent.consentedAt = now;
                client.consent.consentVersion = consentVersion.trim();
                client.consent.withdrawnAt = null;
            } else {
                if (!client.consent.hasConsented) {
                    const error = new Error("Client has not granted consent");
                    error.statusCode = 400;
                    throw error;
                }

                client.consent.hasConsented = false;
                client.consent.withdrawnAt = now;
            }

            await client.save({ session });

            consentRecord = await ClientConsent.create(
                [
                    {
                        therapistId: req.user.id,
                        clientId: client._id,
                        action: action === "grant" ? "granted" : "withdrawn",
                        consentVersion:
                            action === "grant"
                                ? consentVersion.trim()
                                : client.consent.consentVersion || "unknown",
                        recordedAt: now,
                    },
                ],
                { session }
            );

            updatedClient = client;
        });

        return res.status(200).json({
            success: true,
            message:
                action === "grant"
                    ? "Client consent recorded successfully"
                    : "Client consent withdrawal recorded successfully",
            data: {
                clientId: updatedClient._id,
                consent: updatedClient.consent,
                record: consentRecord[0],
            },
        });
    } catch (error) {
        console.error("Consent update error:", error);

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

module.exports = {
    updateClientConsent,
};