
const PDFDocument = require("pdfkit");

const Payment = require("../models/Payment");

// Download invoice for a successfully paid transaction.
const downloadInvoice = async (req, res) => {
    try {
        const { paymentId } = req.params;

        if (!paymentId || !/^[a-f\d]{24}$/i.test(paymentId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid payment ID",
            });
        }

        const payment = await Payment.findOne({
            _id: paymentId,
            clientAccountId: req.user.id,
            status: "paid",
        })
            .populate("clientAccountId", "name email phone")
            .populate("therapistId", "name email specializations")
            .populate("sessionId")
            .populate({
                path: "clientPackageId",
                populate: {
                    path: "packageId",
                    select: "name totalSessions pricePerSession validityDays",
                },
            });

        if (!payment) {
            return res.status(404).json({
                success: false,
                message: "Paid payment record not found",
            });
        }

        if (!payment.clientAccountId || !payment.therapistId) {
            return res.status(400).json({
                success: false,
                message: "Invoice information is incomplete",
            });
        }

        if (!payment.sessionId && !payment.clientPackageId) {
            return res.status(400).json({
                success: false,
                message: "Payment has no associated purchase",
            });
        }

        // Generate a stable invoice number.
        const paidDate = payment.paidAt || payment.createdAt;

        const datePart = new Date(paidDate)
            .toISOString()
            .slice(0, 10)
            .replace(/-/g, "");

        const generatedInvoiceNumber =
            `UNF-${datePart}-${payment._id.toString().slice(-8).toUpperCase()}`;

        if (!payment.invoiceNumber) {
            await Payment.updateOne(
                {
                    _id: payment._id,
                    invoiceNumber: null,
                },
                {
                    $set: {
                        invoiceNumber: generatedInvoiceNumber,
                        invoiceIssuedAt: new Date(),
                    },
                }
            );
        }

        const invoicePayment = await Payment.findById(payment._id);

        if (!invoicePayment.invoiceNumber) {
            return res.status(500).json({
                success: false,
                message: "Unable to generate invoice number",
            });
        }

        const invoiceNumber = invoicePayment.invoiceNumber;

        // Prepare purchase details.
        let itemName = "";
        let description = "";
        let quantity = 1;

        if (payment.sessionId) {
            itemName = payment.sessionId.serviceName;
            description =
                `${payment.sessionId.duration} minute ${payment.sessionId.sessionType} appointment`;
        } else {
            const purchasedPackage = payment.clientPackageId.packageId;

            itemName = purchasedPackage?.name || "Session Package";

            description = purchasedPackage
                ? `${purchasedPackage.totalSessions} sessions, valid for ${purchasedPackage.validityDays} days`
                : "Session package purchase";

            quantity = purchasedPackage?.totalSessions || 1;
        }

        const formatCurrency = (amount) =>
            `INR ${(amount / 100).toFixed(2)}`;

        const formatDate = (date) =>
            date
                ? new Date(date).toLocaleDateString("en-IN", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                })
                : "N/A";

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

        doc.pipe(res);

        // Header.
        doc
            .fontSize(26)
            .fillColor("#059669")
            .text("UNFAZED", 50, 50);

        doc
            .fontSize(10)
            .fillColor("#64748b")
            .text("PAYMENT RECEIPT", 50, 85);

        doc
            .fontSize(10)
            .fillColor("#334155")
            .text(`Invoice No: ${invoiceNumber}`, 350, 55, {
                align: "right",
            })
            .text(`Issued: ${formatDate(invoicePayment.invoiceIssuedAt)}`, {
                align: "right",
            })
            .text(`Payment Date: ${formatDate(payment.paidAt)}`, {
                align: "right",
            });

        // Divider.
        doc
            .moveTo(50, 125)
            .lineTo(545, 125)
            .strokeColor("#cbd5e1")
            .stroke();

        // Client details.
        doc
            .fontSize(12)
            .fillColor("#0f172a")
            .text("BILLED TO", 50, 150);

        doc
            .fontSize(10)
            .fillColor("#334155")
            .text(payment.clientAccountId.name, 50, 175)
            .text(payment.clientAccountId.email, 50, 190);

        if (payment.clientAccountId.phone) {
            doc.text(payment.clientAccountId.phone, 50, 205);
        }

        // Therapist details.
        doc
            .fontSize(12)
            .fillColor("#0f172a")
            .text("SERVICE PROVIDER", 320, 150);

        doc
            .fontSize(10)
            .fillColor("#334155")
            .text(payment.therapistId.name, 320, 175)
            .text(payment.therapistId.email, 320, 190);

        // Purchase details.
        const tableTop = 260;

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
            .fontSize(10)
            .fillColor("#334155")
            .text(itemName, 60, tableTop + 45, {
                width: 280,
            })
            .text(description, 60, tableTop + 62, {
                width: 280,
            })
            .text(String(quantity), 370, tableTop + 48)
            .text(formatCurrency(payment.amount), 440, tableTop + 48);

        // Total.
        doc
            .moveTo(50, tableTop + 105)
            .lineTo(545, tableTop + 105)
            .strokeColor("#cbd5e1")
            .stroke();

        doc
            .fontSize(11)
            .fillColor("#334155")
            .text("Total Amount", 350, tableTop + 125);

        doc
            .fontSize(16)
            .fillColor("#059669")
            .text(
                formatCurrency(payment.amount),
                440,
                tableTop + 122,
                { align: "right" }
            );

        // Payment details.
        doc
            .fontSize(11)
            .fillColor("#0f172a")
            .text("PAYMENT DETAILS", 50, tableTop + 180);

        doc
            .fontSize(10)
            .fillColor("#334155")
            .text(`Status: ${payment.status.toUpperCase()}`, 50, tableTop + 205)
            .text(`Payment Method: ${payment.gateway.toUpperCase()}`, 50, tableTop + 222)
            .text(
                `Transaction ID: ${payment.gatewayTransactionId || payment.razorpayPaymentId || "N/A"}`,
                50,
                tableTop + 239,
                { width: 450 }
            );

        // Appointment date, when applicable.
        if (payment.sessionId) {
            doc.text(
                `Appointment Date: ${formatDate(payment.sessionId.startTime)}`,
                50,
                tableTop + 260
            );
        }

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
                "This is a computer-generated payment receipt.",
                50,
                740,
                {
                    align: "center",
                    width: 495,
                }
            );

        doc.end();
    } catch (error) {
        console.error("Download invoice error:", error);

        if (!res.headersSent) {
            return res.status(500).json({
                success: false,
                message: "Unable to generate invoice",
            });
        }

        res.destroy(error);
    }
};


// Get all paid invoices for the logged-in client.
const getMyInvoices = async (req, res) => {
    try {
        const payments = await Payment.find({
            clientAccountId: req.user.id,
            status: "paid",
        })
            .populate("therapistId", "name email")
            .populate("sessionId", "serviceName duration startTime sessionType")
            .populate({
                path: "clientPackageId",
                populate: {
                    path: "packageId",
                    select: "name totalSessions validityDays",
                },
            })
            .sort({ paidAt: -1, createdAt: -1 });

        // Generate invoice numbers for payments that don't have one.
        for (const payment of payments) {
            if (!payment.invoiceNumber) {
                const paidDate = payment.paidAt || payment.createdAt;

                const datePart = new Date(paidDate)
                    .toISOString()
                    .slice(0, 10)
                    .replace(/-/g, "");

                const generatedInvoiceNumber =
                    `UNF-${datePart}-${payment._id.toString().slice(-8).toUpperCase()}`;

                const updatedPayment = await Payment.findOneAndUpdate(
                    {
                        _id: payment._id,
                        invoiceNumber: null,
                    },
                    {
                        $set: {
                            invoiceNumber: generatedInvoiceNumber,
                            invoiceIssuedAt: new Date(),
                        },
                    },
                    {
                        new: true,
                    }
                );

                // Handle an invoice number generated by another request.
                if (updatedPayment) {
                    payment.invoiceNumber = updatedPayment.invoiceNumber;
                } else {
                    const existingPayment = await Payment.findById(payment._id);
                    payment.invoiceNumber =
                        existingPayment?.invoiceNumber || null;
                }
            }
        }

        // Prepare invoice history response.
        const invoices = payments.map((payment) => {
            let purchaseName = "Purchase";

            if (payment.sessionId) {
                purchaseName = payment.sessionId.serviceName;
            } else if (payment.clientPackageId?.packageId) {
                purchaseName = payment.clientPackageId.packageId.name;
            } else if (payment.clientPackageId) {
                purchaseName = "Session Package";
            }

            return {
                paymentId: payment._id,
                invoiceNumber: payment.invoiceNumber,
                purchaseName,
                therapistName: payment.therapistId?.name || "N/A",
                amount: payment.amount,
                currency: payment.currency,
                status: payment.status,
                paymentDate: payment.paidAt || payment.createdAt,
                paymentMethod: payment.gateway,
            };
        });

        return res.status(200).json({
            success: true,
            count: invoices.length,
            invoices,
        });
    } catch (error) {
        console.error("Get my invoices error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch invoice history",
        });
    }
};


module.exports = {
    downloadInvoice,
    getMyInvoices,
};
