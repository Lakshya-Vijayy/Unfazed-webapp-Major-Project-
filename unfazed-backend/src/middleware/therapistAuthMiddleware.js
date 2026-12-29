const protect = require("./authMiddleware");

const protectTherapist = (req, res, next) => {
    protect(req, res, () => {
        if (req.user.role !== "therapist") {
            return res.status(403).json({
                success: false,
                message: "Therapist access only",
            });
        }

        next();
    });
};

module.exports = protectTherapist;