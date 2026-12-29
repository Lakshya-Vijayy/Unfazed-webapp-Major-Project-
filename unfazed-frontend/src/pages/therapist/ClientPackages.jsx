import { useEffect, useState } from "react";
import axiosInstance from "../../api/axiosInstance";

function ClientPackages() {
    const [packages, setPackages] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [isSectionExpanded, setIsSectionExpanded] = useState(true);

    const [usageHistory, setUsageHistory] = useState({});
    const [historyLoading, setHistoryLoading] = useState({});
    const [historyErrors, setHistoryErrors] = useState({});
    const [expandedPackages, setExpandedPackages] = useState({});

    useEffect(() => {
        const fetchClientPackages = async () => {
            try {
                setLoading(true);
                setError("");

                const response = await axiosInstance.get(
                    "/session-packages/my-clients"
                );

                setPackages(response.data.data || []);
            } catch (err) {
                console.error("Client packages loading failed:", err);

                setError(
                    err.response?.data?.message ||
                    "Unable to load client packages."
                );
            } finally {
                setLoading(false);
            }
        };

        fetchClientPackages();
    }, []);

    const formatPrice = (amount) => {
        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 2,
        }).format((amount || 0) / 100);
    };

    const formatDate = (date) => {
        if (!date) return "Not available";

        return new Date(date).toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric",
        });
    };

    const formatDateTime = (date) => {
        if (!date) return "Not available";

        return new Date(date).toLocaleString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric",
            hour: "numeric",
            minute: "2-digit",
        });
    };

    const getStatusStyle = (status) => {
        const styles = {
            active: "bg-[#EAF7F0] text-[#287D61] border-[#B9E3CE]",
            pending: "bg-[#FFF6E5] text-[#A66B12] border-[#F5D9A8]",
            expired: "bg-[#FCE8E6] text-[#B94A48] border-[#F1C5C1]",
            exhausted: "bg-[#F1F1F1] text-[#666666] border-[#DDDDDD]",
            cancelled: "bg-[#FCE8E6] text-[#B94A48] border-[#F1C5C1]",
        };

        return styles[status] || styles.pending;
    };

    const fetchUsageHistory = async (packageId) => {
        try {
            setHistoryLoading((prev) => ({
                ...prev,
                [packageId]: true,
            }));

            setHistoryErrors((prev) => ({
                ...prev,
                [packageId]: "",
            }));

            const response = await axiosInstance.get(
                `/session-packages/${packageId}/usage-history`
            );

            setUsageHistory((prev) => ({
                ...prev,
                [packageId]: response.data.data || [],
            }));
        } catch (err) {
            console.error("Package usage history failed:", err);

            setHistoryErrors((prev) => ({
                ...prev,
                [packageId]:
                    err.response?.data?.message ||
                    "Unable to load usage history.",
            }));
        } finally {
            setHistoryLoading((prev) => ({
                ...prev,
                [packageId]: false,
            }));
        }
    };

    const toggleUsageHistory = (packageId) => {
        const isExpanded = expandedPackages[packageId];

        setExpandedPackages((prev) => ({
            ...prev,
            [packageId]: !prev[packageId],
        }));

        if (!isExpanded && usageHistory[packageId] === undefined) {
            fetchUsageHistory(packageId);
        }
    };

    return (
        <section className="bg-white border border-[#F3DCCB] rounded-2xl p-5 sm:p-6 shadow-sm">

            {/* MAIN HEADER */}
            <div className="flex items-center justify-between gap-3">

                <div>
                    <h2 className="text-xl font-bold text-[#111111]">
                        Client Packages
                    </h2>

                    <p className="text-[#777777] text-sm mt-1">
                        Track purchased packages and session usage.
                    </p>
                </div>

                <div className="flex items-center gap-3">

                    {!loading && !error && (
                        <div className="hidden sm:block bg-[#FEF2E8] border border-[#F3DCCB] rounded-xl px-4 py-2">
                            <p className="text-xs text-[#777777]">
                                Purchased packages
                            </p>

                            <p className="text-xl font-bold text-[#FF7F24] mt-1">
                                {packages.length}
                            </p>
                        </div>
                    )}

                    {/* MAIN + / - BUTTON */}
                    <button
                        type="button"
                        onClick={() =>
                            setIsSectionExpanded((prev) => !prev)
                        }
                        aria-expanded={isSectionExpanded}
                        aria-label={
                            isSectionExpanded
                                ? "Collapse client packages"
                                : "Expand client packages"
                        }
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FF7F24] text-white text-2xl font-medium hover:bg-[#111111] transition-colors duration-200"
                    >
                        {isSectionExpanded ? "−" : "+"}
                    </button>

                </div>
            </div>

            {/* COLLAPSIBLE MAIN CONTENT */}
            {isSectionExpanded && (
                <div className="mt-6 space-y-6">

                    {!loading && !error && (
                        <div className="sm:hidden bg-[#FEF2E8] border border-[#F3DCCB] rounded-xl px-4 py-3">
                            <p className="text-xs text-[#777777]">
                                Purchased packages
                            </p>

                            <p className="text-xl font-bold text-[#FF7F24] mt-1">
                                {packages.length}
                            </p>
                        </div>
                    )}

                    {/* LOADING */}
                    {loading ? (
                        <p className="text-[#777777] py-8 text-center">
                            Loading client packages...
                        </p>
                    ) : error ? (
                        <p className="text-red-600 text-sm bg-red-50 border border-red-200 rounded-xl p-4">
                            {error}
                        </p>
                    ) : packages.length === 0 ? (
                        <div className="bg-[#FEF2E8] border border-[#F3DCCB] rounded-xl p-8 text-center">
                            <p className="text-[#333333] font-medium">
                                No purchased packages yet.
                            </p>

                            <p className="text-[#888888] text-sm mt-1">
                                Packages purchased by your clients will appear here.
                            </p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">

                            {packages.map((item) => (
                                <article
                                    key={item._id}
                                    className="bg-[#FEF2E8] border border-[#F3DCCB] rounded-xl p-5 space-y-5"
                                >

                                    {/* CLIENT INFORMATION */}
                                    <div className="flex flex-col sm:flex-row sm:justify-between gap-3">

                                        <div className="min-w-0">
                                            <h3 className="text-[#111111] font-semibold text-lg">
                                                {item.client?.name || "Client"}
                                            </h3>

                                            <p className="text-[#777777] text-sm mt-1 break-all">
                                                {item.client?.email || "Email unavailable"}
                                            </p>
                                        </div>

                                        <span
                                            className={`self-start shrink-0 px-3 py-1 rounded-full border text-xs font-semibold capitalize ${getStatusStyle(item.status)}`}
                                        >
                                            {item.status}
                                        </span>

                                    </div>

                                    {/* PACKAGE INFORMATION */}
                                    <div className="border-t border-[#E8D8CC] pt-4">

                                        <p className="text-[#FF7F24] font-semibold">
                                            {item.package?.name || "Session Package"}
                                        </p>

                                        <p className="text-[#888888] text-sm mt-1">
                                            Purchased package
                                        </p>

                                    </div>

                                    {/* SESSION STATISTICS */}
                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">

                                        <div className="bg-white border border-[#E8D8CC] rounded-xl p-3">
                                            <p className="text-[#888888] text-xs">
                                                Total
                                            </p>

                                            <p className="text-[#111111] font-bold text-xl mt-1">
                                                {item.totalSessions}
                                            </p>
                                        </div>

                                        <div className="bg-white border border-[#E8D8CC] rounded-xl p-3">
                                            <p className="text-[#888888] text-xs">
                                                Booked
                                            </p>

                                            <p className="text-[#287D85] font-bold text-xl mt-1">
                                                {item.bookedSessions ?? 0}
                                            </p>
                                        </div>

                                        <div className="bg-white border border-[#E8D8CC] rounded-xl p-3">
                                            <p className="text-[#888888] text-xs">
                                                Completed
                                            </p>

                                            <p className="text-[#C47A20] font-bold text-xl mt-1">
                                                {item.usedSessions ?? 0}
                                            </p>
                                        </div>

                                        <div className="bg-white border border-[#E8D8CC] rounded-xl p-3">
                                            <p className="text-[#888888] text-xs">
                                                Remaining
                                            </p>

                                            <p className="text-[#287D61] font-bold text-xl mt-1">
                                                {item.remainingSessions ?? 0}
                                            </p>
                                        </div>

                                    </div>

                                    {/* PACKAGE AMOUNT */}
                                    <div className="flex justify-between items-center gap-3 bg-white border border-[#E8D8CC] rounded-xl p-4">

                                        <p className="text-[#777777] text-sm">
                                            Package amount
                                        </p>

                                        <p className="text-[#111111] font-semibold">
                                            {formatPrice(item.totalAmount)}
                                        </p>

                                    </div>

                                    {/* DATES */}
                                    <div className="grid grid-cols-2 gap-3 text-sm">

                                        <div>
                                            <p className="text-[#888888]">
                                                Purchase date
                                            </p>

                                            <p className="text-[#333333] mt-1 font-medium">
                                                {formatDate(item.purchaseDate)}
                                            </p>
                                        </div>

                                        <div>
                                            <p className="text-[#888888]">
                                                Expiry date
                                            </p>

                                            <p className="text-[#333333] mt-1 font-medium">
                                                {formatDate(item.expiryDate)}
                                            </p>
                                        </div>

                                    </div>

                                    {/* USAGE HISTORY */}
                                    <div className="border-t border-[#E8D8CC] pt-4">

                                        <button
                                            type="button"
                                            onClick={() =>
                                                toggleUsageHistory(item._id)
                                            }
                                            aria-expanded={
                                                !!expandedPackages[item._id]
                                            }
                                            className="w-full flex justify-between items-center text-sm font-semibold text-[#FF7F24] hover:text-[#111111] transition-colors"
                                        >
                                            <span>
                                                View Usage History
                                            </span>

                                            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white border border-[#F3DCCB] text-lg">
                                                {expandedPackages[item._id]
                                                    ? "−"
                                                    : "+"}
                                            </span>

                                        </button>

                                        {expandedPackages[item._id] && (
                                            <div className="mt-4 space-y-3">

                                                {historyLoading[item._id] ? (
                                                    <p className="text-[#777777] text-sm bg-white rounded-lg p-4">
                                                        Loading usage history...
                                                    </p>
                                                ) : historyErrors[item._id] ? (
                                                    <div className="bg-red-50 border border-red-200 rounded-lg p-4">

                                                        <p className="text-red-600 text-sm">
                                                            {historyErrors[item._id]}
                                                        </p>

                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                fetchUsageHistory(item._id)
                                                            }
                                                            className="text-sm text-[#FF7F24] font-semibold mt-2 hover:text-[#111111]"
                                                        >
                                                            Try Again
                                                        </button>

                                                    </div>
                                                ) : usageHistory[item._id]?.length === 0 ? (
                                                    <p className="text-[#777777] text-sm bg-white border border-[#E8D8CC] rounded-lg p-4">
                                                        No sessions have been used from this package yet.
                                                    </p>
                                                ) : (
                                                    usageHistory[item._id]?.map((usage) => (
                                                        <div
                                                            key={usage._id}
                                                            className="bg-white border border-[#E8D8CC] rounded-xl p-4"
                                                        >

                                                            <div className="flex justify-between items-start gap-3">

                                                                <p className="text-[#111111] font-medium text-sm">
                                                                    {usage.sessionId?.serviceName ||
                                                                        "Appointment"}
                                                                </p>

                                                                <span className="text-xs text-[#287D61] font-semibold bg-[#EAF7F0] px-2 py-1 rounded-full shrink-0">
                                                                    Session used
                                                                </span>

                                                            </div>

                                                            <p className="text-[#777777] text-sm mt-3">
                                                                Appointment:{" "}
                                                                {formatDateTime(
                                                                    usage.sessionId?.startTime
                                                                )}
                                                            </p>

                                                            <p className="text-[#777777] text-sm mt-1">
                                                                Usage recorded:{" "}
                                                                {formatDateTime(
                                                                    usage.usedAt
                                                                )}
                                                            </p>

                                                            {usage.sessionId?.status && (
                                                                <p className="text-[#777777] text-sm mt-1 capitalize">
                                                                    Status:{" "}
                                                                    {usage.sessionId.status}
                                                                </p>
                                                            )}

                                                        </div>
                                                    ))
                                                )}

                                            </div>
                                        )}

                                    </div>

                                </article>
                            ))}

                        </div>
                    )}

                </div>
            )}

        </section>
    );
}

export default ClientPackages;
