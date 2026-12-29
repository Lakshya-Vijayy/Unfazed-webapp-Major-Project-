const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");

const Therapist = require("../models/Therapist");
const generateSlug = require("../utils/generateSlug");
const { sendEmail } = require("../services/emailService");

// Escape HTML values used in email templates.
const escapeHtml = (value = "") => {
    return String(value).replace(/[&<>"']/g, (character) => {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;",
        };

        return entities[character];
    });
};

// Therapist Registration
const registerTherapist = async (req, res) => {
    try {
        const {
            name,
            email,
            password,
            bio,
            gender,
            specializations,
            languages,
        } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({
                success: false,
                message: "Name, email and password are required",
            });
        }

        if (
            typeof name !== "string" ||
            typeof email !== "string" ||
            typeof password !== "string"
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid registration details",
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
            return res.status(400).json({
                success: false,
                message: "Please enter a valid email address",
            });
        }

        if (name.trim().length < 2 || password.length < 8) {
            return res.status(400).json({
                success: false,
                message: "Name must contain at least 2 characters and password at least 8 characters",
            });
        }

        const allowedGenders = ["Male", "Female", "Other"];
        const normalizedGender = gender || "Other";

        if (
            typeof normalizedGender !== "string" ||
            !allowedGenders.includes(normalizedGender)
        ) {
            return res.status(400).json({
                success: false,
                message: "Please select a valid gender",
            });
        }

        if (
            (bio !== undefined && typeof bio !== "string") ||
            (specializations !== undefined &&
                (!Array.isArray(specializations) ||
                    !specializations.every(item => typeof item === "string"))) ||
            (languages !== undefined &&
                (!Array.isArray(languages) ||
                    !languages.every(item => typeof item === "string")))
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid profile information",
            });
        }

        const existingTherapist = await Therapist.findOne({
            email: normalizedEmail,
        });

        if (existingTherapist) {
            return res.status(409).json({
                success: false,
                message: "Email is already registered",
            });
        }

        if (!process.env.CLIENT_URL) {
            throw new Error("CLIENT_URL is not configured");
        }

        // Hash the password.
        const password_hash = await bcrypt.hash(password, 12);

        const slug = await generateSlug(name.trim());

        // Generate a secure email verification token.
        const verificationToken = crypto.randomBytes(32).toString("hex");

        // Store only the SHA-256 hash.
        const verificationTokenHash = crypto
            .createHash("sha256")
            .update(verificationToken)
            .digest("hex");

        // Token expires after 24 hours.
        const verificationExpiresAt = new Date(
            Date.now() + 24 * 60 * 60 * 1000
        );

        const therapist = await Therapist.create({
            name: name.trim(),
            email: normalizedEmail,
            password_hash,
            slug,
            bio: bio ? bio.trim() : "",
            gender: normalizedGender,
            specializations: specializations
                ? specializations.map(item => item.trim()).filter(Boolean)
                : [],
            languages: languages
                ? languages.map(item => item.trim()).filter(Boolean)
                : [],

            emailVerified: false,
            emailVerificationTokenHash: verificationTokenHash,
            emailVerificationExpiresAt: verificationExpiresAt,
        });

        const frontendUrl = process.env.CLIENT_URL.replace(/\/+$/, "");

        const verificationLink =
            `${frontendUrl}/verify-therapist-email?token=${verificationToken}`;

        try {
            await sendEmail({
                to: therapist.email,
                subject: "Verify your UNFAZED therapist account",
                html: `
                    <div style="
                        font-family: Arial, sans-serif;
                        max-width: 600px;
                        margin: 30px auto;
                        padding: 30px;
                        border: 1px solid #E8DCD2;
                        border-radius: 16px;
                        color: #111111;
                    ">
                        <h1 style="
                            color: #FF7F24;
                            text-align: center;
                        ">
                            UNFAZED
                        </h1>

                        <h2>Hello ${escapeHtml(therapist.name)},</h2>

                        <p>
                            Thank you for registering as a therapist with UNFAZED.
                        </p>

                        <p>
                            Please verify your email address to activate
                            your therapist account.
                        </p>

                        <div style="text-align: center; margin: 30px 0;">
                            <a
                                href="${verificationLink}"
                                style="
                                    display: inline-block;
                                    padding: 14px 28px;
                                    background: #FF7F24;
                                    color: #FFFFFF;
                                    text-decoration: none;
                                    border-radius: 8px;
                                    font-weight: bold;
                                "
                            >
                                Verify Email Address
                            </a>
                        </div>

                        <p>
                            This verification link expires in 24 hours
                            and can only be used once.
                        </p>

                        <p>
                            If you did not create this account, you can
                            ignore this email.
                        </p>

                        <hr style="border: 0; border-top: 1px solid #E8DCD2;" />

                        <p style="color: #777777; font-size: 12px;">
                            UNFAZED - Your journey towards better well-being.
                        </p>
                    </div>
                `,
            });
        } catch (emailError) {
            // Remove the incomplete registration if email delivery fails.
            await Therapist.findByIdAndDelete(therapist._id);

            throw emailError;
        }

        return res.status(201).json({
            success: true,
            message: "Registration successful! Please check your email and verify your account before logging in.",
            data: {
                id: therapist._id,
                name: therapist.name,
                email: therapist.email,
                emailVerified: therapist.emailVerified,
                slug: therapist.slug,
                bio: therapist.bio,
                gender: therapist.gender,
                specializations: therapist.specializations,
                languages: therapist.languages,
                tier: therapist.tier,
            },
        });

    } catch (error) {
        console.error("Registration error:", error.message);

        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Email or public URL already exists. Please try again.",
            });
        }

        return res.status(500).json({
            success: false,
            message: "Unable to complete registration. Please try again.",
        });
    }
};

// Therapist Email Verification
const verifyEmailTherapist = async (req, res) => {
    try {
        const { token } = req.query;

        if (!token || typeof token !== "string") {
            return res.status(400).json({
                success: false,
                message: "Verification token is missing or invalid.",
            });
        }

        const tokenHash = crypto
            .createHash("sha256")
            .update(token)
            .digest("hex");

        const therapist = await Therapist.findOne({
            emailVerificationTokenHash: tokenHash,
            emailVerificationExpiresAt: { $gt: new Date() },
        }).select(
            "+emailVerificationTokenHash +emailVerificationExpiresAt"
        );

        if (!therapist) {
            return res.status(400).json({
                success: false,
                message: "Verification link is invalid or has expired. Please request a new verification link.",
            });
        }

        if (therapist.emailVerified) {
            return res.status(200).json({
                success: true,
                message: "Your email is already verified. You can log in.",
            });
        }

        therapist.emailVerified = true;

        // Clear the token so it cannot be reused.
        therapist.emailVerificationTokenHash = "";
        therapist.emailVerificationExpiresAt = null;

        await therapist.save();

        return res.status(200).json({
            success: true,
            message: "Email verified successfully! You can now log in to your therapist account.",
        });

    } catch (error) {
        console.error("Therapist email verification error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to verify your email. Please try again.",
        });
    }
};

// Resend Therapist Verification Email
const resendVerificationEmailTherapist = async (req, res) => {
    try {
        const { email } = req.body;

        if (typeof email !== "string" || !email.trim()) {
            return res.status(400).json({
                success: false,
                message: "A valid email address is required.",
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const genericResponse = {
            success: true,
            message:
                "If your account exists and still needs verification, a new verification email will be sent.",
        };

        const therapist = await Therapist.findOne({
            email: normalizedEmail,
            isActive: true,
        }).select(
            "+emailVerificationTokenHash +emailVerificationExpiresAt"
        );

        if (!therapist || therapist.emailVerified) {
            return res.status(200).json(genericResponse);
        }

        if (!process.env.CLIENT_URL) {
            throw new Error("CLIENT_URL is not configured");
        }

        const verificationToken = crypto.randomBytes(32).toString("hex");

        const verificationTokenHash = crypto
            .createHash("sha256")
            .update(verificationToken)
            .digest("hex");

        therapist.emailVerificationTokenHash = verificationTokenHash;

        therapist.emailVerificationExpiresAt = new Date(
            Date.now() + 24 * 60 * 60 * 1000
        );

        await therapist.save();

        const frontendUrl = process.env.CLIENT_URL.replace(/\/+$/, "");

        const verificationLink =
            `${frontendUrl}/verify-therapist-email?token=${verificationToken}`;

        try {
            await sendEmail({
                to: therapist.email,
                subject: "Your new UNFAZED verification link",
                html: `
                    <div style="
                        font-family: Arial, sans-serif;
                        max-width: 600px;
                        margin: 30px auto;
                        padding: 30px;
                        border: 1px solid #E8DCD2;
                        border-radius: 16px;
                        color: #111111;
                    ">
                        <h1 style="color: #FF7F24; text-align: center;">
                            UNFAZED
                        </h1>

                        <h2>Hello ${escapeHtml(therapist.name)},</h2>

                        <p>
                            You requested a new verification link for your
                            UNFAZED therapist account.
                        </p>

                        <p>
                            Click below to verify your email address.
                        </p>

                        <div style="text-align: center; margin: 30px 0;">
                            <a
                                href="${verificationLink}"
                                style="
                                    display: inline-block;
                                    padding: 14px 28px;
                                    background: #FF7F24;
                                    color: #FFFFFF;
                                    text-decoration: none;
                                    border-radius: 8px;
                                    font-weight: bold;
                                "
                            >
                                Verify Email Address
                            </a>
                        </div>

                        <p>
                            This link expires in 24 hours. Any previously
                            requested verification link is no longer valid.
                        </p>

                        <p>
                            If you did not request this email, you can ignore it.
                        </p>

                        <hr style="border: 0; border-top: 1px solid #E8DCD2;" />

                        <p style="color: #777777; font-size: 12px;">
                            UNFAZED - Your journey towards better well-being.
                        </p>
                    </div>
                `,
            });
        } catch (emailError) {
            console.error(
                "Resend verification email delivery error:",
                emailError.message
            );

            return res.status(500).json({
                success: false,
                message: "Unable to send the verification email. Please try again.",
            });
        }

        return res.status(200).json(genericResponse);

    } catch (error) {
        console.error(
            "Therapist resend verification error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to process your request. Please try again.",
        });
    }
};

// Therapist Login
const loginTherapist = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (
            typeof email !== "string" ||
            typeof password !== "string"
        ) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required",
            });
        }

        const therapist = await Therapist.findOne({
            email: email.trim().toLowerCase(),
        });

        if (!therapist) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password",
            });
        }

        const isPasswordValid = await bcrypt.compare(
            password,
            therapist.password_hash
        );

        if (!isPasswordValid) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password",
            });
        }

        if (!therapist.isActive) {
            return res.status(403).json({
                success: false,
                message: "Your account is inactive",
            });
        }

        // Block login until email verification is completed.
        if (!therapist.emailVerified) {
            return res.status(403).json({
                success: false,
                message: "Please verify your email address before logging in. Check your inbox for the verification link.",
                emailVerificationRequired: true,
            });
        }

        const token = jwt.sign(
            {
                sub: therapist._id.toString(),
                role: "therapist",
            },
            process.env.JWT_SECRET,
            {
                expiresIn: "1d",
            }
        );

        return res.status(200).json({
            success: true,
            message: "Login successful",
            token,
            data: {
                id: therapist._id,
                name: therapist.name,
                email: therapist.email,
                slug: therapist.slug,
                tier: therapist.tier,
            },
        });

    } catch (error) {
        console.error("Login error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Server error during login",
        });
    }
};

// Therapist Forgot Password
const forgotPasswordTherapist = async (req, res) => {
    try {
        const { email } = req.body;

        if (typeof email !== "string" || !email.trim()) {
            return res.status(400).json({
                success: false,
                message: "Email is required",
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const therapist = await Therapist.findOne({
            email: normalizedEmail,
            isActive: true,
        });

        // Generic response prevents email enumeration.
        if (!therapist) {
            return res.status(200).json({
                success: true,
                message: "If an account exists with this email, a password reset link will be sent.",
            });
        }

        const resetToken = crypto.randomBytes(32).toString("hex");

        therapist.passwordResetTokenHash = crypto
            .createHash("sha256")
            .update(resetToken)
            .digest("hex");

        therapist.passwordResetExpiresAt = new Date(
            Date.now() + 15 * 60 * 1000
        );

        await therapist.save();

        if (!process.env.CLIENT_URL) {
            throw new Error("CLIENT_URL is not configured");
        }

        const frontendUrl = process.env.CLIENT_URL.replace(/\/+$/, "");

        const resetLink =
            `${frontendUrl}/reset-password?token=${resetToken}&role=therapist`;

        await sendEmail({
            to: therapist.email,
            subject: "Reset your UNFAZED password",
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto;">
                    <h2>Password Reset</h2>
                    <p>Hello ${escapeHtml(therapist.name)},</p>
                    <p>We received a request to reset your UNFAZED account password.</p>
                    <p>This link expires in 15 minutes and can only be used once.</p>
                    <a href="${resetLink}"
                       style="display: inline-block; padding: 12px 20px;
                       background: #FF7F24; color: #FFFFFF;
                       text-decoration: none; border-radius: 6px;">
                        Reset Password
                    </a>
                    <p>If you did not request this, you can ignore this email.</p>
                </div>
            `,
        });

        return res.status(200).json({
            success: true,
            message: "If an account exists with this email, a password reset link will be sent.",
        });

    } catch (error) {
        console.error("Therapist forgot password error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to process password reset request",
        });
    }
};

// Therapist Reset Password
const resetPasswordTherapist = async (req, res) => {
    try {
        const { token, password } = req.body;

        if (
            typeof token !== "string" ||
            typeof password !== "string" ||
            password.length < 8
        ) {
            return res.status(400).json({
                success: false,
                message: "A valid token and password of at least 8 characters are required",
            });
        }

        const tokenHash = crypto
            .createHash("sha256")
            .update(token)
            .digest("hex");

        const therapist = await Therapist.findOne({
            passwordResetTokenHash: tokenHash,
            passwordResetExpiresAt: { $gt: new Date() },
            isActive: true,
        }).select("+passwordResetTokenHash +passwordResetExpiresAt");

        if (!therapist) {
            return res.status(400).json({
                success: false,
                message: "Password reset link is invalid or has expired",
            });
        }

        therapist.password_hash = await bcrypt.hash(password, 12);

        therapist.passwordResetTokenHash = "";
        therapist.passwordResetExpiresAt = null;

        await therapist.save();

        return res.status(200).json({
            success: true,
            message: "Password has been reset successfully. You can now log in.",
        });

    } catch (error) {
        console.error("Therapist reset password error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to reset password",
        });
    }
};

// Export controllers
module.exports = {
    registerTherapist,
    verifyEmailTherapist,
    resendVerificationEmailTherapist,
    loginTherapist,
    forgotPasswordTherapist,
    resetPasswordTherapist,
};