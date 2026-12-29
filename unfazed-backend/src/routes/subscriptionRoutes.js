
const express = require("express");
const router = express.Router();

const protectTherapist = require("../middleware/therapistAuthMiddleware");

const {
    getMySubscription,
} = require("../controllers/subscriptionController");

const {
    createSubscriptionOrder,
    verifySubscriptionPayment,
} = require("../controllers/subscriptionPaymentController");

const {
    downloadSubscriptionInvoice,
} = require("../controllers/subscriptionInvoiceController");

// Get current subscription details
router.get("/me", protectTherapist, getMySubscription);

// Download subscription invoice
router.get(
    "/invoice/:paymentId",
    protectTherapist,
    downloadSubscriptionInvoice
);

// Create Razorpay subscription order
router.post(
    "/create-order",
    protectTherapist,
    createSubscriptionOrder
);

// Verify Razorpay subscription payment
router.post(
    "/verify-payment",
    protectTherapist,
    verifySubscriptionPayment
);

module.exports = router;
