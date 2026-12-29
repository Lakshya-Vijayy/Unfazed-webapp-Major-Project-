import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import clientAxiosInstance from "../../api/clientAxiosInstance";
import NotificationBell from "../../components/notifications/NotificationBell";

function ClientDashboard() {
    const navigate = useNavigate();

    const [client, setClient] = useState(null);
    const [appointments, setAppointments] = useState([]);
    const [clientPackages, setClientPackages] = useState([]);
    const [savedPackages, setSavedPackages] = useState([]);
    const [intakeStatus, setIntakeStatus] = useState({});
    const [invoices, setInvoices] = useState([]);
    const [sharedSessionNotes, setSharedSessionNotes] = useState({});

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [savedPackageError, setSavedPackageError] = useState("");
    const [invoiceError, setInvoiceError] = useState("");
    const [removingPackageId, setRemovingPackageId] = useState(null);
    const [downloadingInvoiceId, setDownloadingInvoiceId] = useState(null);
    const [processingPackageId, setProcessingPackageId] = useState(null);

    const [appointmentDateFilter, setAppointmentDateFilter] = useState("");
    const [appointmentDateText, setAppointmentDateText] = useState("");
    const [appointmentDateError, setAppointmentDateError] = useState("");

    const [invoiceDateFilter, setInvoiceDateFilter] = useState("");
    const [invoiceDateText, setInvoiceDateText] = useState("");
    const [invoiceDateError, setInvoiceDateError] = useState("");

    // All sections are collapsed by default.
    const [expandedSections, setExpandedSections] = useState({
        overview: false,
        therapists: false,
        invoices: false,
        savedPackages: false,
        packages: false,
        intake: false,
        appointments: false,
        upcoming: false,
        completed: false,
        previous: false,
        upcomingPackage: false,
        upcomingRegular: false,
        completedPackage: false,
        completedRegular: false,
        previousPackage: false,
        previousRegular: false,
    });

    const [selectedCancellationAppointment, setSelectedCancellationAppointment] =
        useState(null);
    const [cancellationPreview, setCancellationPreview] = useState(null);
    const [loadingCancellationPreview, setLoadingCancellationPreview] =
        useState(false);
    const [confirmingCancellation, setConfirmingCancellation] = useState(false);
    const [cancellationError, setCancellationError] = useState("");
    const [cancellationSuccess, setCancellationSuccess] = useState("");

    const toggleSection = (section) => {
        setExpandedSections((previous) => ({
            ...previous,
            [section]: !previous[section],
        }));
    };

    const fetchAppointments = async () => {
        const response = await clientAxiosInstance.get(
            "/sessions/client-appointments"
        );

        const fetchedAppointments = response.data.data || [];
        setAppointments(fetchedAppointments);

        return fetchedAppointments;
    };

    const fetchClientPackages = async () => {
        const response = await clientAxiosInstance.get(
            "/client/profile/packages"
        );

        setClientPackages(response.data.data || []);
    };

    useEffect(() => {
        const fetchDashboard = async () => {
            try {
                const [
                    profileResponse,
                    appointmentsResponse,
                    packagesResponse,
                    savedPackagesResponse,
                    invoicesResponse,
                ] = await Promise.all([
                    clientAxiosInstance.get("/client/profile/me"),
                    clientAxiosInstance.get("/sessions/client-appointments"),
                    clientAxiosInstance.get("/client/profile/packages"),
                    clientAxiosInstance.get("/client/profile/saved-packages"),
                    clientAxiosInstance.get("/payments/my-invoices"),
                ]);

                setClient(profileResponse.data.data);

                const fetchedAppointments =
                    appointmentsResponse.data.data || [];

                setAppointments(fetchedAppointments);
                setClientPackages(packagesResponse.data.data || []);
                setSavedPackages(savedPackagesResponse.data.data || []);
                setInvoices(invoicesResponse.data.invoices || []);

                const notesResults = await Promise.all(
                    fetchedAppointments.map(async (appointment) => {
                        try {
                            const response = await clientAxiosInstance.get(
                                `/client/profile/sessions/${appointment._id}/notes`
                            );

                            return [
                                appointment._id,
                                response.data.data || [],
                            ];
                        } catch (err) {
                            console.error(
                                `Unable to load notes for session ${appointment._id}:`,
                                err
                            );

                            return [appointment._id, []];
                        }
                    })
                );

                setSharedSessionNotes(Object.fromEntries(notesResults));

                const therapistIds = [
                    ...new Set(
                        fetchedAppointments
                            .map((appointment) => appointment.therapistId?._id)
                            .filter(Boolean)
                    ),
                ];

                const intakeResults = await Promise.all(
                    therapistIds.map(async (therapistId) => {
                        try {
                            const response = await clientAxiosInstance.get(
                                `/client/profile/intake/${therapistId}`
                            );

                            const intake = response.data.data || {};

                            const completed = Object.values(intake).some(
                                (value) =>
                                    typeof value === "string" &&
                                    value.trim().length > 0
                            );

                            return [therapistId, completed];
                        } catch {
                            return [therapistId, false];
                        }
                    })
                );

                setIntakeStatus(Object.fromEntries(intakeResults));
            } catch (err) {
                console.error("Dashboard loading error:", err);

                setError(
                    err.response?.data?.message ||
                    "Unable to load your dashboard."
                );
            } finally {
                setLoading(false);
            }
        };

        fetchDashboard();
    }, []);

    const handleLogout = () => {
        localStorage.removeItem("clientToken");
        navigate("/login", { replace: true });
    };

    const handleOpenChat = (therapist) => {
        const therapistId = therapist?.id;
        const clientId = therapist?.clientId;

        if (!therapistId || !clientId) {
            setError(
                "Chat information is unavailable for this therapist. Please refresh your dashboard."
            );
            return;
        }

        navigate(`/client/chat/${therapistId}/${clientId}`);
    };

    const handlePayNow = (appointment) => {
        if (appointment.status !== "pending") return;

        navigate("/booking/confirm", {
            state: {
                existingAppointment: appointment,
                client,
            },
        });
    };

    const handleBookWithPackage = (item) => {
        const therapist = item.therapistId;

        const isEligible =
            item.status === "active" &&
            item.remainingSessions > 0 &&
            new Date(item.expiryDate) > new Date();

        if (!isEligible) return;

        if (!therapist?._id) {
            setError(
                "Therapist booking information is unavailable. Please refresh your dashboard."
            );
            return;
        }

        navigate("/package-booking", {
            state: {
                packageBooking: {
                    clientPackageId: item._id,
                    packageName: item.packageId?.name || "Session Package",
                    therapistId: therapist._id,
                    therapistName: therapist.name || "Therapist",
                    therapistSlug: therapist.slug || "",
                },
            },
        });
    };

    const handlePendingPackagePayNow = (item) => {
        if (item.status !== "pending" || processingPackageId !== null) {
            return;
        }

        const packageDetails = item.packageId;
        const therapist = item.therapistId;

        if (!packageDetails?._id || !therapist?._id) {
            setSavedPackageError(
                "Package or therapist information is unavailable. Please refresh your dashboard."
            );
            return;
        }

        setProcessingPackageId(item._id);

        const packagePurchase = {
            packageId: packageDetails._id,
            packageName: packageDetails.name || "Session Package",
            therapistId: therapist._id,
            therapistName: therapist.name || "Therapist",
            totalSessions: item.totalSessions || packageDetails.totalSessions,
            totalPrice: item.totalAmount || packageDetails.totalPrice,
            pricePerSession: packageDetails.pricePerSession,
            validityDays: item.validityDays || packageDetails.validityDays,
        };

        navigate("/package/checkout", {
            state: {
                packagePurchase,
                existingClientPackageId: item._id,
            },
        });
    };

    const handleSavedPackagePayNow = (savedItem) => {
        const item = savedItem.packageId;
        const therapist = savedItem.therapistId;

        if (!item || !therapist || !item.isActive) {
            setSavedPackageError(
                "This package is no longer available. Please remove it."
            );
            return;
        }

        const packagePurchase = {
            packageId: item._id,
            packageName: item.name,
            therapistId: therapist._id,
            therapistName: therapist.name,
            totalSessions: item.totalSessions,
            totalPrice: item.totalPrice,
            pricePerSession: item.pricePerSession,
            validityDays: item.validityDays,
        };

        navigate("/package/checkout", {
            state: {
                packagePurchase,
                savedPackageId: savedItem._id,
            },
        });
    };

    const handleRemoveSavedPackage = async (savedPackageId) => {
        try {
            setRemovingPackageId(savedPackageId);
            setSavedPackageError("");

            await clientAxiosInstance.delete(
                `/client/profile/saved-packages/${savedPackageId}`
            );

            setSavedPackages((previous) =>
                previous.filter((item) => item._id !== savedPackageId)
            );
        } catch (err) {
            console.error("Remove saved package error:", err);

            setSavedPackageError(
                err.response?.data?.message ||
                "Unable to remove saved package."
            );
        } finally {
            setRemovingPackageId(null);
        }
    };

    const handleDownloadInvoice = async (paymentId, invoiceNumber) => {
        try {
            setDownloadingInvoiceId(paymentId);
            setInvoiceError("");

            const response = await clientAxiosInstance.get(
                `/payments/invoice/${paymentId}`,
                {
                    responseType: "blob",
                }
            );

            const pdfBlob = new Blob([response.data], {
                type: "application/pdf",
            });

            const downloadUrl = window.URL.createObjectURL(pdfBlob);

            const link = document.createElement("a");
            link.href = downloadUrl;
            link.download = `${invoiceNumber || "Unfazed-Receipt"}.pdf`;

            document.body.appendChild(link);
            link.click();

            document.body.removeChild(link);
            window.URL.revokeObjectURL(downloadUrl);
        } catch (err) {
            console.error("Invoice download error:", err);

            setInvoiceError(
                "Unable to download this receipt. Please try again."
            );
        } finally {
            setDownloadingInvoiceId(null);
        }
    };

    const handleOpenCancellation = async (appointment) => {
        try {
            setLoadingCancellationPreview(true);
            setCancellationError("");
            setCancellationSuccess("");
            setSelectedCancellationAppointment(appointment);
            setCancellationPreview(null);

            const response = await clientAxiosInstance.get(
                `/sessions/client-appointments/${appointment._id}/cancellation-preview`
            );

            const preview =
                response.data.data ||
                response.data.preview ||
                response.data;

            setCancellationPreview(preview);
        } catch (err) {
            console.error("Cancellation preview error:", err);

            setCancellationError(
                err.response?.data?.message ||
                "Unable to load the cancellation details. Please try again."
            );

            setSelectedCancellationAppointment(null);
        } finally {
            setLoadingCancellationPreview(false);
        }
    };

    const handleCloseCancellation = () => {
        if (confirmingCancellation) return;

        setSelectedCancellationAppointment(null);
        setCancellationPreview(null);
        setCancellationError("");
    };

    const handleConfirmCancellation = async () => {
        if (
            !selectedCancellationAppointment ||
            !cancellationPreview ||
            confirmingCancellation
        ) {
            return;
        }

        try {
            setConfirmingCancellation(true);
            setCancellationError("");

            const sessionId = selectedCancellationAppointment._id;

            const response = await clientAxiosInstance.patch(
                `/sessions/client-appointments/${sessionId}/cancel`
            );

            const result = response.data.data || response.data;

            setAppointments((previous) =>
                previous.map((appointment) =>
                    appointment._id === sessionId
                        ? { ...appointment, status: "cancelled" }
                        : appointment
                )
            );

            if (selectedCancellationAppointment.clientPackageId) {
                try {
                    await fetchClientPackages();
                } catch (refreshError) {
                    console.error("Package refresh error:", refreshError);
                }
            }

            const refundStatus =
                result.refundStatus ||
                result.payment?.refundStatus ||
                "";

            let successMessage = "Your appointment has been cancelled.";

            if (selectedCancellationAppointment.clientPackageId) {
                successMessage +=
                    " Your package session credit has been restored.";
            } else if (
                result.refundAmount > 0 ||
                cancellationPreview.refundAmount > 0
            ) {
                successMessage +=
                    " Your refund request has been submitted.";

                if (refundStatus) {
                    successMessage += ` Refund status: ${refundStatus}.`;
                }
            }

            setCancellationSuccess(successMessage);

            setSelectedCancellationAppointment(null);
            setCancellationPreview(null);

            await fetchAppointments();
        } catch (err) {
            console.error("Appointment cancellation error:", err);

            setCancellationError(
                err.response?.data?.message ||
                "Unable to cancel this appointment. Please try again."
            );
        } finally {
            setConfirmingCancellation(false);
        }
    };

    const formatDate = (date) => {
        if (!date) return "Not available";

        return new Date(date).toLocaleDateString("en-IN", {
            day: "numeric",
            month: "long",
            year: "numeric",
            timeZone: "Asia/Kolkata",
        });
    };

    const formatTime = (date) => {
        if (!date) return "Not available";

        return new Date(date).toLocaleTimeString("en-IN", {
            hour: "numeric",
            minute: "2-digit",
            hour12: true,
            timeZone: "Asia/Kolkata",
        });
    };

    const formatAmount = (amount) => {
        return `₹${(Number(amount || 0) / 100).toLocaleString("en-IN", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        })}`;
    };

    const getIndiaDateKey = (date) => {
        if (!date) return "";

        const parts = new Intl.DateTimeFormat("en-CA", {
            timeZone: "Asia/Kolkata",
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
        }).formatToParts(new Date(date));

        const year = parts.find((part) => part.type === "year")?.value;
        const month = parts.find((part) => part.type === "month")?.value;
        const day = parts.find((part) => part.type === "day")?.value;

        return `${year}-${month}-${day}`;
    };

    const parseManualDate = (value) => {
        const trimmed = value.trim();

        if (!trimmed) {
            return { valid: true, date: "" };
        }

        const match = trimmed.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);

        if (!match) {
            return {
                valid: false,
                date: "",
                message: "Enter the date in DD/MM/YYYY format.",
            };
        }

        const day = Number(match[1]);
        const month = Number(match[2]);
        const year = Number(match[3]);

        const date = new Date(Date.UTC(year, month - 1, day));

        const isValid =
            date.getUTCFullYear() === year &&
            date.getUTCMonth() === month - 1 &&
            date.getUTCDate() === day;

        if (!isValid) {
            return {
                valid: false,
                date: "",
                message: "Please enter a valid calendar date.",
            };
        }

        return {
            valid: true,
            date: `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`,
        };
    };

    const handleAppointmentManualDate = (value) => {
        setAppointmentDateText(value);

        const parsed = parseManualDate(value);

        if (!parsed.valid) {
            setAppointmentDateError(parsed.message);
            setAppointmentDateFilter("");
            return;
        }

        setAppointmentDateError("");
        setAppointmentDateFilter(parsed.date);
    };

    const handleInvoiceManualDate = (value) => {
        setInvoiceDateText(value);

        const parsed = parseManualDate(value);

        if (!parsed.valid) {
            setInvoiceDateError(parsed.message);
            setInvoiceDateFilter("");
            return;
        }

        setInvoiceDateError("");
        setInvoiceDateFilter(parsed.date);
    };

    const handleAppointmentCalendarDate = (value) => {
        setAppointmentDateFilter(value);
        setAppointmentDateText(
            value
                ? `${value.slice(8, 10)}/${value.slice(5, 7)}/${value.slice(0, 4)}`
                : ""
        );
        setAppointmentDateError("");
    };

    const handleInvoiceCalendarDate = (value) => {
        setInvoiceDateFilter(value);
        setInvoiceDateText(
            value
                ? `${value.slice(8, 10)}/${value.slice(5, 7)}/${value.slice(0, 4)}`
                : ""
        );
        setInvoiceDateError("");
    };

    const clearAppointmentFilter = () => {
        setAppointmentDateFilter("");
        setAppointmentDateText("");
        setAppointmentDateError("");
    };

    const clearInvoiceFilter = () => {
        setInvoiceDateFilter("");
        setInvoiceDateText("");
        setInvoiceDateError("");
    };

    const now = new Date();

    const filteredAppointments = appointments.filter((appointment) => {
        if (!appointmentDateFilter) return true;

        return getIndiaDateKey(appointment.startTime) === appointmentDateFilter;
    });

    const filteredInvoices = invoices.filter((invoice) => {
        if (!invoiceDateFilter) return true;

        return getIndiaDateKey(invoice.paymentDate) === invoiceDateFilter;
    });

    const completedAppointments = filteredAppointments.filter(
        (appointment) => appointment.status === "completed"
    );

    const upcomingAppointments = filteredAppointments.filter(
        (appointment) =>
            new Date(appointment.startTime) >= now &&
            !["completed", "cancelled", "no-show"].includes(appointment.status)
    );

    const previousAppointments = filteredAppointments.filter(
        (appointment) =>
            appointment.status !== "completed" &&
            (
                new Date(appointment.startTime) < now ||
                ["cancelled", "no-show"].includes(appointment.status)
            )
    );

    const getAppointmentGroups = (appointmentList) => ({
        packageAppointments: appointmentList.filter(
            (appointment) => Boolean(appointment.clientPackageId)
        ),
        regularAppointments: appointmentList.filter(
            (appointment) => !appointment.clientPackageId
        ),
    });

    const upcomingGroups = getAppointmentGroups(upcomingAppointments);
    const previousGroups = getAppointmentGroups(previousAppointments);
    const completedGroups = getAppointmentGroups(completedAppointments);

    const therapistMap = new Map();

    appointments.forEach((appointment) => {
        const therapistId = appointment.therapistId?._id;

        if (!therapistId) return;

        const clientId =
            appointment.clientId?._id ||
            appointment.clientId ||
            null;

        const existingTherapist = therapistMap.get(therapistId);

        if (!existingTherapist) {
            therapistMap.set(therapistId, {
                id: therapistId,
                name: appointment.therapistId.name || "Therapist",
                clientId,
            });
        } else if (!existingTherapist.clientId && clientId) {
            existingTherapist.clientId = clientId;
        }
    });

    const therapistList = [...therapistMap.values()];

    const getStatusStyle = (status) => {
        switch (status) {
            case "confirmed":
                return "bg-[#5EADB4]/15 text-[#287D85]";
            case "pending":
                return "bg-[#FAA21E]/15 text-[#A56600]";
            case "completed":
                return "bg-[#BCE2EA]/60 text-[#236B75]";
            case "cancelled":
            case "no-show":
                return "bg-red-100 text-red-700";
            default:
                return "bg-gray-100 text-gray-600";
        }
    };

    const renderSectionHeader = (
        title,
        sectionKey,
        description = "",
        count = null
    ) => {
        const isExpanded = expandedSections[sectionKey];

        return (
            <button
                type="button"
                onClick={() => toggleSection(sectionKey)}
                aria-expanded={Boolean(isExpanded)}
                className="w-full flex items-center justify-between gap-4 text-left group"
            >
                <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-3">
                        <h2 className="text-xl md:text-2xl font-bold text-[#111111]">
                            {title}
                        </h2>

                        {count !== null && (
                            <span className="bg-[#FEF2E8] text-[#D96718] px-3 py-1 rounded-full text-xs font-bold">
                                {count}
                            </span>
                        )}
                    </div>

                    {description && (
                        <p className="text-[#777777] text-sm mt-1">
                            {description}
                        </p>
                    )}
                </div>

                <span className="w-9 h-9 shrink-0 rounded-full border border-[#E8DCD2] flex items-center justify-center text-[#D96718] group-hover:bg-[#FEF2E8] transition text-xl">
                    {isExpanded ? "−" : "+"}
                </span>
            </button>
        );
    };

    const renderAppointmentCard = (
        appointment,
        showPayment = false,
        showCancel = false
    ) => {
        const packageName =
            appointment.clientPackageId?.packageId?.name ||
            appointment.clientPackageId?.package?.name ||
            "Session Package";

        const isPackageBooking = Boolean(appointment.clientPackageId);
        const notes = sharedSessionNotes[appointment._id] || [];

        return (
            <article
                key={appointment._id}
                className="bg-white border border-[#E8DCD2] rounded-xl p-5 hover:border-[#FFB27F] transition"
            >
                <div className="flex justify-between items-start gap-3">
                    <div className="min-w-0">
                        <h4 className="font-bold text-[#111111] text-lg">
                            {appointment.serviceName ||
                                appointment.serviceId?.name ||
                                "Appointment"}
                        </h4>

                        <p className="text-[#D96718] text-sm font-semibold mt-1">
                            {appointment.therapistId?.name || "Therapist"}
                        </p>
                    </div>

                    <span
                        className={`shrink-0 px-3 py-1 rounded-full text-xs font-semibold capitalize ${getStatusStyle(appointment.status)}`}
                    >
                        {appointment.status}
                    </span>
                </div>

                <div className="grid grid-cols-2 gap-4 mt-5 py-4 border-y border-[#F0E7E0]">
                    <div>
                        <p className="text-xs text-[#888888]">Date</p>
                        <p className="text-sm font-semibold mt-1">
                            {formatDate(appointment.startTime)}
                        </p>
                    </div>

                    <div>
                        <p className="text-xs text-[#888888]">Time</p>
                        <p className="text-sm font-semibold mt-1">
                            {formatTime(appointment.startTime)}
                        </p>
                    </div>

                    <div>
                        <p className="text-xs text-[#888888]">Duration</p>
                        <p className="text-sm font-semibold mt-1">
                            {appointment.duration || 0} minutes
                        </p>
                    </div>

                    <div>
                        <p className="text-xs text-[#888888]">Amount</p>
                        <p className="text-sm font-bold text-[#D96718] mt-1">
                            {formatAmount(appointment.price || 0)}
                        </p>
                    </div>
                </div>

                <div className="mt-4">
                    <span
                        className={`inline-flex px-3 py-1 rounded-full text-xs font-semibold ${
                            isPackageBooking
                                ? "bg-[#FEF2E8] text-[#B85C16]"
                                : "bg-[#BCE2EA]/50 text-[#287D85]"
                        }`}
                    >
                        {isPackageBooking
                            ? `Package: ${packageName}`
                            : "Regular Appointment"}
                    </span>
                </div>

                <div className="flex flex-wrap gap-2 mt-5">
                    {showPayment && appointment.status === "pending" && (
                        <button
                            type="button"
                            onClick={() => handlePayNow(appointment)}
                            className="flex-1 bg-[#FF7F24] hover:bg-[#111111] text-white font-semibold px-4 py-2.5 rounded-lg transition"
                            style={{ color: "#FFFFFF" }}
                        >
                            Pay Now
                        </button>
                    )}

                    {showCancel &&
                        ["pending", "confirmed"].includes(appointment.status) && (
                            <button
                                type="button"
                                onClick={() => handleOpenCancellation(appointment)}
                                disabled={loadingCancellationPreview}
                                className="flex-1 border border-red-200 text-red-600 hover:bg-red-50 disabled:opacity-50 font-semibold px-4 py-2.5 rounded-lg transition"
                            >
                                Cancel Appointment
                            </button>
                        )}
                </div>

                {notes.length > 0 && (
                    <div className="mt-5 pt-4 border-t border-[#E8DCD2]">
                        <h5 className="text-[#287D85] font-semibold text-sm mb-3">
                            Notes Shared by Your Therapist
                        </h5>

                        <div className="space-y-3">
                            {notes.map((note) => (
                                <div
                                    key={note._id}
                                    className="bg-[#FEF2E8] rounded-lg p-4"
                                >
                                    <p className="text-[#333333] text-sm whitespace-pre-wrap">
                                        {note.content}
                                    </p>

                                    <p className="text-[#888888] text-xs mt-3">
                                        Shared on {formatDate(note.createdAt)}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </article>
        );
    };

    const renderAppointmentGroup = (
        title,
        appointmentList,
        type,
        sectionKey,
        showPayment = false,
        showCancel = false
    ) => {
        const isPackageGroup = type === "package";
        const isExpanded = expandedSections[sectionKey];

        return (
            <div className="border border-[#E8DCD2] rounded-xl overflow-hidden">
                <button
                    type="button"
                    onClick={() => toggleSection(sectionKey)}
                    aria-expanded={Boolean(isExpanded)}
                    className="w-full flex items-center justify-between gap-3 bg-[#FEF2E8] px-4 py-4 text-left hover:bg-[#FCE9D9] transition"
                >
                    <div className="flex items-center gap-3">
                        <span
                            className={`w-2 h-2 rounded-full ${
                                isPackageGroup ? "bg-[#FF7F24]" : "bg-[#5EADB4]"
                            }`}
                        />

                        <span className="font-bold text-[#222222]">
                            {title}
                        </span>

                        <span className="text-xs text-[#777777]">
                            ({appointmentList.length})
                        </span>
                    </div>

                    <span className="text-[#D96718] text-xl">
                        {isExpanded ? "−" : "+"}
                    </span>
                </button>

                {isExpanded && (
                    <div className="p-4">
                        {appointmentList.length === 0 ? (
                            <p className="text-[#777777] text-sm py-2">
                                No {isPackageGroup ? "package" : "regular"} appointments in this section.
                            </p>
                        ) : (
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                                {appointmentList.map((appointment) =>
                                    renderAppointmentCard(
                                        appointment,
                                        showPayment,
                                        showCancel
                                    )
                                )}
                            </div>
                        )}
                    </div>
                )}
            </div>
        );
    };

    const renderDateFilter = ({
        title,
        date,
        text,
        error: dateError,
        onCalendarChange,
        onTextChange,
        onClear,
        resultCount,
        resultLabel,
    }) => (
        <div className="bg-[#FEF2E8] border border-[#E8DCD2] rounded-xl p-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
                <h3 className="font-bold text-[#222222]">{title}</h3>

                <span className="text-xs text-[#777777]">
                    Calendar or manual entry
                </span>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
                <input
                    type="date"
                    value={date}
                    onChange={(event) =>
                        onCalendarChange(event.target.value)
                    }
                    className="w-full sm:w-auto bg-white border border-[#E8DCD2] rounded-lg px-4 py-3 text-sm text-[#111111] focus:outline-none focus:border-[#5EADB4] focus:ring-2 focus:ring-[#5EADB4]/20"
                    aria-label={`Select ${title.toLowerCase()} using calendar`}
                />

                <input
                    type="text"
                    value={text}
                    onChange={(event) => onTextChange(event.target.value)}
                    placeholder="DD/MM/YYYY"
                    maxLength={10}
                    inputMode="numeric"
                    className="w-full sm:w-48 bg-white border border-[#E8DCD2] rounded-lg px-4 py-3 text-sm text-[#111111] placeholder:text-[#999999] focus:outline-none focus:border-[#5EADB4] focus:ring-2 focus:ring-[#5EADB4]/20"
                    aria-label={`Enter ${title.toLowerCase()} manually`}
                />

                {(date || text) && (
                    <button
                        type="button"
                        onClick={onClear}
                        className="border border-[#E8DCD2] bg-white hover:bg-[#FEF2E8] px-5 py-3 rounded-lg text-sm font-semibold transition"
                    >
                        Clear
                    </button>
                )}
            </div>

            <p className="text-xs text-[#777777] mt-3">
                Enter the date in DD/MM/YYYY format.
            </p>

            {dateError && (
                <p className="text-red-600 text-xs mt-2">{dateError}</p>
            )}

            {date && (
                <p className="text-[#287D85] text-sm font-medium mt-3">
                    {formatDate(`${date}T00:00:00`)} · {resultCount} matching {resultLabel}
                </p>
            )}
        </div>
    );

    if (loading) {
        return (
            <main className="min-h-screen bg-[#FFFCF9] flex items-center justify-center">
                <div className="text-center">
                    <div className="w-10 h-10 border-4 border-[#FF7F24]/20 border-t-[#FF7F24] rounded-full animate-spin mx-auto mb-4" />
                    <p className="text-[#D96718] font-semibold">
                        Loading your dashboard...
                    </p>
                </div>
            </main>
        );
    }

    if (error) {
        return (
            <main className="min-h-screen bg-[#FFFCF9] flex items-center justify-center p-6">
                <div className="bg-white border border-[#E8DCD2] rounded-2xl p-8 text-center max-w-md shadow-sm">
                    <h2 className="text-xl font-bold text-red-600">
                        Dashboard unavailable
                    </h2>

                    <p className="text-[#666666] mt-3">{error}</p>

                    <button
                        onClick={handleLogout}
                        className="mt-6 bg-[#FF7F24] hover:bg-[#111111] text-white px-6 py-3 rounded-lg font-semibold transition"
                        style={{ color: "#FFFFFF" }}
                    >
                        Back to Login
                    </button>
                </div>
            </main>
        );
    }

    const isPackageCancellation = Boolean(
        selectedCancellationAppointment?.clientPackageId
    );

    const previewRefundAmount = Number(
        cancellationPreview?.refundAmount || 0
    );

    const previewCancellationFee = Number(
        cancellationPreview?.cancellationFee ||
        cancellationPreview?.cancellationFeeAmount ||
        0
    );

    const previewPaymentAmount = Number(
        cancellationPreview?.paymentAmount ||
        cancellationPreview?.amount ||
        0
    );

    const previewRefundPercentage =
        cancellationPreview?.refundPercentage;

    const activePackageCount = clientPackages.filter(
        (item) => item.status === "active"
    ).length;

    return (
        <main className="min-h-screen bg-[#FFFCF9] text-[#111111]">
            <div className="max-w-7xl mx-auto px-5 md:px-8 pt-5 flex justify-end">
                <NotificationBell role="client" />
            </div>

            <div className="max-w-7xl mx-auto px-5 md:px-8 py-8 md:py-10 space-y-7">
                <section className="relative overflow-hidden bg-gradient-to-r from-[#FEF2E8] to-[#FFF9F4] border border-[#F2D8C4] rounded-2xl p-7 md:p-10">
                    <div className="absolute -right-12 -top-20 w-64 h-64 rounded-full bg-[#FF7F24]/10" />
                    <div className="absolute right-32 -bottom-24 w-48 h-48 rounded-full bg-[#FAA21E]/10" />

                    <div className="relative max-w-2xl">
                        <span className="inline-flex bg-white text-[#D96718] px-3 py-1.5 rounded-full text-xs font-bold tracking-widest">
                            CLIENT DASHBOARD
                        </span>

                        <h1 className="text-3xl md:text-4xl font-extrabold mt-5 leading-tight">
                            Welcome back, {client?.name || "Client"}.
                        </h1>

                        <p className="text-[#666666] mt-3 leading-relaxed">
                            Your personal space to manage appointments, keep track of sessions, and stay connected with your therapists.
                        </p>

                        <Link
                            to="/find-therapists"
                            className="inline-flex items-center gap-2 mt-6 bg-[#FF7F24] hover:bg-[#111111] text-white font-semibold px-6 py-3 rounded-lg transition"
                            style={{ color: "#FFFFFF" }}
                        >
                            Explore Therapists <span>→</span>
                        </Link>
                    </div>
                </section>

                {cancellationSuccess && (
                    <div className="bg-[#5EADB4]/15 border border-[#5EADB4]/40 rounded-xl p-4 flex justify-between items-start gap-4">
                        <p className="text-[#287D85] text-sm font-medium">
                            {cancellationSuccess}
                        </p>

                        <button
                            type="button"
                            onClick={() => setCancellationSuccess("")}
                            className="text-[#287D85] hover:text-[#111111]"
                            aria-label="Dismiss message"
                        >
                            ✕
                        </button>
                    </div>
                )}

                {cancellationError && !selectedCancellationAppointment && (
                    <div className="bg-red-50 border border-red-200 rounded-xl p-4">
                        <p className="text-red-600 text-sm">
                            {cancellationError}
                        </p>
                    </div>
                )}

                <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                    <div className="bg-white border border-[#E8DCD2] rounded-xl p-5 shadow-sm">
                        <div className="flex justify-between items-center">
                            <p className="text-sm text-[#777777] font-medium">
                                Total Appointments
                            </p>
                            <span className="text-2xl">📅</span>
                        </div>

                        <p className="text-3xl font-extrabold mt-3">
                            {appointments.length}
                        </p>

                        <p className="text-xs text-[#777777] mt-2">
                            {upcomingAppointments.length} upcoming
                        </p>
                    </div>

                    <div className="bg-white border border-[#E8DCD2] rounded-xl p-5 shadow-sm">
                        <div className="flex justify-between items-center">
                            <p className="text-sm text-[#777777] font-medium">
                                Active Packages
                            </p>
                            <span className="text-2xl">🎟️</span>
                        </div>

                        <p className="text-3xl font-extrabold text-[#D96718] mt-3">
                            {activePackageCount}
                        </p>

                        <p className="text-xs text-[#777777] mt-2">
                            Purchased session packages
                        </p>
                    </div>

                    <div className="bg-white border border-[#E8DCD2] rounded-xl p-5 shadow-sm">
                        <div className="flex justify-between items-center">
                            <p className="text-sm text-[#777777] font-medium">
                                Completed Sessions
                            </p>
                            <span className="text-2xl">✓</span>
                        </div>

                        <p className="text-3xl font-extrabold text-[#287D85] mt-3">
                            {completedAppointments.length}
                        </p>

                        <p className="text-xs text-[#777777] mt-2">
                            Completed appointments
                        </p>
                    </div>

                    <div className="bg-white border border-[#E8DCD2] rounded-xl p-5 shadow-sm">
                        <div className="flex justify-between items-center">
                            <p className="text-sm text-[#777777] font-medium">
                                Saved Packages
                            </p>
                            <span className="text-2xl">♡</span>
                        </div>

                        <p className="text-3xl font-extrabold text-[#C16B25] mt-3">
                            {savedPackages.length}
                        </p>

                        <p className="text-xs text-[#777777] mt-2">
                            Packages saved for later
                        </p>
                    </div>
                </section>

                <section className="bg-white border border-[#E8DCD2] rounded-2xl p-6 md:p-7 shadow-sm">
                    {renderSectionHeader(
                        "Your Profile",
                        "overview",
                        "Your account information and quick access."
                    )}

                    {expandedSections.overview && (
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mt-6">
                            <div className="lg:col-span-2 bg-[#FEF2E8] rounded-xl p-5 md:p-6">
                                <div className="flex items-center gap-4">
                                    <div className="w-14 h-14 rounded-full bg-[#FF7F24]/15 flex items-center justify-center text-[#D96718] text-2xl font-bold">
                                        {(client?.name || "C").charAt(0).toUpperCase()}
                                    </div>

                                    <div>
                                        <h3 className="text-lg font-bold">
                                            {client?.name || "Client"}
                                        </h3>
                                        <p className="text-sm text-[#777777]">
                                            UNFAZED Client
                                        </p>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-6">
                                    <div>
                                        <p className="text-xs text-[#888888]">
                                            Email Address
                                        </p>
                                        <p className="text-sm font-semibold mt-1 break-all">
                                            {client?.email || "Not available"}
                                        </p>
                                    </div>

                                    <div>
                                        <p className="text-xs text-[#888888]">
                                            Phone Number
                                        </p>
                                        <p className="text-sm font-semibold mt-1">
                                            {client?.phone || "Not provided"}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <Link
                                to="/find-therapists"
                                className="bg-[#BCE2EA]/35 border border-[#BCE2EA] rounded-xl p-6 flex flex-col justify-between hover:bg-[#BCE2EA]/50 transition"
                            >
                                <div>
                                    <span className="text-3xl">🔍</span>
                                    <h3 className="font-bold text-lg mt-4">
                                        Find Therapists
                                    </h3>
                                    <p className="text-sm text-[#666666] mt-2">
                                        Explore therapist profiles and available services.
                                    </p>
                                </div>

                                <span className="text-[#287D85] font-bold text-sm mt-5">
                                    Explore Therapists →
                                </span>
                            </Link>
                        </div>
                    )}
                </section>

                <section className="bg-white border border-[#E8DCD2] rounded-2xl p-6 md:p-7 shadow-sm">
                    {renderSectionHeader(
                        "My Therapists",
                        "therapists",
                        "Your connected therapists and conversations.",
                        `${therapistList.length} therapists`
                    )}

                    {expandedSections.therapists && (
                        <div className="mt-6">
                            {therapistList.length === 0 ? (
                                <div className="bg-[#FEF2E8] rounded-xl p-6">
                                    <p className="text-[#666666] text-sm">
                                        Your therapists will appear here after you book an appointment.
                                    </p>

                                    <Link
                                        to="/find-therapists"
                                        className="inline-block mt-4 text-[#D96718] font-bold text-sm"
                                    >
                                        Explore Therapists →
                                    </Link>
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                                    {therapistList.map((therapist) => (
                                        <div
                                            key={therapist.id}
                                            className="border border-[#E8DCD2] rounded-xl p-5"
                                        >
                                            <div className="flex items-center gap-4">
                                                <div className="w-12 h-12 rounded-full bg-[#FEF2E8] flex items-center justify-center text-[#D96718] text-xl font-bold">
                                                    {therapist.name.charAt(0).toUpperCase()}
                                                </div>

                                                <div>
                                                    <h3 className="font-bold">
                                                        {therapist.name}
                                                    </h3>
                                                    <p className="text-xs text-[#888888] mt-1">
                                                        Your Therapist
                                                    </p>
                                                </div>
                                            </div>

                                            {therapist.clientId ? (
                                                <button
                                                    type="button"
                                                    onClick={() => handleOpenChat(therapist)}
                                                    className="w-full mt-5 bg-[#5EADB4] hover:bg-[#111111] text-white font-semibold py-3 rounded-lg transition"
                                                    style={{ color: "#FFFFFF" }}
                                                >
                                                    Open Chat
                                                </button>
                                            ) : (
                                                <p className="text-[#A56600] text-sm mt-5">
                                                    Chat is unavailable for this therapist.
                                                </p>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                </section>

                <section className="bg-white border border-[#E8DCD2] rounded-2xl p-6 md:p-7 shadow-sm">
                    {renderSectionHeader(
                        "Invoice History",
                        "invoices",
                        "View successful payments and download your receipts.",
                        `${invoices.length} receipts`
                    )}

                    {expandedSections.invoices && (
                        <div className="mt-6 space-y-5">
                            {renderDateFilter({
                                title: "Filter invoices by payment date",
                                date: invoiceDateFilter,
                                text: invoiceDateText,
                                error: invoiceDateError,
                                onCalendarChange: handleInvoiceCalendarDate,
                                onTextChange: handleInvoiceManualDate,
                                onClear: clearInvoiceFilter,
                                resultCount: filteredInvoices.length,
                                resultLabel: "invoices",
                            })}

                            {invoiceError && (
                                <p className="text-red-600 text-sm">
                                    {invoiceError}
                                </p>
                            )}

                            {filteredInvoices.length === 0 ? (
                                <div className="bg-[#FEF2E8] rounded-xl p-6">
                                    <p className="text-[#666666] text-sm">
                                        {invoiceDateFilter
                                            ? "No invoices found for the selected date."
                                            : "You don't have any payment receipts yet."}
                                    </p>
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    {filteredInvoices.map((invoice) => (
                                        <div
                                            key={invoice.paymentId}
                                            className="border border-[#E8DCD2] rounded-xl p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5"
                                        >
                                            <div className="min-w-0">
                                                <h3 className="font-bold text-lg">
                                                    {invoice.purchaseName}
                                                </h3>

                                                <p className="text-[#D96718] text-sm font-semibold mt-1">
                                                    {invoice.therapistName}
                                                </p>

                                                <div className="flex flex-wrap gap-x-5 gap-y-2 mt-3 text-xs text-[#777777]">
                                                    <span>
                                                        Invoice: {invoice.invoiceNumber || "Generating..."}
                                                    </span>
                                                    <span>
                                                        Paid: {formatDate(invoice.paymentDate)}
                                                    </span>
                                                    <span className="capitalize">
                                                        {invoice.paymentMethod}
                                                    </span>
                                                </div>
                                            </div>

                                            <div className="flex flex-col sm:flex-row sm:items-center gap-4 lg:shrink-0">
                                                <div>
                                                    <p className="text-xl font-extrabold text-[#D96718]">
                                                        {formatAmount(invoice.amount)}
                                                    </p>

                                                    <span className="inline-block mt-1 bg-[#5EADB4]/15 text-[#287D85] px-3 py-1 rounded-full text-xs font-semibold capitalize">
                                                        {invoice.status}
                                                    </span>
                                                </div>

                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        handleDownloadInvoice(
                                                            invoice.paymentId,
                                                            invoice.invoiceNumber
                                                        )
                                                    }
                                                    disabled={
                                                        downloadingInvoiceId === invoice.paymentId ||
                                                        !invoice.invoiceNumber
                                                    }
                                                    className="bg-[#FF7F24] hover:bg-[#111111] disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold px-5 py-3 rounded-lg transition whitespace-nowrap"
                                                    style={{ color: "#FFFFFF" }}
                                                >
                                                    {downloadingInvoiceId === invoice.paymentId
                                                        ? "Downloading..."
                                                        : "↓ Download PDF"}
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                </section>

                <section className="bg-white border border-[#E8DCD2] rounded-2xl p-6 md:p-7 shadow-sm">
                    {renderSectionHeader(
                        "Saved Packages",
                        "savedPackages",
                        "Packages you've saved to purchase later.",
                        `${savedPackages.length} saved`
                    )}

                    {expandedSections.savedPackages && (
                        <div className="mt-6">
                            {savedPackageError && (
                                <p className="text-red-600 text-sm mb-4">
                                    {savedPackageError}
                                </p>
                            )}

                            {savedPackages.length === 0 ? (
                                <div className="bg-[#FEF2E8] rounded-xl p-6">
                                    <p className="text-[#666666] text-sm">
                                        You haven't saved any packages yet.
                                    </p>

                                    <Link
                                        to="/find-therapists"
                                        className="inline-block mt-4 text-[#D96718] font-bold text-sm"
                                    >
                                        Explore Therapists →
                                    </Link>
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {savedPackages.map((savedItem) => {
                                        const item = savedItem.packageId;
                                        const therapist = savedItem.therapistId;

                                        return (
                                            <div
                                                key={savedItem._id}
                                                className="border border-[#E8DCD2] rounded-xl p-5"
                                            >
                                                <div className="flex justify-between items-start gap-3">
                                                    <div>
                                                        <h3 className="font-bold text-lg">
                                                            {item?.name || "Session Package"}
                                                        </h3>

                                                        <p className="text-[#D96718] text-sm font-semibold mt-1">
                                                            {therapist?.name || "Therapist"}
                                                        </p>
                                                    </div>

                                                    <span className="bg-[#FAA21E]/20 text-[#9A6100] px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap">
                                                        Payment Pending
                                                    </span>
                                                </div>

                                                {item ? (
                                                    <>
                                                        <div className="mt-5">
                                                            <p className="text-sm text-[#777777]">
                                                                {item.totalSessions} Sessions
                                                            </p>

                                                            <p className="text-2xl font-extrabold text-[#D96718] mt-1">
                                                                ₹{(item.totalPrice / 100).toLocaleString(
                                                                    "en-IN",
                                                                    { maximumFractionDigits: 2 }
                                                                )}
                                                            </p>
                                                        </div>

                                                        <div className="grid grid-cols-2 gap-3 mt-5 pt-4 border-t border-[#E8DCD2] text-sm">
                                                            <div>
                                                                <p className="text-xs text-[#888888]">
                                                                    Per session
                                                                </p>
                                                                <p className="font-semibold mt-1">
                                                                    ₹{(item.pricePerSession / 100).toFixed(2)}
                                                                </p>
                                                            </div>

                                                            <div>
                                                                <p className="text-xs text-[#888888]">
                                                                    Validity
                                                                </p>
                                                                <p className="font-semibold mt-1">
                                                                    {item.validityDays} days
                                                                </p>
                                                            </div>

                                                            <div className="col-span-2">
                                                                <p className="text-xs text-[#888888]">
                                                                    Saved on
                                                                </p>
                                                                <p className="font-semibold mt-1">
                                                                    {formatDate(savedItem.createdAt)}
                                                                </p>
                                                            </div>
                                                        </div>

                                                        {!item.isActive && (
                                                            <p className="text-red-600 text-sm mt-4">
                                                                This package is no longer available.
                                                            </p>
                                                        )}

                                                        <button
                                                            type="button"
                                                            onClick={() => handleSavedPackagePayNow(savedItem)}
                                                            disabled={!item.isActive || removingPackageId !== null}
                                                            className="w-full mt-5 bg-[#FF7F24] hover:bg-[#111111] disabled:opacity-50 text-white font-semibold py-3 rounded-lg transition"
                                                            style={{ color: "#FFFFFF" }}
                                                        >
                                                            Pay Now
                                                        </button>
                                                    </>
                                                ) : (
                                                    <p className="text-[#A56600] text-sm mt-4">
                                                        This package is no longer available.
                                                    </p>
                                                )}

                                                <button
                                                    type="button"
                                                    onClick={() => handleRemoveSavedPackage(savedItem._id)}
                                                    disabled={removingPackageId === savedItem._id}
                                                    className="w-full mt-3 border border-red-200 text-red-600 hover:bg-red-50 disabled:opacity-50 font-semibold py-3 rounded-lg transition"
                                                >
                                                    {removingPackageId === savedItem._id
                                                        ? "Removing..."
                                                        : "Remove"}
                                                </button>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    )}
                </section>

                <section className="bg-white border border-[#E8DCD2] rounded-2xl p-6 md:p-7 shadow-sm">
                    {renderSectionHeader(
                        "My Session Packages",
                        "packages",
                        "Track your purchased packages and available session credits.",
                        `${activePackageCount} active`
                    )}

                    {expandedSections.packages && (
                        <div className="mt-6">
                            {clientPackages.length === 0 ? (
                                <div className="bg-[#FEF2E8] rounded-xl p-6">
                                    <p className="text-[#666666] text-sm">
                                        You haven't purchased any session packages yet.
                                    </p>

                                    <Link
                                        to="/find-therapists"
                                        className="inline-block mt-4 text-[#D96718] font-bold text-sm"
                                    >
                                        Explore Therapists →
                                    </Link>
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {clientPackages.map((item) => {
                                        const bookedSessions = item.bookedSessions ?? 0;
                                        const completedSessions = item.usedSessions ?? 0;
                                        const remainingSessions = item.remainingSessions ?? 0;
                                        const isPending = item.status === "pending";

                                        const isExpired = item.expiryDate
                                            ? new Date(item.expiryDate) <= new Date()
                                            : false;

                                        const isPackageEligible =
                                            item.status === "active" &&
                                            remainingSessions > 0 &&
                                            !isExpired;

                                        return (
                                            <div
                                                key={item._id}
                                                className="border border-[#E8DCD2] rounded-xl p-5"
                                            >
                                                <div className="flex justify-between items-start gap-3">
                                                    <div>
                                                        <h3 className="font-bold text-lg">
                                                            {item.packageId?.name || "Session Package"}
                                                        </h3>

                                                        <p className="text-[#D96718] text-sm font-semibold mt-1">
                                                            {item.therapistId?.name || "Therapist"}
                                                        </p>
                                                    </div>

                                                    <span
                                                        className={`px-3 py-1 rounded-full text-xs font-semibold capitalize ${
                                                            item.status === "active"
                                                                ? "bg-[#5EADB4]/15 text-[#287D85]"
                                                                : item.status === "pending"
                                                                ? "bg-[#FAA21E]/20 text-[#9A6100]"
                                                                : "bg-gray-100 text-gray-600"
                                                        }`}
                                                    >
                                                        {item.status}
                                                    </span>
                                                </div>

                                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-6">
                                                    {[
                                                        {
                                                            label: "Total",
                                                            value: item.totalSessions,
                                                            color: "text-[#111111]",
                                                        },
                                                        {
                                                            label: "Booked",
                                                            value: bookedSessions,
                                                            color: "text-[#C16B25]",
                                                        },
                                                        {
                                                            label: "Completed",
                                                            value: completedSessions,
                                                            color: "text-[#287D85]",
                                                        },
                                                        {
                                                            label: "Remaining",
                                                            value: remainingSessions,
                                                            color: "text-[#D96718]",
                                                        },
                                                    ].map((stat) => (
                                                        <div
                                                            key={stat.label}
                                                            className="bg-[#FEF2E8] rounded-lg p-3 text-center"
                                                        >
                                                            <p className={`text-2xl font-extrabold ${stat.color}`}>
                                                                {stat.value}
                                                            </p>
                                                            <p className="text-xs text-[#777777] mt-1">
                                                                {stat.label}
                                                            </p>
                                                        </div>
                                                    ))}
                                                </div>

                                                <div className="mt-5 pt-4 border-t border-[#E8DCD2] space-y-3">
                                                    <div className="flex justify-between text-sm">
                                                        <span className="text-[#777777]">
                                                            Package Price
                                                        </span>
                                                        <span className="font-semibold">
                                                            ₹{(item.totalAmount / 100).toFixed(2)}
                                                        </span>
                                                    </div>

                                                    <div className="flex justify-between text-sm">
                                                        <span className="text-[#777777]">
                                                            Purchase Date
                                                        </span>
                                                        <span>
                                                            {formatDate(item.purchaseDate)}
                                                        </span>
                                                    </div>

                                                    <div className="flex justify-between text-sm">
                                                        <span className="text-[#777777]">
                                                            Expiry Date
                                                        </span>
                                                        <span>
                                                            {formatDate(item.expiryDate)}
                                                        </span>
                                                    </div>
                                                </div>

                                                {isPending ? (
                                                    <div className="mt-5 space-y-3">
                                                        <p className="text-[#A56600] text-sm">
                                                            Payment is pending. Complete checkout to activate this package.
                                                        </p>

                                                        <button
                                                            type="button"
                                                            onClick={() => handlePendingPackagePayNow(item)}
                                                            disabled={
                                                                processingPackageId !== null ||
                                                                !item.packageId?._id ||
                                                                !item.therapistId?._id
                                                            }
                                                            className="w-full bg-[#FF7F24] hover:bg-[#111111] disabled:opacity-50 text-white font-semibold py-3 rounded-lg transition"
                                                            style={{ color: "#FFFFFF" }}
                                                        >
                                                            {processingPackageId === item._id
                                                                ? "Opening Checkout..."
                                                                : "Pay Now"}
                                                        </button>
                                                    </div>
                                                ) : isPackageEligible ? (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleBookWithPackage(item)}
                                                        className="w-full mt-5 bg-[#FF7F24] hover:bg-[#111111] text-white font-semibold py-3 rounded-lg transition"
                                                        style={{ color: "#FFFFFF" }}
                                                    >
                                                        Book a Session
                                                    </button>
                                                ) : (
                                                    <p className="text-[#777777] text-xs mt-5">
                                                        {isExpired
                                                            ? "This package has expired."
                                                            : item.status !== "active"
                                                            ? "This package is not currently available for booking."
                                                            : remainingSessions <= 0 && bookedSessions > 0
                                                            ? "All available sessions are currently booked."
                                                            : "All sessions in this package have been completed."}
                                                    </p>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    )}
                </section>

                <section className="bg-white border border-[#E8DCD2] rounded-2xl p-6 md:p-7 shadow-sm">
                    {renderSectionHeader(
                        "My Intake Forms",
                        "intake",
                        "Manage your intake information for each therapist."
                    )}

                    {expandedSections.intake && (
                        <div className="mt-6">
                            {therapistList.length === 0 ? (
                                <div className="bg-[#FEF2E8] rounded-xl p-6">
                                    <p className="text-[#666666] text-sm">
                                        Your intake forms will appear here after you book an appointment.
                                    </p>
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {therapistList.map((therapist) => (
                                        <div
                                            key={therapist.id}
                                            className="border border-[#E8DCD2] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
                                        >
                                            <div>
                                                <h3 className="font-bold">
                                                    {therapist.name}
                                                </h3>

                                                <p className="text-[#777777] text-sm mt-1">
                                                    Client Intake Form
                                                </p>
                                            </div>

                                            <div className="flex flex-col sm:items-end gap-3">
                                                {intakeStatus[therapist.id] ? (
                                                    <span className="bg-[#5EADB4]/15 text-[#287D85] text-xs font-semibold px-3 py-2 rounded-full">
                                                        ✓ Completed
                                                    </span>
                                                ) : (
                                                    <span className="bg-[#FAA21E]/20 text-[#9A6100] text-xs font-semibold px-3 py-2 rounded-full">
                                                        Pending
                                                    </span>
                                                )}

                                                <Link
                                                    to={`/client-intake/${therapist.id}`}
                                                    className="text-sm font-bold text-[#D96718] hover:text-[#A94D0C]"
                                                >
                                                    {intakeStatus[therapist.id]
                                                        ? "View / Update →"
                                                        : "Complete Form →"}
                                                </Link>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                </section>

                <section className="bg-white border border-[#E8DCD2] rounded-2xl p-6 md:p-7 shadow-sm">
                    {renderSectionHeader(
                        "My Appointments",
                        "appointments",
                        "View and manage your regular and session package appointments.",
                        `${appointments.length} total`
                    )}

                    {expandedSections.appointments && (
                        <div className="mt-6 space-y-7">
                            {renderDateFilter({
                                title: "Filter appointments by date",
                                date: appointmentDateFilter,
                                text: appointmentDateText,
                                error: appointmentDateError,
                                onCalendarChange: handleAppointmentCalendarDate,
                                onTextChange: handleAppointmentManualDate,
                                onClear: clearAppointmentFilter,
                                resultCount: filteredAppointments.length,
                                resultLabel: "appointments",
                            })}

                            <div className="space-y-4">
                                <button
                                    type="button"
                                    onClick={() => toggleSection("upcoming")}
                                    aria-expanded={expandedSections.upcoming}
                                    className="w-full flex justify-between items-center gap-3 text-left"
                                >
                                    <div>
                                        <h3 className="text-lg md:text-xl font-bold text-[#D96718]">
                                            Upcoming Appointments
                                        </h3>
                                        <p className="text-xs text-[#888888] mt-1">
                                            {upcomingAppointments.length} appointments
                                        </p>
                                    </div>

                                    <span className="text-[#D96718] text-xl">
                                        {expandedSections.upcoming ? "−" : "+"}
                                    </span>
                                </button>

                                {expandedSections.upcoming && (
                                    upcomingAppointments.length === 0 ? (
                                        <div className="bg-[#FEF2E8] rounded-xl p-6">
                                            <p className="text-[#666666] text-sm">
                                                No upcoming appointments found for this filter.
                                            </p>

                                            {!appointmentDateFilter && (
                                                <Link
                                                    to="/book/dr-sharma"
                                                    className="inline-block mt-4 text-[#D96718] font-bold text-sm"
                                                >
                                                    Book an Appointment →
                                                </Link>
                                            )}
                                        </div>
                                    ) : (
                                        <div className="space-y-4">
                                            {renderAppointmentGroup(
                                                "Session Package Appointments",
                                                upcomingGroups.packageAppointments,
                                                "package",
                                                "upcomingPackage",
                                                false,
                                                true
                                            )}

                                            {renderAppointmentGroup(
                                                "Regular Appointments",
                                                upcomingGroups.regularAppointments,
                                                "regular",
                                                "upcomingRegular",
                                                true,
                                                true
                                            )}
                                        </div>
                                    )
                                )}
                            </div>

                            <div className="border-t border-[#E8DCD2]" />

                            <div className="space-y-4">
                                <button
                                    type="button"
                                    onClick={() => toggleSection("completed")}
                                    aria-expanded={expandedSections.completed}
                                    className="w-full flex justify-between items-center gap-3 text-left"
                                >
                                    <div>
                                        <h3 className="text-lg md:text-xl font-bold text-[#287D85]">
                                            Completed Appointments
                                        </h3>
                                        <p className="text-xs text-[#888888] mt-1">
                                            {completedAppointments.length} appointments
                                        </p>
                                    </div>

                                    <span className="text-[#287D85] text-xl">
                                        {expandedSections.completed ? "−" : "+"}
                                    </span>
                                </button>

                                {expandedSections.completed && (
                                    completedAppointments.length === 0 ? (
                                        <div className="bg-[#FEF2E8] rounded-xl p-6">
                                            <p className="text-[#666666] text-sm">
                                                No completed appointments found for this filter.
                                            </p>
                                        </div>
                                    ) : (
                                        <div className="space-y-4">
                                            {renderAppointmentGroup(
                                                "Completed Session Package Appointments",
                                                completedGroups.packageAppointments,
                                                "package",
                                                "completedPackage"
                                            )}

                                            {renderAppointmentGroup(
                                                "Completed Regular Appointments",
                                                completedGroups.regularAppointments,
                                                "regular",
                                                "completedRegular"
                                            )}
                                        </div>
                                    )
                                )}
                            </div>

                            <div className="border-t border-[#E8DCD2]" />

                            <div className="space-y-4">
                                <button
                                    type="button"
                                    onClick={() => toggleSection("previous")}
                                    aria-expanded={expandedSections.previous}
                                    className="w-full flex justify-between items-center gap-3 text-left"
                                >
                                    <div>
                                        <h3 className="text-lg md:text-xl font-bold text-[#333333]">
                                            Previous Appointments
                                        </h3>
                                        <p className="text-xs text-[#888888] mt-1">
                                            {previousAppointments.length} appointments
                                        </p>
                                    </div>

                                    <span className="text-[#D96718] text-xl">
                                        {expandedSections.previous ? "−" : "+"}
                                    </span>
                                </button>

                                {expandedSections.previous && (
                                    previousAppointments.length === 0 ? (
                                        <div className="bg-[#FEF2E8] rounded-xl p-6">
                                            <p className="text-[#666666] text-sm">
                                                No previous appointments found for this filter.
                                            </p>
                                        </div>
                                    ) : (
                                        <div className="space-y-4">
                                            {renderAppointmentGroup(
                                                "Session Package Appointments",
                                                previousGroups.packageAppointments,
                                                "package",
                                                "previousPackage"
                                            )}

                                            {renderAppointmentGroup(
                                                "Regular Appointments",
                                                previousGroups.regularAppointments,
                                                "regular",
                                                "previousRegular"
                                            )}
                                        </div>
                                    )
                                )}
                            </div>
                        </div>
                    )}
                </section>
            </div>

            {selectedCancellationAppointment && (
                <div
                    className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="cancellation-modal-title"
                >
                    <div className="w-full max-w-lg bg-white border border-[#E8DCD2] rounded-2xl p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
                        <div className="flex justify-between items-start gap-4">
                            <div>
                                <h2
                                    id="cancellation-modal-title"
                                    className="text-xl font-extrabold text-[#111111]"
                                >
                                    Cancel Appointment?
                                </h2>

                                <p className="text-[#666666] text-sm mt-2">
                                    {selectedCancellationAppointment.serviceName ||
                                        "Appointment"}
                                </p>

                                <p className="text-[#666666] text-sm mt-1">
                                    {formatDate(selectedCancellationAppointment.startTime)}
                                    {" · "}
                                    {formatTime(selectedCancellationAppointment.startTime)}
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={handleCloseCancellation}
                                disabled={confirmingCancellation}
                                className="text-[#777777] hover:text-[#111111] disabled:opacity-50"
                                aria-label="Close cancellation dialog"
                            >
                                ✕
                            </button>
                        </div>

                        {loadingCancellationPreview ? (
                            <div className="py-10 text-center">
                                <div className="w-9 h-9 border-4 border-[#FF7F24]/20 border-t-[#FF7F24] rounded-full animate-spin mx-auto mb-4" />
                                <p className="text-[#D96718] font-semibold">
                                    Checking cancellation policy...
                                </p>
                            </div>
                        ) : cancellationError ? (
                            <div className="mt-6 bg-red-50 border border-red-200 rounded-lg p-4">
                                <p className="text-red-600 text-sm">
                                    {cancellationError}
                                </p>
                            </div>
                        ) : cancellationPreview ? (
                            <>
                                <div className="mt-6 border-t border-[#E8DCD2] pt-5">
                                    {isPackageCancellation ? (
                                        <div className="bg-[#FEF2E8] border border-[#FF7F24]/30 rounded-xl p-4">
                                            <h3 className="text-[#B85C16] font-bold">
                                                Package Session Cancellation
                                            </h3>

                                            <p className="text-[#444444] text-sm mt-2">
                                                Cancelling this appointment will return{" "}
                                                <strong>
                                                    {cancellationPreview.restoredSessions || 1} session credit
                                                </strong>{" "}
                                                to your package.
                                            </p>

                                            <p className="text-[#666666] text-sm mt-2">
                                                No cash refund will be issued for a package appointment cancellation.
                                            </p>
                                        </div>
                                    ) : (
                                        <div className="bg-[#FEF2E8] border border-[#E8DCD2] rounded-xl p-4 space-y-3">
                                            <h3 className="font-bold text-[#111111]">
                                                Refund Summary
                                            </h3>

                                            {previewPaymentAmount > 0 ? (
                                                <>
                                                    <div className="flex justify-between text-sm gap-4">
                                                        <span className="text-[#666666]">
                                                            Original payment
                                                        </span>
                                                        <span>
                                                            {formatAmount(previewPaymentAmount)}
                                                        </span>
                                                    </div>

                                                    <div className="flex justify-between text-sm gap-4">
                                                        <span className="text-[#666666]">
                                                            Refund percentage
                                                        </span>
                                                        <span>
                                                            {previewRefundPercentage ??
                                                                (previewRefundAmount > 0
                                                                    ? Math.round(
                                                                        (previewRefundAmount /
                                                                            previewPaymentAmount) *
                                                                            100
                                                                    )
                                                                    : 0)}
                                                            %
                                                        </span>
                                                    </div>

                                                    <div className="flex justify-between text-sm gap-4">
                                                        <span className="text-[#666666]">
                                                            Cancellation fee
                                                        </span>
                                                        <span className="text-[#A56600]">
                                                            {formatAmount(previewCancellationFee)}
                                                        </span>
                                                    </div>

                                                    <div className="border-t border-[#E8DCD2] pt-3 flex justify-between gap-4">
                                                        <span className="font-bold">
                                                            Refund amount
                                                        </span>
                                                        <span className="text-[#287D85] font-extrabold text-lg">
                                                            {formatAmount(previewRefundAmount)}
                                                        </span>
                                                    </div>
                                                </>
                                            ) : (
                                                <p className="text-[#444444] text-sm">
                                                    No paid appointment payment was found. Cancelling this appointment will not create a cash refund.
                                                </p>
                                            )}
                                        </div>
                                    )}

                                    <p className="text-[#777777] text-xs mt-4">
                                        The cancellation will be processed only after you confirm below. The backend independently verifies the applicable cancellation policy.
                                    </p>
                                </div>

                                <div className="flex flex-col sm:flex-row gap-3 mt-6">
                                    <button
                                        type="button"
                                        onClick={handleCloseCancellation}
                                        disabled={confirmingCancellation}
                                        className="flex-1 border border-[#E8DCD2] hover:bg-[#FEF2E8] disabled:opacity-50 px-5 py-3 rounded-lg font-semibold transition"
                                    >
                                        Keep Appointment
                                    </button>

                                    <button
                                        type="button"
                                        onClick={handleConfirmCancellation}
                                        disabled={confirmingCancellation}
                                        className="flex-1 bg-[#FF7F24] hover:bg-[#111111] disabled:opacity-50 text-white px-5 py-3 rounded-lg font-semibold transition"
                                        style={{ color: "#FFFFFF" }}
                                    >
                                        {confirmingCancellation
                                            ? "Cancelling..."
                                            : "Confirm Cancellation"}
                                    </button>
                                </div>
                            </>
                        ) : null}
                    </div>
                </div>
            )}
        </main>
    );
}

export default ClientDashboard;
