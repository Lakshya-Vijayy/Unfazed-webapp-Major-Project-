
const mongoose = require("mongoose");

const Session = require("../models/Session");
const Client = require("../models/Client");
const Payment = require("../models/Payment");

const {
    canAccess,
    getTherapistPlan,
} = require("../services/entitlementService");

const getBasicAnalytics = async (req, res) => {
    try {
        const therapistId = req.user.id;

        const [
            totalSessions,
            completedSessions,
            pendingSessions,
            confirmedSessions,
            cancelledSessions,
            noShowSessions,
            totalClients,
            activeClients,
        ] = await Promise.all([
            Session.countDocuments({ therapistId }),
            Session.countDocuments({ therapistId, status: "completed" }),
            Session.countDocuments({ therapistId, status: "pending" }),
            Session.countDocuments({ therapistId, status: "confirmed" }),
            Session.countDocuments({ therapistId, status: "cancelled" }),
            Session.countDocuments({ therapistId, status: "no-show" }),
            Client.countDocuments({
                therapistId,
                isArchived: { $ne: true },
            }),
            Client.countDocuments({
                therapistId,
                status: "active",
                isArchived: { $ne: true },
            }),
        ]);

        return res.status(200).json({
            success: true,
            data: {
                sessions: {
                    total: totalSessions,
                    completed: completedSessions,
                    pending: pendingSessions,
                    confirmed: confirmedSessions,
                    cancelled: cancelledSessions,
                    noShow: noShowSessions,
                },
                clients: {
                    total: totalClients,
                    active: activeClients,
                },
            },
        });
    } catch (error) {
        console.error("Basic analytics error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch basic analytics",
        });
    }
};

const getAdvancedAnalytics = async (req, res) => {
    try {
        const therapistId = req.user.id;

        const allowed = await canAccess(
            therapistId,
            "advancedAnalytics"
        );

        if (!allowed) {
            return res.status(403).json({
                success: false,
                code: "FEATURE_NOT_AVAILABLE",
                message: "Advanced analytics requires a Pro or Premium subscription.",
            });
        }

        const { therapist } = await getTherapistPlan(therapistId);
        const timezone = therapist.timezone || "Asia/Kolkata";

        const now = new Date();
        const currentYear = Number(
            new Intl.DateTimeFormat("en-US", {
                timeZone: timezone,
                year: "numeric",
            }).format(now)
        );

        const start = new Date(Date.UTC(currentYear, 0, 1));
        const end = new Date(Date.UTC(currentYear + 1, 0, 1));

        const monthlySessions = await Session.aggregate([
            {
                $match: {
                    therapistId: new mongoose.Types.ObjectId(therapistId),
                    startTime: { $gte: start, $lt: end },
                },
            },
            {
                $group: {
                    _id: {
                        $month: {
                            date: "$startTime",
                            timezone,
                        },
                    },
                    total: { $sum: 1 },
                    completed: {
                        $sum: {
                            $cond: [
                                { $eq: ["$status", "completed"] },
                                1,
                                0,
                            ],
                        },
                    },
                },
            },
            { $sort: { _id: 1 } },
        ]);

        const monthlyData = Array.from(
            { length: 12 },
            (_, index) => {
                const month = index + 1;
                const found = monthlySessions.find(
                    (item) => item._id === month
                );

                return {
                    month,
                    total: found?.total || 0,
                    completed: found?.completed || 0,
                };
            }
        );

        return res.status(200).json({
            success: true,
            data: {
                year: currentYear,
                monthlySessions: monthlyData,
            },
        });
    } catch (error) {
        console.error("Advanced analytics error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch advanced analytics",
        });
    }
};

const getRevenueAnalytics = async (req, res) => {
    try {
        const therapistId = req.user.id;

        const allowed = await canAccess(
            therapistId,
            "revenueReports"
        );

        if (!allowed) {
            return res.status(403).json({
                success: false,
                code: "FEATURE_NOT_AVAILABLE",
                message: "Revenue reports require a Pro or Premium subscription.",
            });
        }

        const payments = await Payment.aggregate([
            {
                $match: {
                    therapistId: new mongoose.Types.ObjectId(therapistId),
                    status: { $in: ["paid", "refunded"] },
                },
            },
            {
                $group: {
                    _id: "$status",
                    totalAmount: { $sum: "$amount" },
                    totalRefunds: { $sum: "$refundAmount" },
                    count: { $sum: 1 },
                },
            },
        ]);

        const paid = payments.find((item) => item._id === "paid");
        const refunded = payments.find(
            (item) => item._id === "refunded"
        );

        const totalPaid = paid?.totalAmount || 0;
        const totalRefunds =
            payments.reduce(
                (sum, item) => sum + item.totalRefunds,
                0
            );

        return res.status(200).json({
            success: true,
            data: {
                currency: "INR",
                totalPaid,
                totalRefunds,
                netRevenue: totalPaid - totalRefunds,
                paidPayments: paid?.count || 0,
                refundedPayments: refunded?.count || 0,
            },
        });
    } catch (error) {
        console.error("Revenue analytics error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch revenue analytics",
        });
    }
};

const exportAnalytics = async (req, res) => {
    try {
        const therapistId = req.user.id;

        const allowed = await canAccess(
            therapistId,
            "dataExport"
        );

        if (!allowed) {
            return res.status(403).json({
                success: false,
                code: "FEATURE_NOT_AVAILABLE",
                message: "Data export requires a Pro or Premium subscription.",
            });
        }

        const sessions = await Session.find({ therapistId })
            .select(
                "serviceName duration price startTime endTime status sessionType createdAt"
            )
            .sort({ startTime: -1 })
            .lean();

        const csvEscape = (value) => {
            const text = value == null ? "" : String(value);
            return `"${text.replace(/"/g, '""')}"`;
        };

        const headers = [
            "Service",
            "Duration",
            "Price",
            "Start Time",
            "End Time",
            "Status",
            "Session Type",
        ];

        const rows = sessions.map((session) => [
            session.serviceName,
            session.duration,
            session.price,
            session.startTime?.toISOString(),
            session.endTime?.toISOString(),
            session.status,
            session.sessionType,
        ]);

        const csv = [
            headers,
            ...rows,
        ]
            .map((row) => row.map(csvEscape).join(","))
            .join("\n");

        res.setHeader("Content-Type", "text/csv; charset=utf-8");
        res.setHeader(
            "Content-Disposition",
            'attachment; filename="unfazed-sessions.csv"'
        );

        return res.status(200).send("\uFEFF" + csv);
    } catch (error) {
        console.error("Analytics export error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to export analytics",
        });
    }
};

module.exports = {
    getBasicAnalytics,
    getAdvancedAnalytics,
    getRevenueAnalytics,
    exportAnalytics,
};
