
const express = require("express");

const {
    registerClient,
    verifyClientEmail,
    resendClientVerification,
    loginClient,
    forgotPasswordClient,
    resetPasswordClient,
} = require("../controllers/clientAuthController");

const router = express.Router();

// Client registration
router.post("/register", registerClient);

// Email verification
router.get("/verify-email", verifyClientEmail);

// Resend verification email
router.post("/resend-verification", resendClientVerification);

// Client login
router.post("/login", loginClient);

// Forgot password
router.post("/forgot-password", forgotPasswordClient);

// Reset password
router.post("/reset-password", resetPasswordClient);

module.exports = router;
