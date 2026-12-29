
const mongoose = require("mongoose");

const Payment = require("../models/Payment");
const ClientPackage = require("../models/ClientPackage");
const SessionPackage = require("../models/SessionPackage");
const ClientAccount = require("../models/ClientAccount");

const {
    activateClientForPackage,
    releaseClientSlot,
} = require("./clientSlotReservationService");

const {
    initiatePackageActivationRefund,
} = require("./refundService");

const createActivationError = (message, code) => {
    const error = new Error(message);
    error.code = code;
    return error;
};

const isPermanentActivationError = (error) => {
    return [
        "PACKAGE_NOT_FOUND",
        "PACKAGE_INVALID_STATUS",
        "CLIENT_ARCHIVED",
        "CLIENT_ACCOUNT_NOT_FOUND",
        "INVALID_PACKAGE_VALIDITY",
    ].includes(error.code);
};

const releaseReservationIfUnused = async (
    therapistId,
    clientAccountId
) => {
    const pendingPackages = await ClientPackage.find({
        therapistId,
        clientAccountId,
        status: "pending",
    }).select("_id");

    const packageIds = pendingPackages.map(
        (item) => item._id
    );

    if (packageIds.length > 0) {
        const pendingPayment = await Payment.exists({
            clientPackageId: { $in: packageIds },
            status: { $in: ["created", "paid"] },
            gateway: "razorpay",
            activationStatus: { $ne: "failed" },
        });

        if (pendingPayment) return;
    }

    await releaseClientSlot(
        therapistId,
        clientAccountId
    );
};

const calculateExpiryDate = (purchaseDate, validityDays) => {
    return new Date(
        purchaseDate.getTime() +
        validityDays * 24 * 60 * 60 * 1000
    );
};

const activatePaidPackage = async (paymentId) => {
    const payment = await Payment.findById(paymentId);

    if (!payment) {
        throw new Error("Payment record not found");
    }

    if (
        !payment.clientPackageId ||
        payment.sessionId ||
        payment.status !== "paid" ||
        payment.gateway !== "razorpay" ||
        !payment.razorpayPaymentId
    ) {
        throw new Error(
            "Payment is not eligible for package activation"
        );
    }

    if (payment.activationStatus === "completed") {
        return {
            success: true,
            activationStatus: "completed",
            payment,
        };
    }

    if (payment.activationStatus === "failed") {
        return {
            success: false,
            activationStatus: "failed",
            message: payment.activationFailureReason,
            payment,
        };
    }

    await Payment.updateOne(
        {
            _id: paymentId,
            status: "paid",
            activationStatus: {
                $nin: ["completed", "failed"],
            },
        },
        {
            $inc: {
                activationAttempts: 1,
            },
            $set: {
                activationStatus: "pending",
            },
        }
    );

    const dbSession = await mongoose.startSession();

    try {
        await dbSession.withTransaction(async () => {
            const currentPayment = await Payment.findById(
                paymentId
            ).session(dbSession);

            if (
                !currentPayment ||
                currentPayment.status !== "paid"
            ) {
                throw new Error(
                    "Captured payment is unavailable"
                );
            }

            if (
                currentPayment.activationStatus === "completed"
            ) {
                return;
            }

            if (
                currentPayment.activationStatus === "failed"
            ) {
                throw createActivationError(
                    currentPayment.activationFailureReason ||
                        "Package activation has permanently failed",
                    "PACKAGE_INVALID_STATUS"
                );
            }

            const clientPackage = await ClientPackage.findOne({
                _id: currentPayment.clientPackageId,
                clientAccountId: currentPayment.clientAccountId,
                therapistId: currentPayment.therapistId,
            }).session(dbSession);

            if (!clientPackage) {
                throw createActivationError(
                    "Associated client package not found",
                    "PACKAGE_NOT_FOUND"
                );
            }

            const clientAccount = await ClientAccount.findById(
                currentPayment.clientAccountId
            ).session(dbSession);

            if (!clientAccount) {
                throw createActivationError(
                    "Client account not found",
                    "CLIENT_ACCOUNT_NOT_FOUND"
                );
            }

            let validityDays = clientPackage.validityDays;

            // Support older pending package records.
            if (
                !Number.isSafeInteger(validityDays) ||
                validityDays <= 0
            ) {
                const originalPackage = await SessionPackage.findById(
                    clientPackage.packageId
                ).session(dbSession);

                validityDays = originalPackage?.validityDays;
            }

            if (
                !Number.isSafeInteger(validityDays) ||
                validityDays <= 0
            ) {
                throw createActivationError(
                    "Package validity configuration is invalid",
                    "INVALID_PACKAGE_VALIDITY"
                );
            }

            if (clientPackage.status === "pending") {
                const purchaseDate =
                    currentPayment.paidAt || new Date();

                const expiryDate = calculateExpiryDate(
                    purchaseDate,
                    validityDays
                );

                clientPackage.validityDays = validityDays;
                clientPackage.purchaseDate = purchaseDate;
                clientPackage.expiryDate = expiryDate;
                clientPackage.status = "active";
                clientPackage.usedSessions = 0;
                clientPackage.remainingSessions =
                    clientPackage.totalSessions;

                await clientPackage.save({
                    session: dbSession,
                });
            } else if (clientPackage.status === "active") {
                // Repair older active records if their dates are missing.
                if (
                    !clientPackage.purchaseDate ||
                    !clientPackage.expiryDate
                ) {
                    const purchaseDate =
                        currentPayment.paidAt || new Date();

                    const expiryDate = calculateExpiryDate(
                        purchaseDate,
                        validityDays
                    );

                    clientPackage.validityDays = validityDays;
                    clientPackage.purchaseDate = purchaseDate;
                    clientPackage.expiryDate = expiryDate;

                    await clientPackage.save({
                        session: dbSession,
                    });
                }
            } else {
                throw createActivationError(
                    `Package cannot be activated from status: ${clientPackage.status}`,
                    "PACKAGE_INVALID_STATUS"
                );
            }

            await activateClientForPackage({
                therapistId: currentPayment.therapistId,
                clientAccountId: currentPayment.clientAccountId,
                session: dbSession,
            });
        });

        const updatedPayment = await Payment.findOneAndUpdate(
            {
                _id: paymentId,
                status: "paid",
                activationStatus: { $ne: "failed" },
            },
            {
                $set: {
                    activationStatus: "completed",
                    activationFailureReason: null,
                    activationCompletedAt: new Date(),
                    activationFailedAt: null,
                },
            },
            {
                new: true,
            }
        );

        if (!updatedPayment) {
            throw new Error(
                "Package activated but payment activation status could not be updated"
            );
        }

        return {
            success: true,
            activationStatus: "completed",
            payment: updatedPayment,
        };
    } catch (error) {
        if (!isPermanentActivationError(error)) {
            console.error(
                "Temporary package activation error:",
                error
            );

            return {
                success: false,
                activationStatus: "pending",
                message:
                    "Payment received. Package activation is awaiting recovery.",
            };
        }

        const reason =
            error.message || "Package activation failed";

        await Payment.updateOne(
            {
                _id: paymentId,
                status: "paid",
                activationStatus: { $ne: "completed" },
            },
            {
                $set: {
                    activationStatus: "failed",
                    activationFailureReason: reason,
                    activationFailedAt: new Date(),
                },
            }
        );

        try {
            await releaseReservationIfUnused(
                payment.therapistId,
                payment.clientAccountId
            );
        } catch (releaseError) {
            console.error(
                "Package reservation release error:",
                releaseError
            );
        }

        try {
            const refundResult =
                await initiatePackageActivationRefund(
                    paymentId,
                    reason
                );

            return {
                success: false,
                activationStatus: "failed",
                refundStatus:
                    refundResult.payment?.refundStatus || "pending",
                message:
                    "Package activation failed. A refund has been requested.",
            };
        } catch (refundError) {
            console.error(
                "Package activation refund error:",
                refundError
            );

            return {
                success: false,
                activationStatus: "failed",
                refundStatus: "pending",
                message:
                    "Package activation failed. Refund processing requires recovery.",
            };
        }
    } finally {
        await dbSession.endSession();
    }
};

module.exports = {
    activatePaidPackage,
};
