
require("dotenv").config();

const http = require("http");
const cron = require("node-cron");

const app = require("./src/app");
const connectDB = require("./src/config/db");
const initializeSocket = require("./src/sockets/socket");

const {
    expireSubscriptions,
} = require("./src/services/subscriptionExpiryService");

const PORT = process.env.PORT || 5000;

const server = http.createServer(app);

// Initialize Socket.io exactly once.
initializeSocket(server);

const startServer = async () => {
    try {
        await connectDB();

        // Check for expired subscriptions during startup.
        await expireSubscriptions();

        // Automatically check for expired subscriptions every hour.
        cron.schedule(
            "0 * * * *",
            async () => {
                console.log("Running scheduled subscription expiry check...");

                await expireSubscriptions();
            },
            {
                timezone: "Asia/Kolkata",
            }
        );

        console.log("Subscription expiry scheduler initialized.");

        server.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
        });
    } catch (error) {
        console.error("Server startup failed:", error);
        process.exit(1);
    }
};

startServer();
