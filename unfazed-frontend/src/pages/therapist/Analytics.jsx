
import { useEffect, useState } from "react";

import {
    getBasicAnalytics,
    getAdvancedAnalytics,
    getRevenueAnalytics,
    exportAnalytics,
} from "../../api/analyticsApi";

import { getMySubscription } from "../../api/subscriptionApi";

const cardClass =
    "bg-white border border-[#F3DCCB] rounded-xl p-5 shadow-sm";

function StatCard({ label, value, description }) {
    return (
        <div className={cardClass}>
            <p className="text-sm text-[#777777]">{label}</p>

            <p className="text-3xl font-bold text-[#111111] mt-3">
                {value ?? 0}
            </p>

            {description && (
                <p className="text-xs text-[#888888] mt-2">
                    {description}
                </p>
            )}
        </div>
    );
}

function LockedFeature({ title, description }) {
    return (
        <div className="bg-[#FEF2E8] border border-[#F3DCCB] rounded-xl p-6">
            <div className="flex items-center gap-3">
                <span className="text-xl">🔒</span>

                <h3 className="text-lg font-semibold text-[#111111]">
                    {title}
                </h3>
            </div>

            <p className="text-sm text-[#777777] mt-3">
                {description}
            </p>

            <p className="text-xs text-[#FF7F24] font-semibold mt-4">
                Available with Pro and Premium plans.
            </p>
        </div>
    );
}

function Analytics() {
    const [basic, setBasic] = useState(null);
    const [advanced, setAdvanced] = useState(null);
    const [revenue, setRevenue] = useState(null);
    const [features, setFeatures] = useState(null);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [exporting, setExporting] = useState(false);
    const [exportMessage, setExportMessage] = useState("");

    const [collapsedSections, setCollapsedSections] = useState({
        sessions: false,
        clients: false,
        advanced: false,
        revenue: false,
        export: false,
    });

    const toggleSection = (section) => {
        setCollapsedSections((previous) => ({
            ...previous,
            [section]: !previous[section],
        }));
    };

    const renderCollapseButton = (section, label) => {
        const isCollapsed = collapsedSections[section];

        return (
            <button
                type="button"
                onClick={() => toggleSection(section)}
                aria-expanded={!isCollapsed}
                aria-label={`${isCollapsed ? "Expand" : "Collapse"} ${label}`}
                title={`${isCollapsed ? "Expand" : "Collapse"} ${label}`}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#FF7F24]/30 bg-[#FEF2E8] text-[#FF7F24] text-xl font-semibold hover:bg-[#FF7F24] hover:text-white transition"
            >
                {isCollapsed ? "+" : "−"}
            </button>
        );
    };

    const fetchAnalytics = async () => {
        try {
            setLoading(true);
            setError("");

            const subscriptionResponse = await getMySubscription();
            const planFeatures = subscriptionResponse.data.features;

            setFeatures(planFeatures);

            const basicResponse = await getBasicAnalytics();
            setBasic(basicResponse.data);

            if (planFeatures.advancedAnalytics) {
                const advancedResponse = await getAdvancedAnalytics();
                setAdvanced(advancedResponse.data);
            } else {
                setAdvanced(null);
            }

            if (planFeatures.revenueReports) {
                const revenueResponse = await getRevenueAnalytics();
                setRevenue(revenueResponse.data);
            } else {
                setRevenue(null);
            }
        } catch (err) {
            console.error("Analytics loading failed:", err);

            setError(
                err.response?.data?.message ||
                "Unable to load analytics."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchAnalytics();
    }, []);

    const formatCurrency = (amount) => {
        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 2,
        }).format((amount || 0) / 100);
    };

    const handleExport = async () => {
        try {
            setExporting(true);
            setExportMessage("");

            const blob = await exportAnalytics();
            const url = window.URL.createObjectURL(blob);

            const link = document.createElement("a");
            link.href = url;
            link.download = "unfazed-sessions.csv";

            document.body.appendChild(link);
            link.click();
            link.remove();

            window.URL.revokeObjectURL(url);

            setExportMessage("Session data exported successfully.");
        } catch (err) {
            console.error("Analytics export failed:", err);

            setExportMessage(
                err.response?.data?.message ||
                "Unable to export session data."
            );
        } finally {
            setExporting(false);
        }
    };

    if (loading) {
        return (
            <section className={cardClass}>
                <p className="text-[#777777] text-center py-8">
                    Loading analytics...
                </p>
            </section>
        );
    }

    if (error) {
        return (
            <section className="bg-white border border-red-200 rounded-xl p-6">
                <h2 className="text-xl font-bold text-[#111111]">
                    Analytics
                </h2>

                <p className="text-red-600 text-sm mt-3">
                    {error}
                </p>

                <button
                    type="button"
                    onClick={fetchAnalytics}
                    className="mt-4 bg-[#FF7F24] hover:bg-[#111111] text-white font-semibold px-5 py-2.5 rounded-xl transition"
                    style={{ color: "#FFFFFF" }}
                >
                    Try Again
                </button>
            </section>
        );
    }

    if (!basic || !features) return null;

    const sessions = basic.sessions;
    const clients = basic.clients;

    const monthlyData = advanced?.monthlySessions || [];

    // Find the highest monthly total for consistent bar scaling.
    const maximumMonthlySessions = Math.max(
        1,
        ...monthlyData.map((item) => Number(item.total) || 0)
    );

    return (
        <section className="space-y-6">

            {/* HEADER */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-bold text-[#111111]">
                        Analytics Dashboard
                    </h2>

                    <p className="text-sm text-[#777777] mt-1">
                        Monitor your practice performance and activity.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={fetchAnalytics}
                    className="border border-[#E8D8CC] bg-white hover:border-[#5EADB4] text-[#333333] hover:text-[#287D85] px-4 py-2.5 rounded-xl text-sm font-medium transition"
                >
                    Refresh Analytics
                </button>
            </div>

            {/* SESSION OVERVIEW */}
            <div className="bg-[#FEF2E8] border border-[#F3DCCB] rounded-xl p-4 sm:p-5 space-y-5">
                <div className="flex items-center justify-between gap-3">
                    <div>
                        <h3 className="text-lg font-semibold text-[#111111]">
                            Session Overview
                        </h3>

                        <p className="text-xs text-[#888888] mt-1">
                            Overview of your appointment activity.
                        </p>
                    </div>

                    {renderCollapseButton("sessions", "Session Overview")}
                </div>

                {!collapsedSections.sessions && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        <StatCard
                            label="Total Sessions"
                            value={sessions.total}
                        />

                        <StatCard
                            label="Completed Sessions"
                            value={sessions.completed}
                        />

                        <StatCard
                            label="Pending Sessions"
                            value={sessions.pending}
                        />

                        <StatCard
                            label="Confirmed Sessions"
                            value={sessions.confirmed}
                        />

                        <StatCard
                            label="Cancelled Sessions"
                            value={sessions.cancelled}
                        />

                        <StatCard
                            label="No-Show Sessions"
                            value={sessions.noShow}
                        />
                    </div>
                )}
            </div>

            {/* CLIENT OVERVIEW */}
            <div className="bg-[#FEF2E8] border border-[#F3DCCB] rounded-xl p-4 sm:p-5 space-y-5">
                <div className="flex items-center justify-between gap-3">
                    <div>
                        <h3 className="text-lg font-semibold text-[#111111]">
                            Client Overview
                        </h3>

                        <p className="text-xs text-[#888888] mt-1">
                            Track your client base.
                        </p>
                    </div>

                    {renderCollapseButton("clients", "Client Overview")}
                </div>

                {!collapsedSections.clients && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <StatCard
                            label="Total Clients"
                            value={clients.total}
                        />

                        <StatCard
                            label="Active Clients"
                            value={clients.active}
                        />
                    </div>
                )}
            </div>

            {/* ADVANCED ANALYTICS */}
            <div className="bg-[#FEF2E8] border border-[#F3DCCB] rounded-xl p-4 sm:p-5 space-y-5">
                <div className="flex items-center justify-between gap-3">
                    <div>
                        <h3 className="text-lg font-semibold text-[#111111]">
                            Advanced Analytics
                        </h3>

                        <p className="text-xs text-[#888888] mt-1">
                            Monthly session performance.
                        </p>
                    </div>

                    {renderCollapseButton("advanced", "Advanced Analytics")}
                </div>

                {!collapsedSections.advanced && (
                    !features.advancedAnalytics ? (
                        <LockedFeature
                            title="Monthly Session Analytics"
                            description="View monthly session activity and completed sessions throughout the year."
                        />
                    ) : (
                        <div className={cardClass}>
                            <div className="mb-6">
                                <h4 className="text-[#111111] font-semibold">
                                    Monthly Sessions - {advanced?.year}
                                </h4>

                                <p className="text-xs text-[#888888] mt-1">
                                    Compare completed sessions with total sessions.
                                </p>
                            </div>

                            {monthlyData.length === 0 ? (
                                <p className="text-sm text-[#777777] text-center py-6">
                                    No monthly session data available.
                                </p>
                            ) : (
                                <div className="space-y-5">
                                    {monthlyData.map((item) => {
                                        const total =
                                            Math.max(0, Number(item.total) || 0);

                                        const completed =
                                            Math.min(
                                                total,
                                                Math.max(
                                                    0,
                                                    Number(item.completed) || 0
                                                )
                                            );

                                        const totalWidth =
                                            (total / maximumMonthlySessions) * 100;

                                        const completedWidth =
                                            (completed / maximumMonthlySessions) * 100;

                                        return (
                                            <div key={item.month}>
                                                <div className="flex flex-col sm:flex-row sm:justify-between gap-1 text-sm mb-2">
                                                    <span className="text-[#333333] font-medium">
                                                        {new Date(
                                                            2000,
                                                            item.month - 1
                                                        ).toLocaleString("en", {
                                                            month: "long",
                                                        })}
                                                    </span>

                                                    <span className="text-[#777777]">
                                                        {completed} completed / {total} total
                                                    </span>
                                                </div>

                                                {/* TOTAL SESSION TRACK */}
                                                <div className="relative h-3 bg-[#F3DCCB] rounded-full overflow-hidden">

                                                    {/* TOTAL SESSIONS */}
                                                    <div
                                                        className="absolute inset-y-0 left-0 bg-[#F3DCCB] rounded-full"
                                                        style={{
                                                            width: `${Math.min(100, totalWidth)}%`,
                                                        }}
                                                    />

                                                    {/* COMPLETED SESSIONS */}
                                                    <div
                                                        className="absolute inset-y-0 left-0 bg-[#FF7F24] rounded-full transition-all duration-500"
                                                        style={{
                                                            width: `${Math.min(100, completedWidth)}%`,
                                                        }}
                                                    />
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}

                            <div className="flex flex-wrap gap-5 mt-6 text-xs text-[#777777]">
                                <span className="flex items-center gap-2">
                                    <span className="w-3 h-3 rounded-sm bg-[#FF7F24]" />
                                    Completed sessions
                                </span>

                                <span className="flex items-center gap-2">
                                    <span className="w-3 h-3 rounded-sm bg-[#F3DCCB] border border-[#E8CBB6]" />
                                    Total session range
                                </span>
                            </div>
                        </div>
                    )
                )}
            </div>

            {/* REVENUE REPORTS */}
            <div className="bg-[#FEF2E8] border border-[#F3DCCB] rounded-xl p-4 sm:p-5 space-y-5">
                <div className="flex items-center justify-between gap-3">
                    <div>
                        <h3 className="text-lg font-semibold text-[#111111]">
                            Revenue Reports
                        </h3>

                        <p className="text-xs text-[#888888] mt-1">
                            Review your practice revenue.
                        </p>
                    </div>

                    {renderCollapseButton("revenue", "Revenue Reports")}
                </div>

                {!collapsedSections.revenue && (
                    !features.revenueReports ? (
                        <LockedFeature
                            title="Revenue Analytics"
                            description="Track payments, refunds and net revenue from your practice."
                        />
                    ) : revenue ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                            <StatCard
                                label="Total Payments"
                                value={formatCurrency(revenue.totalPaid)}
                                description={`${revenue.paidPayments} paid payments`}
                            />

                            <StatCard
                                label="Total Refunds"
                                value={formatCurrency(revenue.totalRefunds)}
                                description={`${revenue.refundedPayments} refunded payments`}
                            />

                            <StatCard
                                label="Net Revenue"
                                value={formatCurrency(revenue.netRevenue)}
                                description="Payments after refunds"
                            />
                        </div>
                    ) : null
                )}
            </div>

            {/* DATA EXPORT */}
            <div className="bg-[#FEF2E8] border border-[#F3DCCB] rounded-xl p-4 sm:p-5 space-y-5">
                <div className="flex items-center justify-between gap-3">
                    <div>
                        <h3 className="text-lg font-semibold text-[#111111]">
                            Data Export
                        </h3>

                        <p className="text-xs text-[#888888] mt-1">
                            Download your session records.
                        </p>
                    </div>

                    {renderCollapseButton("export", "Data Export")}
                </div>

                {!collapsedSections.export && (
                    !features.dataExport ? (
                        <LockedFeature
                            title="Session Data Export"
                            description="Download your session records in CSV format for spreadsheet applications."
                        />
                    ) : (
                        <div className={`${cardClass} flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4`}>
                            <div>
                                <h4 className="text-[#111111] font-semibold">
                                    Export Session Records
                                </h4>

                                <p className="text-sm text-[#777777] mt-1">
                                    Download your session data as a CSV file.
                                </p>

                                {exportMessage && (
                                    <p className={`text-xs mt-3 ${
                                        exportMessage.includes("successfully")
                                            ? "text-[#287D61]"
                                            : "text-red-600"
                                    }`}>
                                        {exportMessage}
                                    </p>
                                )}
                            </div>

                            <button
                                type="button"
                                onClick={handleExport}
                                disabled={exporting}
                                className="bg-[#FF7F24] hover:bg-[#111111] disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold px-5 py-3 rounded-xl transition duration-200"
                                style={{ color: "#FFFFFF" }}
                            >
                                {exporting ? "Exporting..." : "Download CSV"}
                            </button>
                        </div>
                    )
                )}
            </div>
        </section>
    );
}

export default Analytics;
