
const express = require("express");
const router = express.Router();

const protectTherapist = require("../middleware/therapistAuthMiddleware");

const {
    getBasicAnalytics,
    getAdvancedAnalytics,
    getRevenueAnalytics,
    exportAnalytics,
} = require("../controllers/analyticsController");

router.get("/basic", protectTherapist, getBasicAnalytics);
router.get("/advanced", protectTherapist, getAdvancedAnalytics);
router.get("/revenue", protectTherapist, getRevenueAnalytics);
router.get("/export", protectTherapist, exportAnalytics);

module.exports = router;
