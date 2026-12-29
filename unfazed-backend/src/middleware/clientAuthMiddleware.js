
const protect = require("./authMiddleware");

const protectClient = (req, res, next) => {
    protect(req, res, () => {
        if (req.user.role !== "client") {
            return res.status(403).json({
                success: false,
                message: "Client access only",
            });
        }

        next();
    });
};

module.exports = protectClient;
