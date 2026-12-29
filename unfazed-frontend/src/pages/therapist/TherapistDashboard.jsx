import { useEffect, useState } from "react";
import axiosInstance from "../../api/axiosInstance";
import {
    getMySubscription,
    createSubscriptionOrder,
    verifySubscriptionPayment,
    downloadSubscriptionInvoice,
} from "../../api/subscriptionApi";

import ScheduleOverrides from "../scheduling/ScheduleOverrides";
import Appointments from "../scheduling/Appointments";
import CreateAppointment from "../scheduling/CreateAppointment";
import AppointmentCalendar from "../scheduling/AppointmentCalendar";
import AvailabilitySettings from "../scheduling/AvailabilitySettings";
import Clients from "./Clients";
import Services from "./Services";
import SessionPackages from "./SessionPackages";
import ClientPackages from "./ClientPackages";
import Analytics from "./Analytics";
import NotificationBell from "../../components/notifications/NotificationBell";
import SpecializationSelector from "../../components/SpecializationSelector";

const inputClass =
    "w-full bg-white border border-[#E8D8CC] rounded-xl p-3 text-[#111111] outline-none focus:border-[#5EADB4] focus:ring-2 focus:ring-[#5EADB4]/20 transition";

const primaryButton =
    "bg-[#FF7F24] hover:bg-[#111111] text-white font-semibold px-5 py-3 rounded-xl transition disabled:opacity-50 disabled:cursor-not-allowed";

const usageItems = [
    { key: "activeClients", label: "Active Clients" },
    { key: "monthlySessions", label: "Monthly Sessions" },
    { key: "services", label: "Active Services" },
    { key: "sessionPackages", label: "Active Session Packages" },
];

const cardClass =
    "bg-white border border-[#F0E3D9] rounded-2xl p-5 shadow-sm";

function DashboardSection({ title, description, children }) {
    const [expanded, setExpanded] = useState(false);

    return (
        <section className="bg-white border border-[#F0E3D9] rounded-2xl shadow-sm overflow-hidden">
            <button
                type="button"
                onClick={() => setExpanded((previous) => !previous)}
                aria-expanded={expanded}
                className="w-full flex items-center justify-between gap-4 p-5 sm:p-6 text-left hover:bg-[#FEF2E8]/60 transition"
            >
                <div>
                    <h2 className="text-lg sm:text-xl font-bold text-[#111111]">
                        {title}
                    </h2>
                    <p className="text-sm text-[#77716D] mt-1">
                        {description}
                    </p>
                </div>

                <span className="w-9 h-9 shrink-0 rounded-full bg-[#FEF2E8] border border-[#FF7F24]/30 text-[#FF7F24] flex items-center justify-center text-2xl font-medium">
                    {expanded ? "−" : "+"}
                </span>
            </button>

            {expanded && (
                <div className="border-t border-[#F0E3D9] p-4 sm:p-6 space-y-5">
                    {children}
                </div>
            )}
        </section>
    );
}

function SubscriptionSection() {
    const [subscription, setSubscription] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [paymentLoading, setPaymentLoading] = useState(false);
    const [invoiceLoading, setInvoiceLoading] = useState(false);
    const [paymentMessage, setPaymentMessage] = useState("");

    const fetchSubscription = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await getMySubscription();
            setSubscription(response.data);
        } catch (err) {
            console.error("Subscription loading failed:", err);
            setError(
                err.response?.data?.message ||
                "Unable to load subscription information."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchSubscription();
    }, []);

    const formatPrice = (price) =>
        new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 0,
        }).format(price || 0);

    const formatDate = (date) => {
        if (!date) return "Not available";

        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) {
            return "Not available";
        }

        return parsedDate.toLocaleString("en-IN", {
            day: "2-digit",
            month: "long",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
            hour12: true,
            timeZone: "Asia/Kolkata",
        });
    };

    const getUsagePercentage = (used, limit) => {
        if (limit === null || !limit || limit <= 0) return 0;
        return Math.min((used / limit) * 100, 100);
    };

    const loadRazorpayScript = () => {
        return new Promise((resolve) => {
            if (window.Razorpay) {
                resolve(true);
                return;
            }

            const existingScript = document.querySelector(
                'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
            );

            if (existingScript) {
                existingScript.addEventListener("load", () => resolve(true), {
                    once: true,
                });

                existingScript.addEventListener("error", () => resolve(false), {
                    once: true,
                });

                return;
            }

            const script = document.createElement("script");
            script.src = "https://checkout.razorpay.com/v1/checkout.js";
            script.async = true;
            script.onload = () => resolve(true);
            script.onerror = () => resolve(false);

            document.body.appendChild(script);
        });
    };

    const handleDownloadInvoice = async (paymentId) => {
        if (!paymentId) {
            setError(
                "Invoice payment reference is unavailable. Please refresh your subscription."
            );
            return;
        }

        try {
            setInvoiceLoading(true);
            setError("");
            setPaymentMessage("");

            await downloadSubscriptionInvoice(paymentId);
            setPaymentMessage("Subscription invoice downloaded successfully!");
        } catch (err) {
            console.error("Subscription invoice download failed:", err);
            setError(
                err.response?.data?.message ||
                "Unable to download your subscription invoice. Please try again."
            );
        } finally {
            setInvoiceLoading(false);
        }
    };

    const handleUpgrade = async (plan) => {
        const planNames = {
            pro: "Pro",
            premium: "Premium",
        };

        const planPrices = {
            pro: 799,
            premium: 1699,
        };

        const selectedPlanName = planNames[plan];
        if (!selectedPlanName) return;

        const confirmed = window.confirm(
            `Upgrade to ${selectedPlanName} for ${formatPrice(planPrices[plan])}/month?\n\nYour current subscription will be replaced immediately. Any remaining days will not be carried forward. Your new plan becomes active once payment is verified.`
        );

        if (!confirmed) return;

        try {
            setPaymentLoading(true);
            setPaymentMessage("");
            setError("");

            const scriptLoaded = await loadRazorpayScript();

            if (!scriptLoaded) {
                throw new Error(
                    "Unable to load Razorpay checkout. Please check your internet connection and try again."
                );
            }

            const orderResponse = await createSubscriptionOrder(plan);
            const order = orderResponse.data;

            if (!order?.orderId || !order?.keyId || !order?.paymentRecordId) {
                throw new Error(
                    "Invalid payment order received from the server."
                );
            }

            const options = {
                key: order.keyId,
                amount: order.amount,
                currency: order.currency,
                name: "UNFAZED",
                description: `${order.planName} Therapist Subscription`,
                order_id: order.orderId,
                theme: {
                    color: "#FF7F24",
                },

                handler: async (paymentResponse) => {
                    try {
                        setPaymentMessage(
                            "Payment received. Verifying your subscription..."
                        );

                        await verifySubscriptionPayment(paymentResponse);
                        await fetchSubscription();

                        setPaymentMessage(
                            `${selectedPlanName} subscription activated successfully!`
                        );
                    } catch (verificationError) {
                        console.error(
                            "Subscription verification failed:",
                            verificationError
                        );

                        setPaymentMessage("");
                        setError(
                            verificationError.response?.data?.message ||
                            "Payment was received, but verification failed. Please refresh your subscription or contact support before attempting another payment."
                        );
                    } finally {
                        setPaymentLoading(false);
                    }
                },

                modal: {
                    ondismiss: () => {
                        setPaymentLoading(false);
                        setPaymentMessage("");
                    },
                },
            };

            const razorpay = new window.Razorpay(options);

            razorpay.on("payment.failed", (response) => {
                console.error("Subscription payment failed:", response.error);

                setPaymentLoading(false);
                setPaymentMessage("");
                setError(
                    response.error?.description ||
                    "Payment failed. Your current subscription has not been changed."
                );
            });

            razorpay.open();
        } catch (err) {
            console.error("Subscription upgrade failed:", err);
            setPaymentLoading(false);

            setError(
                err.response?.data?.message ||
                err.message ||
                "Unable to start subscription payment."
            );
        }
    };

    if (loading) {
        return (
            <section className={cardClass}>
                <p className="text-[#77716D]">
                    Loading subscription information...
                </p>
            </section>
        );
    }

    if (error && !subscription) {
        return (
            <section className={cardClass}>
                <h2 className="text-xl font-bold text-[#111111]">
                    Subscription & Usage
                </h2>

                <p className="text-red-600 text-sm mt-3">{error}</p>

                <button
                    type="button"
                    onClick={fetchSubscription}
                    className={`${primaryButton} mt-4`}
                >
                    Try Again
                </button>
            </section>
        );
    }

    if (!subscription) return null;

    const {
        tier,
        planName,
        price,
        limits,
        features,
        usage,
        payment,
    } = subscription;

    const isPaidPlan = tier !== "free";

    return (
        <section className={`${cardClass} space-y-6`}>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <p className="text-[#FF7F24] text-xs font-bold tracking-wider">
                        YOUR PLAN
                    </p>
                    <h2 className="text-2xl font-bold text-[#111111] mt-2">
                        Subscription & Usage
                    </h2>
                    <p className="text-[#77716D] text-sm mt-1">
                        Track your plan limits, payment and subscription validity.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={fetchSubscription}
                    disabled={paymentLoading || invoiceLoading}
                    className="border border-[#5EADB4] text-[#287E85] hover:bg-[#BCE2EA]/40 px-4 py-2 rounded-xl text-sm transition disabled:opacity-50"
                >
                    Refresh Usage
                </button>
            </div>

            {error && (
                <div className="bg-red-50 border border-red-200 rounded-xl p-4">
                    <p className="text-red-600 text-sm">{error}</p>
                </div>
            )}

            {paymentMessage && (
                <div className="bg-[#BCE2EA]/40 border border-[#5EADB4]/40 rounded-xl p-4">
                    <p className="text-[#287E85] text-sm">{paymentMessage}</p>
                </div>
            )}

            <div className="bg-gradient-to-r from-[#FEF2E8] to-white border border-[#FF7F24]/30 rounded-2xl p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <p className="text-[#77716D] text-sm">
                            Current Subscription
                        </p>
                        <h3 className="text-2xl font-bold text-[#FF7F24] mt-1">
                            {planName}
                        </h3>
                    </div>

                    <span className="uppercase text-xs font-bold tracking-wider bg-[#FAA21E]/15 text-[#A75A08] border border-[#FAA21E]/40 px-3 py-2 rounded-full">
                        {tier}
                    </span>
                </div>

                <div className="mt-5">
                    <p className="text-3xl font-bold text-[#111111]">
                        {formatPrice(price)}
                        <span className="text-sm font-normal text-[#77716D]">
                            {" "}/ month
                        </span>
                    </p>
                </div>
            </div>

            {isPaidPlan && (
                <div className="bg-[#FEF2E8]/50 border border-[#F0E3D9] rounded-2xl p-5">
                    <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                        <div>
                            <h3 className="text-lg font-semibold text-[#111111]">
                                Payment & Subscription Details
                            </h3>
                            <p className="text-[#77716D] text-sm mt-1">
                                Your latest successful subscription payment.
                            </p>
                        </div>

                        <span className="text-xs font-semibold text-[#287E85] bg-[#BCE2EA]/40 border border-[#5EADB4]/40 px-3 py-2 rounded-full">
                            {payment ? "PAID" : "DETAILS UNAVAILABLE"}
                        </span>
                    </div>

                    {payment ? (
                        <>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                {[
                                    {
                                        label: "Amount Paid",
                                        value: formatPrice(payment.amount / 100),
                                    },
                                    {
                                        label: "Payment Date",
                                        value: formatDate(payment.paidAt),
                                    },
                                    {
                                        label: "Subscription Started",
                                        value: formatDate(payment.subscriptionStartDate),
                                    },
                                    {
                                        label: "Subscription Expires",
                                        value: formatDate(payment.subscriptionEndDate),
                                    },
                                    {
                                        label: "Payment ID",
                                        value: payment.razorpayPaymentId || "Not available",
                                    },
                                ].map((item) => (
                                    <div
                                        key={item.label}
                                        className="bg-white border border-[#F0E3D9] rounded-xl p-4"
                                    >
                                        <p className="text-xs text-[#8B817A] uppercase tracking-wide">
                                            {item.label}
                                        </p>
                                        <p className="text-sm text-[#111111] font-medium mt-2 break-all">
                                            {item.value}
                                        </p>
                                    </div>
                                ))}
                            </div>

                            <div className="mt-5">
                                <button
                                    type="button"
                                    onClick={() =>
                                        handleDownloadInvoice(payment.paymentId)
                                    }
                                    disabled={invoiceLoading || !payment.paymentId}
                                    className={primaryButton}
                                >
                                    {invoiceLoading
                                        ? "Generating Invoice..."
                                        : "↓ Download Invoice (PDF)"}
                                </button>

                                {!payment.paymentId && (
                                    <p className="text-xs text-[#A75A08] mt-2">
                                        Invoice reference is unavailable. Refresh your subscription details.
                                    </p>
                                )}
                            </div>
                        </>
                    ) : (
                        <p className="text-sm text-[#77716D]">
                            Payment details could not be found. Try refreshing your subscription.
                        </p>
                    )}
                </div>
            )}

            <div>
                <h3 className="text-lg font-semibold text-[#111111] mb-4">
                    Available Upgrades
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {tier !== "premium" && (
                        <>
                            {tier === "free" && (
                                <div className="bg-[#FEF2E8]/50 border border-[#F0E3D9] rounded-xl p-5">
                                    <h4 className="text-xl font-bold text-[#111111]">
                                        Pro
                                    </h4>
                                    <p className="text-2xl font-bold text-[#FF7F24] mt-3">
                                        ₹799
                                        <span className="text-sm text-[#77716D] font-normal">
                                            {" "}/ month
                                        </span>
                                    </p>
                                    <p className="text-sm text-[#77716D] mt-3">
                                        Up to 20 active clients, unlimited monthly sessions and advanced analytics.
                                    </p>
                                    <button
                                        type="button"
                                        onClick={() => handleUpgrade("pro")}
                                        disabled={paymentLoading}
                                        className={`w-full mt-5 ${primaryButton}`}
                                    >
                                        {paymentLoading ? "Processing..." : "Upgrade to Pro"}
                                    </button>
                                </div>
                            )}

                            <div className="bg-white border border-[#FAA21E]/50 rounded-xl p-5">
                                <h4 className="text-xl font-bold text-[#111111]">
                                    Premium
                                </h4>
                                <p className="text-2xl font-bold text-[#FF7F24] mt-3">
                                    ₹1,699
                                    <span className="text-sm text-[#77716D] font-normal">
                                        {" "}/ month
                                    </span>
                                </p>
                                <p className="text-sm text-[#77716D] mt-3">
                                    Up to 50 active clients, unlimited services, session packages and advanced analytics.
                                </p>
                                <button
                                    type="button"
                                    onClick={() => handleUpgrade("premium")}
                                    disabled={paymentLoading}
                                    className={`w-full mt-5 ${primaryButton}`}
                                >
                                    {paymentLoading ? "Processing..." : "Upgrade to Premium"}
                                </button>
                            </div>
                        </>
                    )}

                    {tier === "premium" && (
                        <p className="text-[#287E85] text-sm bg-[#BCE2EA]/30 border border-[#5EADB4]/30 rounded-xl p-4 md:col-span-2">
                            You are already using the highest available subscription plan.
                        </p>
                    )}
                </div>

                <p className="text-xs text-[#8B817A] mt-4">
                    Paid subscriptions are valid for 30 days. They do not automatically renew.
                </p>
            </div>

            <div>
                <h3 className="text-lg font-semibold text-[#111111] mb-4">
                    Resource Usage
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {usageItems.map((item) => {
                        const used = usage[item.key] ?? 0;
                        const limit = limits[item.key];
                        const unlimited = limit === null;
                        const percentage = getUsagePercentage(used, limit);
                        const reached = !unlimited && used >= limit;

                        return (
                            <div
                                key={item.key}
                                className="bg-[#FEF2E8]/50 border border-[#F0E3D9] rounded-xl p-4"
                            >
                                <div className="flex justify-between items-start gap-3">
                                    <p className="text-[#55504C] text-sm">
                                        {item.label}
                                    </p>
                                    <span className="text-[#111111] font-semibold text-sm">
                                        {used} / {unlimited ? "Unlimited" : limit}
                                    </span>
                                </div>

                                {!unlimited && (
                                    <div className="w-full bg-[#F0E3D9] rounded-full h-2 mt-4 overflow-hidden">
                                        <div
                                            className={`h-2 rounded-full transition-all ${
                                                reached ? "bg-red-500" : "bg-[#FF7F24]"
                                            }`}
                                            style={{ width: `${percentage}%` }}
                                        />
                                    </div>
                                )}

                                <p className={`text-xs mt-3 ${
                                    reached ? "text-red-600" : "text-[#77716D]"
                                }`}>
                                    {unlimited
                                        ? "No usage limit"
                                        : reached
                                            ? "Limit reached"
                                            : `${Math.max(limit - used, 0)} remaining`}
                                </p>
                            </div>
                        );
                    })}
                </div>
            </div>

            <div>
                <h3 className="text-lg font-semibold text-[#111111] mb-4">
                    Plan Features
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {[
                        { key: "basicAnalytics", label: "Basic Analytics" },
                        { key: "advancedAnalytics", label: "Advanced Analytics" },
                        { key: "revenueReports", label: "Revenue Reports" },
                        { key: "dataExport", label: "Data Export" },
                    ].map((feature) => (
                        <div
                            key={feature.key}
                            className="flex items-center justify-between bg-[#FEF2E8]/50 border border-[#F0E3D9] rounded-xl p-3"
                        >
                            <span className="text-sm text-[#55504C]">
                                {feature.label}
                            </span>
                            <span className={`text-xs font-semibold ${
                                features[feature.key]
                                    ? "text-[#287E85]"
                                    : "text-[#8B817A]"
                            }`}>
                                {features[feature.key] ? "Included" : "Not Included"}
                            </span>
                        </div>
                    ))}
                </div>
            </div>

            <p className="text-xs text-[#8B817A]">
                Usage is calculated from your current subscription tier and database records.
            </p>
        </section>
    );
}

function TherapistDashboard() {
    const [status, setStatus] = useState("Checking connection...");
    const [profile, setProfile] = useState(null);

    const [formData, setFormData] = useState({
        name: "",
        bio: "",
        gender: "Other",
        specializations: [],
        languages: "",
    });

    const [loadingProfile, setLoadingProfile] = useState(true);
    const [editingProfile, setEditingProfile] = useState(false);
    const [savingProfile, setSavingProfile] = useState(false);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    useEffect(() => {
        const initializeDashboard = async () => {
            try {
                const healthResponse = await axiosInstance.get("/health");
                setStatus(healthResponse.data.message);
            } catch (err) {
                console.error("Backend connection failed:", err);
                setStatus("Backend connection failed!");
            }

            try {
                const response = await axiosInstance.get("/therapists/me");
                const therapist = response.data.data;

                setProfile(therapist);

                setFormData({
                    name: therapist.name || "",
                    bio: therapist.bio || "",
                    gender: therapist.gender || "Other",
                    specializations: Array.isArray(therapist.specializations)
                        ? therapist.specializations
                        : [],
                    languages: (therapist.languages || []).join(", "),
                });
            } catch (err) {
                console.error("Profile loading failed:", err);
                setError("Unable to load your therapist profile.");
            } finally {
                setLoadingProfile(false);
            }
        };

        initializeDashboard();
    }, []);

    const handleChange = (event) => {
        const { name, value } = event.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value,
        }));
    };

    const handleEdit = () => {
        setFormData({
            name: profile.name || "",
            bio: profile.bio || "",
            gender: profile.gender || "Other",
            specializations: Array.isArray(profile.specializations)
                ? profile.specializations
                : [],
            languages: (profile.languages || []).join(", "),
        });

        setEditingProfile(true);
        setError("");
        setSuccess("");
    };

    const handleCancel = () => {
        setEditingProfile(false);
        setError("");
        setSuccess("");

        setFormData({
            name: profile.name || "",
            bio: profile.bio || "",
            gender: profile.gender || "Other",
            specializations: Array.isArray(profile.specializations)
                ? profile.specializations
                : [],
            languages: (profile.languages || []).join(", "),
        });
    };

    const handleSaveProfile = async (event) => {
        event.preventDefault();

        if (!formData.name.trim()) {
            setError("Full name is required.");
            return;
        }

        if (!["Male", "Female", "Other"].includes(formData.gender)) {
            setError("Please select a valid gender.");
            return;
        }

        if (formData.specializations.length === 0) {
            setError("Please select at least one specialization.");
            return;
        }

        try {
            setSavingProfile(true);
            setError("");
            setSuccess("");

            const payload = {
                name: formData.name.trim(),
                bio: formData.bio.trim(),
                gender: formData.gender,
                specializations: formData.specializations,
                languages: formData.languages
                    .split(",")
                    .map((item) => item.trim())
                    .filter(Boolean),
            };

            const response = await axiosInstance.put(
                "/therapists/me",
                payload
            );

            const updatedProfile = response.data.data;

            setProfile(updatedProfile);

            setFormData({
                name: updatedProfile.name || "",
                bio: updatedProfile.bio || "",
                gender: updatedProfile.gender || "Other",
                specializations: Array.isArray(updatedProfile.specializations)
                    ? updatedProfile.specializations
                    : [],
                languages: (updatedProfile.languages || []).join(", "),
            });

            setEditingProfile(false);
            setSuccess("Profile updated successfully!");
        } catch (err) {
            console.error("Profile update failed:", err);
            setError(
                err.response?.data?.message ||
                "Unable to update your profile."
            );
        } finally {
            setSavingProfile(false);
        }
    };

    return (
        <main className="min-h-screen bg-[#FFFFFF] text-[#111111]">
            <header className="border-b border-[#F0E3D9] bg-white">
                <div className="max-w-7xl mx-auto px-5 sm:px-6 py-5 flex items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-bold text-[#FF7F24]">
                            UNFAZED
                        </h1>
                        <p className="text-[#77716D] text-sm mt-1">
                            Therapist Practice Management
                        </p>
                    </div>

                    <div className="flex items-center gap-3">
                        <div className="hidden sm:block text-right">
                            <p className="text-xs text-[#8B817A]">
                                Backend status
                            </p>
                            <p className={`text-sm ${
                                status === "Backend connection failed!"
                                    ? "text-red-600"
                                    : "text-[#287E85]"
                            }`}>
                                {status}
                            </p>
                        </div>
                        <NotificationBell role="therapist" />
                    </div>
                </div>
            </header>

            <div className="max-w-7xl mx-auto p-5 sm:p-6 space-y-5">
                <section className="bg-gradient-to-r from-[#FEF2E8] via-white to-[#BCE2EA]/40 border border-[#F0E3D9] rounded-2xl p-6 sm:p-8">
                    <p className="text-[#FF7F24] text-sm font-bold tracking-wide">
                        THERAPIST DASHBOARD
                    </p>

                    <h2 className="text-2xl sm:text-3xl font-bold mt-3 text-[#111111]">
                        Welcome back{profile?.name ? `, ${profile.name}` : ""}
                    </h2>

                    <p className="text-[#625B55] mt-2 max-w-2xl">
                        Manage your practice, clients, appointments, services
                        and session packages from one place.
                    </p>

                    <div className="mt-5 flex flex-wrap items-center gap-3">
                        <span className="inline-flex items-center gap-2 bg-white border border-[#F0E3D9] rounded-full px-3 py-2 text-xs text-[#55504C]">
                            <span className={`w-2 h-2 rounded-full ${
                                status === "Backend connection failed!"
                                    ? "bg-red-500"
                                    : "bg-[#5EADB4]"
                            }`} />
                            {status}
                        </span>

                        {profile?.slug && (
                            <span className="bg-white border border-[#F0E3D9] rounded-full px-3 py-2 text-xs text-[#55504C]">
                                Profile: {profile.slug}
                            </span>
                        )}
                    </div>
                </section>

                <DashboardSection
                    title="Subscription & Usage"
                    description="View your current plan, payment details, limits and upgrades."
                >
                    <SubscriptionSection />
                </DashboardSection>

                <DashboardSection
                    title="Analytics"
                    description="Review your practice performance and reports."
                >
                    <Analytics />
                </DashboardSection>

                <DashboardSection
                    title="My Profile"
                    description="Manage your professional information."
                >
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                        <div>
                            <h3 className="text-lg font-bold text-[#111111]">
                                Professional Information
                            </h3>
                            <p className="text-[#77716D] text-sm mt-1">
                                Update your profile details and specializations.
                            </p>
                        </div>

                        {!editingProfile && (
                            <button
                                type="button"
                                onClick={handleEdit}
                                disabled={loadingProfile || !profile}
                                className={primaryButton}
                            >
                                Edit Profile
                            </button>
                        )}
                    </div>

                    {loadingProfile ? (
                        <p className="text-[#77716D] py-4">
                            Loading your profile...
                        </p>
                    ) : !profile ? (
                        <p className="text-red-600 bg-red-50 border border-red-200 rounded-xl p-4">
                            Profile information is unavailable.
                        </p>
                    ) : editingProfile ? (
                        <form onSubmit={handleSaveProfile} className="space-y-5">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                <div>
                                    <label className="block text-sm text-[#55504C] mb-2">
                                        Full Name
                                    </label>
                                    <input
                                        type="text"
                                        name="name"
                                        value={formData.name}
                                        onChange={handleChange}
                                        required
                                        minLength={2}
                                        className={inputClass}
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm text-[#55504C] mb-2">
                                        Email Address
                                    </label>
                                    <input
                                        type="email"
                                        value={profile.email || ""}
                                        readOnly
                                        className={`${inputClass} bg-[#F5F1ED] text-[#8B817A] cursor-not-allowed`}
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm text-[#55504C] mb-2">
                                        Gender
                                    </label>
                                    <select
                                        name="gender"
                                        value={formData.gender}
                                        onChange={handleChange}
                                        required
                                        className={inputClass}
                                    >
                                        <option value="Male">Male</option>
                                        <option value="Female">Female</option>
                                        <option value="Other">Other</option>
                                    </select>
                                    <p className="text-xs text-[#8B817A] mt-2">
                                        Used to display your default profile avatar.
                                    </p>
                                </div>

                                <div>
                                    <label className="block text-sm text-[#55504C] mb-2">
                                        Public Profile Slug
                                    </label>
                                    <input
                                        type="text"
                                        value={profile.slug || ""}
                                        readOnly
                                        className={`${inputClass} bg-[#F5F1ED] text-[#8B817A] cursor-not-allowed`}
                                    />
                                    <p className="text-[#8B817A] text-xs mt-2">
                                        Your public booking URL uses this slug.
                                    </p>
                                </div>

                                <div className="md:col-span-2">
                                    <label className="block text-sm text-[#55504C] mb-2">
                                        Professional Bio
                                    </label>
                                    <textarea
                                        name="bio"
                                        value={formData.bio}
                                        onChange={handleChange}
                                        rows={5}
                                        maxLength={3000}
                                        placeholder="Introduce yourself and your professional approach..."
                                        className={`${inputClass} resize-y`}
                                    />
                                </div>

                                <div className="md:col-span-2">
                                    <SpecializationSelector
                                        value={formData.specializations}
                                        onChange={(specializations) =>
                                            setFormData((previous) => ({
                                                ...previous,
                                                specializations,
                                            }))
                                        }
                                        disabled={savingProfile}
                                    />
                                </div>

                                <div className="md:col-span-2">
                                    <label className="block text-sm text-[#55504C] mb-2">
                                        Languages
                                    </label>
                                    <input
                                        type="text"
                                        name="languages"
                                        value={formData.languages}
                                        onChange={handleChange}
                                        placeholder="English, Hindi"
                                        className={inputClass}
                                    />
                                    <p className="text-[#8B817A] text-xs mt-2">
                                        Separate multiple languages with commas.
                                    </p>
                                </div>
                            </div>

                            <div className="flex flex-wrap gap-3 pt-2">
                                <button
                                    type="submit"
                                    disabled={savingProfile}
                                    className={primaryButton}
                                >
                                    {savingProfile ? "Saving..." : "Save Changes"}
                                </button>

                                <button
                                    type="button"
                                    onClick={handleCancel}
                                    disabled={savingProfile}
                                    className="bg-white hover:bg-[#FEF2E8] border border-[#E8D8CC] text-[#111111] font-semibold px-6 py-3 rounded-xl transition"
                                >
                                    Cancel
                                </button>
                            </div>
                        </form>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            <div className="bg-[#FEF2E8]/50 border border-[#F0E3D9] rounded-xl p-4">
                                <p className="text-[#8B817A] text-xs uppercase tracking-wide">
                                    Full Name
                                </p>
                                <p className="text-[#111111] mt-2 font-medium">
                                    {profile.name || "Not added"}
                                </p>
                            </div>

                            <div className="bg-[#FEF2E8]/50 border border-[#F0E3D9] rounded-xl p-4">
                                <p className="text-[#8B817A] text-xs uppercase tracking-wide">
                                    Email
                                </p>
                                <p className="text-[#55504C] mt-2 break-all">
                                    {profile.email || "Not available"}
                                </p>
                            </div>

                            <div className="bg-[#FEF2E8]/50 border border-[#F0E3D9] rounded-xl p-4">
                                <p className="text-[#8B817A] text-xs uppercase tracking-wide">
                                    Gender
                                </p>
                                <p className="text-[#55504C] mt-2">
                                    {profile.gender || "Other"}
                                </p>
                            </div>

                            <div className="bg-[#FEF2E8]/50 border border-[#F0E3D9] rounded-xl p-4">
                                <p className="text-[#8B817A] text-xs uppercase tracking-wide">
                                    Public Profile Slug
                                </p>
                                <p className="text-[#55504C] mt-2">
                                    {profile.slug || "Not available"}
                                </p>
                            </div>

                            <div className="bg-[#FEF2E8]/50 border border-[#F0E3D9] rounded-xl p-4">
                                <p className="text-[#8B817A] text-xs uppercase tracking-wide">
                                    Languages
                                </p>
                                <p className="text-[#55504C] mt-2">
                                    {profile.languages?.length
                                        ? profile.languages.join(", ")
                                        : "Not added yet"}
                                </p>
                            </div>

                            <div className="md:col-span-2 bg-[#FEF2E8]/50 border border-[#F0E3D9] rounded-xl p-4">
                                <p className="text-[#8B817A] text-xs uppercase tracking-wide">
                                    Professional Bio
                                </p>
                                <p className="text-[#55504C] mt-2 whitespace-pre-wrap">
                                    {profile.bio || "No bio added yet."}
                                </p>
                            </div>

                            <div className="md:col-span-2 bg-[#FEF2E8]/50 border border-[#F0E3D9] rounded-xl p-4">
                                <p className="text-[#8B817A] text-xs uppercase tracking-wide">
                                    Specializations
                                </p>
                                <div className="flex flex-wrap gap-2 mt-3">
                                    {profile.specializations?.length ? (
                                        profile.specializations.map((tag) => (
                                            <span
                                                key={tag}
                                                className="bg-[#BCE2EA]/40 border border-[#5EADB4]/40 text-[#287E85] rounded-full px-3 py-2 text-sm"
                                            >
                                                {tag}
                                            </span>
                                        ))
                                    ) : (
                                        <p className="text-[#77716D]">
                                            Not added yet
                                        </p>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}

                    {error && (
                        <p className="text-red-600 text-sm mt-5 bg-red-50 border border-red-200 rounded-xl p-3">
                            {error}
                        </p>
                    )}

                    {success && (
                        <p className="text-[#287E85] text-sm mt-5 bg-[#BCE2EA]/40 border border-[#5EADB4]/30 rounded-xl p-3">
                            {success}
                        </p>
                    )}
                </DashboardSection>

                <DashboardSection
                    title="Package Management"
                    description="Create packages and track packages purchased by clients."
                >
                    <SessionPackages />
                    <ClientPackages />
                </DashboardSection>

                <DashboardSection
                    title="Client Management"
                    description="View and manage your clients."
                >
                    <Clients />
                </DashboardSection>

                <DashboardSection
                    title="Services"
                    description="Manage the services available for booking."
                >
                    <Services />
                </DashboardSection>

                <DashboardSection
                    title="Availability and Schedule"
                    description="Set your weekly availability and manage schedule overrides."
                >
                    <AvailabilitySettings />
                    <ScheduleOverrides />
                </DashboardSection>

                <DashboardSection
                    title="Appointment Management"
                    description="Create appointments, manage session statuses and view your calendar."
                >
                    <CreateAppointment />
                    <Appointments />
                    <AppointmentCalendar />
                </DashboardSection>
            </div>
        </main>
    );
}

export default TherapistDashboard;
