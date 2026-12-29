
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");

const therapistRoutes = require("./routes/therapistRoutes");
const authRoutes = require("./routes/authRoutes");
const clientAuthRoutes = require("./routes/clientAuthRoutes");
const availabilityRoutes = require("./routes/availabilityRoutes");
const scheduleOverrideRoutes = require("./routes/scheduleOverrideRoutes");
const clientRoutes = require("./routes/clientRoutes");
const sessionRoutes = require("./routes/sessionRoutes");
const clientProfileRoutes = require("./routes/clientProfileRoutes");
const serviceRoutes = require("./routes/serviceRoutes");
const paymentRoutes = require("./routes/paymentRoutes");
const sessionPackageRoutes = require("./routes/sessionPackageRoutes");
const noteRoutes = require("./routes/noteRoutes");
const chatRoutes = require("./routes/chatRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const subscriptionRoutes = require("./routes/subscriptionRoutes");
const analyticsRoutes = require("./routes/analyticsRoutes");

const app = express();

app.use(helmet());

app.use(cors({
    origin: process.env.CLIENT_URL,
}));

// Razorpay webhook must receive the original raw request body.
app.use(
    "/api/payments/webhook",
    express.raw({ type: "application/json" })
);

app.use(express.json());

// Health check
app.get("/api/health", (req, res) => {
    res.status(200).json({
        status: "ok",
        message: "Unfazed API is running!",
    });
});

// Authentication routes
app.use("/api/auth", authRoutes);

// Therapist routes
app.use("/api/therapists", therapistRoutes);

app.use("/api/availability", availabilityRoutes);

app.use("/api/schedule-overrides", scheduleOverrideRoutes);

app.use("/api/clients", clientRoutes);

app.use("/api/sessions", sessionRoutes);

app.use("/api/client-auth", clientAuthRoutes);

app.use("/api/client/profile", clientProfileRoutes);

app.use("/api/services", serviceRoutes);

app.use("/api/payments", paymentRoutes);

app.use("/api/session-packages", sessionPackageRoutes);

// Clinical notes routes
app.use("/api/notes", noteRoutes);

// Chat routes
app.use("/api/chat", chatRoutes);

// Notification routes
app.use("/api/notifications", notificationRoutes);

// Subscription routes
app.use("/api/subscription", subscriptionRoutes);

// Analytics routes
app.use("/api/analytics", analyticsRoutes);

module.exports = app;
