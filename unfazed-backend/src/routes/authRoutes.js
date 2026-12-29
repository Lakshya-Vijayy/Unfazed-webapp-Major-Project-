
const express = require("express");
const { body, validationResult, query } = require("express-validator");
const protectTherapist = require("../middleware/therapistAuthMiddleware");
const Therapist = require("../models/Therapist");

const {
    registerTherapist,
    loginTherapist,
    verifyEmailTherapist,
    resendVerificationEmailTherapist,
    forgotPasswordTherapist,
    resetPasswordTherapist,
} = require("../controllers/authController");

const router = express.Router();

// Validation error handler
const validateRequest = (req, res, next) => {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
        return res.status(400).json({
            success: false,
            errors: errors.array(),
        });
    }

    next();
};

// Therapist registration
router.post(
    "/register",
    [
        body("name").trim().notEmpty().withMessage("Name is required"),
        body("email")
            .trim()
            .isEmail()
            .withMessage("Enter a valid email address")
            .normalizeEmail(),
        body("password")
            .isLength({ min: 8 })
            .withMessage("Password must be at least 8 characters long"),
    ],
    validateRequest,
    registerTherapist
);

// Therapist email verification
router.get(
    "/verify-email",
    [
        query("token")
            .notEmpty()
            .withMessage("Verification token is required"),
    ],
    validateRequest,
    verifyEmailTherapist
);

// Resend therapist verification email
router.post(
    "/resend-verification",
    [
        body("email")
            .trim()
            .isEmail()
            .withMessage("Enter a valid email address")
            .normalizeEmail(),
    ],
    validateRequest,
    resendVerificationEmailTherapist
);

// Therapist login
router.post(
    "/login",
    [
        body("email")
            .trim()
            .isEmail()
            .withMessage("Enter a valid email address")
            .normalizeEmail(),
        body("password").notEmpty().withMessage("Password is required"),
    ],
    validateRequest,
    loginTherapist
);

// Therapist forgot password
router.post(
    "/forgot-password",
    [
        body("email")
            .trim()
            .isEmail()
            .withMessage("Enter a valid email address")
            .normalizeEmail(),
    ],
    validateRequest,
    forgotPasswordTherapist
);

// Therapist reset password
router.post(
    "/reset-password",
    [
        body("token").notEmpty().withMessage("Reset token is required"),
        body("password")
            .isLength({ min: 8 })
            .withMessage("Password must be at least 8 characters long"),
    ],
    validateRequest,
    resetPasswordTherapist
);

// Protected therapist profile
router.get("/profile", protectTherapist, async (req, res) => {
    try {
        const therapist = await Therapist.findById(req.user.id)
            .select("-password_hash");

        if (!therapist) {
            return res.status(404).json({
                success: false,
                message: "Therapist not found",
            });
        }

        res.status(200).json({
            success: true,
            data: therapist,
        });
    } catch (error) {
        console.error("Therapist profile error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to fetch profile",
        });
    }
});

module.exports = router;
