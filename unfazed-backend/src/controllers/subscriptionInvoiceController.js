const PDFDocument = require("pdfkit");
const mongoose = require("mongoose");

const TherapistSubscriptionPayment = require(
    "../models/TherapistSubscriptionPayment"
);

// Download invoice for a successfully activated therapist subscription.
const downloadSubscriptionInvoice = async (req, res) => {
    try {
        const { paymentId } = req.params;

        if (
            !paymentId ||
            !mongoose.Types.ObjectId.isValid(paymentId)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid subscription payment ID",
            });
        }

        // Only the therapist who owns this payment can download its invoice.
        const payment = await TherapistSubscriptionPayment.findOne({
            _id: paymentId,
            therapistId: req.user.id,
            status: "paid",
            activationStatus: "completed",
        }).populate("therapistId", "name email");

        if (!payment) {
            return res.status(404).json({
                success: false,
                message: "Paid subscription invoice not found",
            });
        }

        if (!payment.therapistId) {
            return res.status(400).json({
                success: false,
                message: "Therapist information is unavailable",
            });
        }

        if (
            !["pro", "premium"].includes(payment.plan) ||
            !Number.isSafeInteger(payment.amount) ||
            payment.amount <= 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Subscription invoice information is invalid",
            });
        }

        const paidDate = payment.paidAt || payment.createdAt;

        if (!paidDate) {
            return res.status(400).json({
                success: false,
                message: "Subscription payment date is unavailable",
            });
        }

        // Stable invoice number for this subscription payment.
        const datePart = new Date(paidDate)
            .toISOString()
            .slice(0, 10)
            .replace(/-/g, "");

        const invoiceNumber =
            `UNF-SUB-${datePart}-${payment._id
                .toString()
                .slice(-8)
                .toUpperCase()}`;

        const formatCurrency = (amount) =>
            `INR ${(amount / 100).toFixed(2)}`;

        const formatDate = (date) =>
            date
                ? new Date(date).toLocaleDateString("en-IN", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                    timeZone: "Asia/Kolkata",
                })
                : "N/A";

        const formatDateTime = (date) =>
            date
                ? new Date(date).toLocaleString("en-IN", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                    timeZone: "Asia/Kolkata",
                })
                : "N/A";

        const planName =
            payment.plan.charAt(0).toUpperCase() +
            payment.plan.slice(1);

        const therapist = payment.therapistId;

        // Create PDF.
        const doc = new PDFDocument({
            size: "A4",
            margin: 50,
            bufferPages: true,
        });

        const filename = `${invoiceNumber}.pdf`;

        res.setHeader("Content-Type", "application/pdf");
        res.setHeader(
            "Content-Disposition",
            `attachment; filename="${filename}"`
        );

        res.setHeader(
            "Cache-Control",
            "private, no-store, max-age=0"
        );

        doc.pipe(res);

        // Header.
        doc
            .fontSize(26)
            .fillColor("#059669")
            .text("UNFAZED", 50, 50);

        doc
            .fontSize(10)
            .fillColor("#64748b")
            .text("SUBSCRIPTION PAYMENT RECEIPT", 50, 85);

        doc
            .fontSize(10)
            .fillColor("#334155")
            .text(`Invoice No: ${invoiceNumber}`, 330, 55, {
                width: 215,
                align: "right",
            })
            .text(
                `Issued: ${formatDate(paidDate)}`,
                330,
                73,
                {
                    width: 215,
                    align: "right",
                }
            )
            .text(
                `Payment Date: ${formatDate(paidDate)}`,
                330,
                91,
                {
                    width: 215,
                    align: "right",
                }
            );

        // Divider.
        doc
            .moveTo(50, 125)
            .lineTo(545, 125)
            .strokeColor("#cbd5e1")
            .stroke();

        // Billed to.
        doc
            .fontSize(12)
            .fillColor("#0f172a")
            .text("BILLED TO", 50, 150);

        doc
            .fontSize(10)
            .fillColor("#334155")
            .text(therapist.name || "Therapist", 50, 175)
            .text(therapist.email || "N/A", 50, 192);

        // Provider.
        doc
            .fontSize(12)
            .fillColor("#0f172a")
            .text("SERVICE PROVIDER", 320, 150);

        doc
            .fontSize(10)
            .fillColor("#334155")
            .text("UNFAZED", 320, 175)
            .text("Therapist Management Platform", 320, 192);

        // Subscription details table.
        const tableTop = 250;

        doc
            .fontSize(11)
            .fillColor("#ffffff")
            .rect(50, tableTop, 495, 30)
            .fill("#0f172a");

        doc
            .fillColor("#ffffff")
            .text("DESCRIPTION", 60, tableTop + 10)
            .text("QTY", 370, tableTop + 10)
            .text("AMOUNT", 440, tableTop + 10);

        doc
            .fontSize(11)
            .fillColor("#334155")
            .text(`${planName} Subscription`, 60, tableTop + 48, {
                width: 280,
            })
            .text(
                "30-day subscription plan",
                60,
                tableTop + 67,
                {
                    width: 280,
                }
            )
            .text("1", 370, tableTop + 52)
            .text(
                formatCurrency(payment.amount),
                440,
                tableTop + 52
            );

        // Total.
        doc
            .moveTo(50, tableTop + 110)
            .lineTo(545, tableTop + 110)
            .strokeColor("#cbd5e1")
            .stroke();

        doc
            .fontSize(11)
            .fillColor("#334155")
            .text("Total Amount Paid", 335, tableTop + 132);

        doc
            .fontSize(16)
            .fillColor("#059669")
            .text(
                formatCurrency(payment.amount),
                420,
                tableTop + 129,
                {
                    width: 125,
                    align: "right",
                }
            );

        // Subscription period.
        const detailsTop = tableTop + 185;

        doc
            .fontSize(11)
            .fillColor("#0f172a")
            .text("SUBSCRIPTION DETAILS", 50, detailsTop);

        doc
            .fontSize(10)
            .fillColor("#334155")
            .text(`Plan: ${planName}`, 50, detailsTop + 25)
            .text(
                `Start Date: ${formatDate(payment.subscriptionStartDate)}`,
                50,
                detailsTop + 44
            )
            .text(
                `Expiry Date: ${formatDate(payment.subscriptionEndDate)}`,
                50,
                detailsTop + 63
            );

        // Payment details.
        const paymentTop = detailsTop + 110;

        doc
            .fontSize(11)
            .fillColor("#0f172a")
            .text("PAYMENT DETAILS", 50, paymentTop);

        doc
            .fontSize(10)
            .fillColor("#334155")
            .text(
                `Status: ${payment.status.toUpperCase()}`,
                50,
                paymentTop + 25
            )
            .text(
                `Payment Method: ${(payment.gateway || "Razorpay").toUpperCase()}`,
                50,
                paymentTop + 44
            )
            .text(
                `Transaction ID: ${payment.razorpayPaymentId || "N/A"}`,
                50,
                paymentTop + 63,
                {
                    width: 480,
                }
            )
            .text(
                `Paid At: ${formatDateTime(payment.paidAt)}`,
                50,
                paymentTop + 82
            );

        // Footer.
        doc
            .fontSize(10)
            .fillColor("#059669")
            .text(
                "Thank you for choosing Unfazed!",
                50,
                720,
                {
                    align: "center",
                    width: 495,
                }
            );

        doc
            .fontSize(8)
            .fillColor("#64748b")
            .text(
                "This is a computer-generated subscription payment receipt.",
                50,
                740,
                {
                    align: "center",
                    width: 495,
                }
            );

        doc.end();
    } catch (error) {
        console.error(
            "Download subscription invoice error:",
            error
        );

        if (!res.headersSent) {
            return res.status(500).json({
                success: false,
                message: "Unable to generate subscription invoice",
            });
        }

        res.destroy(error);
    }
};

module.exports = {
    downloadSubscriptionInvoice,
};