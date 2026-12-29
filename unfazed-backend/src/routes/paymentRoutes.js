
const express = require("express");

const protectClient = require("../middleware/clientAuthMiddleware");

const {
    createPaymentOrder,
    createPackagePaymentOrder,
    verifyPayment,
} = require("../controllers/paymentController");

const {
    handleRazorpayWebhook,
} = require("../controllers/paymentWebhookController");

const {
    downloadInvoice,
    getMyInvoices,
} = require("../controllers/invoiceController");

const router = express.Router();

router.post("/create-order", protectClient, createPaymentOrder);
router.post("/packages/create-order", protectClient, createPackagePaymentOrder);
router.post("/verify", protectClient, verifyPayment);
router.get("/invoice/:paymentId", protectClient, downloadInvoice);
// Get logged-in client's invoice history
router.get("/my-invoices", protectClient, getMyInvoices);
// Razorpay webhook (raw body is configured in app.js)
router.post("/webhook", handleRazorpayWebhook);

module.exports = router;
