
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");

const ClientAccount = require("../models/ClientAccount");
const { sendEmail } = require("../services/emailService");

// Generate client authentication token
const generateToken = (client) => {
    return jwt.sign(
        {
            sub: client._id.toString(),
            role: "client",
        },
        process.env.JWT_SECRET,
        {
            expiresIn: "1d",
        }
    );
};

// Client registration
const registerClient = async (req, res) => {
    try {
        const { name, email, phone, password } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({
                success: false,
                message: "Name, email and password are required",
            });
        }

        if (
            typeof name !== "string" ||
            typeof email !== "string" ||
            typeof password !== "string" ||
            (phone !== undefined && typeof phone !== "string")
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

        if (name.trim().length < 2) {
            return res.status(400).json({
                success: false,
                message: "Name must contain at least 2 characters",
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                success: false,
                message: "Password must be at least 8 characters",
            });
        }

        const existingClient = await ClientAccount.findOne({
            email: normalizedEmail,
        });

        if (existingClient) {
            return res.status(409).json({
                success: false,
                message: "An account with this email already exists",
            });
        }

        const passwordHash = await bcrypt.hash(password, 12);

        const verificationToken = crypto.randomBytes(32).toString("hex");

        const verificationTokenHash = crypto
            .createHash("sha256")
            .update(verificationToken)
            .digest("hex");

        const client = await ClientAccount.create({
            name: name.trim(),
            email: normalizedEmail,
            phone: phone ? phone.trim() : "",
            password_hash: passwordHash,
            emailVerificationTokenHash: verificationTokenHash,
            emailVerificationExpiresAt: new Date(
                Date.now() + 30 * 60 * 1000
            ),
        });

        const verificationUrl =
            `${process.env.CLIENT_URL}/verify-email?token=${verificationToken}`;

        await sendEmail({
            to: client.email,
            subject: "Verify your Unfazed account",
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto;">
                    <h2>Welcome to Unfazed!</h2>
                    <p>Hello ${client.name},</p>
                    <p>Please verify your email address to activate your Unfazed client account.</p>
                    <a href="${verificationUrl}"
                       style="display:inline-block;padding:12px 24px;background:#5b8def;color:white;text-decoration:none;border-radius:6px;">
                        Verify Email
                    </a>
                    <p>This link expires in 30 minutes.</p>
                    <p>If you did not create this account, you can ignore this email.</p>
                </div>
            `,
        });

        return res.status(201).json({
            success: true,
            message: "Registration successful. Please check your email to verify your account.",
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "An account with this email already exists",
            });
        }

        console.error("Client registration error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to register client",
        });
    }
};

// Verify client email
const verifyClientEmail = async (req, res) => {
    try {
        const { token } = req.query;

        if (!token || typeof token !== "string") {
            return res.status(400).json({
                success: false,
                message: "Verification token is required",
            });
        }

        const tokenHash = crypto
            .createHash("sha256")
            .update(token)
            .digest("hex");

        const client = await ClientAccount.findOne({
            emailVerificationTokenHash: tokenHash,
            emailVerificationExpiresAt: { $gt: new Date() },
            emailVerified: false,
        }).select("+emailVerificationTokenHash +emailVerificationExpiresAt");

        if (!client) {
            return res.status(400).json({
                success: false,
                message: "Invalid or expired verification link",
            });
        }

        client.emailVerified = true;
        client.emailVerificationTokenHash = "";
        client.emailVerificationExpiresAt = null;

        await client.save();

        return res.status(200).json({
            success: true,
            message: "Email verified successfully. You can now login.",
        });

    } catch (error) {
        console.error("Email verification error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to verify email",
        });
    }
};

// Client login
const loginClient = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (
            !email ||
            !password ||
            typeof email !== "string" ||
            typeof password !== "string"
        ) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required",
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const client = await ClientAccount.findOne({
            email: normalizedEmail,
            isActive: true,
        }).select("+password_hash");

        if (!client) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password",
            });
        }

        const isPasswordValid = await bcrypt.compare(
            password,
            client.password_hash
        );

        if (!isPasswordValid) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password",
            });
        }

        if (!client.emailVerified) {
            return res.status(403).json({
                success: false,
                message: "Please verify your email before logging in.",
            });
        }

        const token = generateToken(client);

        return res.status(200).json({
            success: true,
            message: "Client login successful",
            token,
            data: {
                id: client._id,
                name: client.name,
                email: client.email,
                phone: client.phone,
            },
        });

    } catch (error) {
        console.error("Client login error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to login",
        });
    }
};

// Resend client email verification
const resendClientVerification = async (req, res) => {
    try {
        const { email } = req.body;

        if (!email || typeof email !== "string") {
            return res.status(400).json({
                success: false,
                message: "Valid email address is required",
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const client = await ClientAccount.findOne({
            email: normalizedEmail,
            isActive: true,
            emailVerified: false,
        });

        const response = {
            success: true,
            message: "If an unverified account exists, a new verification email has been sent.",
        };

        if (!client) {
            return res.status(200).json(response);
        }

        const verificationToken = crypto.randomBytes(32).toString("hex");

        const verificationTokenHash = crypto
            .createHash("sha256")
            .update(verificationToken)
            .digest("hex");

        client.emailVerificationTokenHash = verificationTokenHash;
        client.emailVerificationExpiresAt = new Date(
            Date.now() + 30 * 60 * 1000
        );

        await client.save();

        const verificationUrl =
            `${process.env.CLIENT_URL.replace(/\/+$/, "")}/verify-email?token=${verificationToken}`;

        await sendEmail({
            to: client.email,
            subject: "Your new Unfazed verification link",
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto;">
                    <h2>Verify your Unfazed account</h2>
                    <p>Click below to verify your email address.</p>
                    <a href="${verificationUrl}"
                       style="display:inline-block;padding:12px 24px;background:#5b8def;color:white;text-decoration:none;border-radius:6px;">
                        Verify Email
                    </a>
                    <p>This link expires in 30 minutes.</p>
                </div>
            `,
        });

        return res.status(200).json(response);

    } catch (error) {
        console.error("Resend verification error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to process verification request",
        });
    }
};

// Client Forgot Password
const forgotPasswordClient = async (req, res) => {
    try {
        const { email } = req.body;

        if (!email || typeof email !== "string") {
            return res.status(400).json({
                success: false,
                message: "Valid email address is required",
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const client = await ClientAccount.findOne({
            email: normalizedEmail,
            isActive: true,
            emailVerified: true,
        });

        const response = {
            success: true,
            message: "If an account exists with this email, a password reset link will be sent.",
        };

        if (!client) {
            return res.status(200).json(response);
        }

        const resetToken = crypto.randomBytes(32).toString("hex");

        client.passwordResetTokenHash = crypto
            .createHash("sha256")
            .update(resetToken)
            .digest("hex");

        client.passwordResetExpiresAt = new Date(
            Date.now() + 15 * 60 * 1000
        );

        await client.save();

        const frontendUrl = process.env.CLIENT_URL.replace(/\/+$/, "");

        const resetLink =
            `${frontendUrl}/reset-password?token=${resetToken}&role=client`;

        await sendEmail({
            to: client.email,
            subject: "Reset your Unfazed password",
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto;">
                    <h2>Password Reset</h2>
                    <p>Hello ${client.name},</p>
                    <p>We received a request to reset your Unfazed account password.</p>
                    <p>This link expires in 15 minutes and can only be used once.</p>
                    <a href="${resetLink}"
                       style="display:inline-block;padding:12px 20px;background:#2563eb;color:white;text-decoration:none;border-radius:6px;">
                        Reset Password
                    </a>
                    <p>If you did not request this, you can ignore this email.</p>
                </div>
            `,
        });

        return res.status(200).json(response);

    } catch (error) {
        console.error("Client forgot password error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to process password reset request",
        });
    }
};

// Client Reset Password
const resetPasswordClient = async (req, res) => {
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

        const client = await ClientAccount.findOne({
            passwordResetTokenHash: tokenHash,
            passwordResetExpiresAt: { $gt: new Date() },
            isActive: true,
            emailVerified: true,
        }).select("+passwordResetTokenHash +passwordResetExpiresAt");

        if (!client) {
            return res.status(400).json({
                success: false,
                message: "Password reset link is invalid or has expired",
            });
        }

        client.password_hash = await bcrypt.hash(password, 12);

        client.passwordResetTokenHash = "";
        client.passwordResetExpiresAt = null;

        await client.save();

        return res.status(200).json({
            success: true,
            message: "Password has been reset successfully. You can now log in.",
        });

    } catch (error) {
        console.error("Client reset password error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to reset password",
        });
    }
};

module.exports = {
    registerClient,
    verifyClientEmail,
    resendClientVerification,
    loginClient,
    forgotPasswordClient,
    resetPasswordClient,
};
