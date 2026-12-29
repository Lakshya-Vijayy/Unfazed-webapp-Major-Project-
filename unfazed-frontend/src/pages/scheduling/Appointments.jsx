import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axiosInstance from "../../api/axiosInstance";

function Appointments() {
    const [appointments, setAppointments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [updatingId, setUpdatingId] = useState(null);
    const [appointmentDateFilter, setAppointmentDateFilter] = useState("");

    const [collapsedSections, setCollapsedSections] = useState({});

    const [selectedCancellationAppointment, setSelectedCancellationAppointment] =
        useState(null);
    const [cancellationError, setCancellationError] = useState("");
    const [cancellationSuccess, setCancellationSuccess] = useState("");

    const toggleSection = (sectionId) => {
        setCollapsedSections((previous) => ({
            ...previous,
            [sectionId]: !previous[sectionId],
        }));
    };

    const isCollapsed = (sectionId) =>
        Boolean(collapsedSections[sectionId]);

    const formatAppointmentDate = (date) => {
        if (!date) return "Not available";

        return new Intl.DateTimeFormat("en-IN", {
            timeZone: "Asia/Kolkata",
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
            hour12: true,
        }).format(new Date(date));
    };

    const formatDateKey = (date) => {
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

    const formatAmount = (amount) =>
        `₹${(Number(amount || 0) / 100).toLocaleString("en-IN", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        })}`;

    useEffect(() => {
        const fetchAppointments = async () => {
            try {
                const response = await axiosInstance.get("/sessions");
                setAppointments(response.data.data || []);
            } catch (err) {
                setError(
                    err.response?.data?.message ||
                    "Unable to load appointments"
                );
            } finally {
                setLoading(false);
            }
        };

        fetchAppointments();
    }, []);

    const updateStatus = async (appointmentId, newStatus) => {
        try {
            setUpdatingId(appointmentId);
            setError("");

            const response = await axiosInstance.patch(
                `/sessions/${appointmentId}/status`,
                { status: newStatus }
            );

            const updatedAppointment = response.data.data;

            setAppointments((previousAppointments) =>
                previousAppointments.map((appointment) =>
                    appointment._id === appointmentId
                        ? {
                            ...appointment,
                            ...(updatedAppointment || {}),
                            status: newStatus,
                        }
                        : appointment
                )
            );

            return true;
        } catch (err) {
            const message =
                err.response?.data?.message ||
                "Unable to update appointment status";

            if (newStatus === "cancelled") {
                setCancellationError(message);
            } else {
                setError(message);
            }

            return false;
        } finally {
            setUpdatingId(null);
        }
    };

    const handleOpenCancellation = (appointment) => {
        setCancellationError("");
        setCancellationSuccess("");
        setSelectedCancellationAppointment(appointment);
    };

    const handleCloseCancellation = () => {
        if (updatingId) return;

        setSelectedCancellationAppointment(null);
        setCancellationError("");
    };

    const handleConfirmCancellation = async () => {
        if (!selectedCancellationAppointment) return;

        const appointment = selectedCancellationAppointment;
        const isPackageBooking = Boolean(appointment.clientPackageId);

        const success = await updateStatus(appointment._id, "cancelled");

        if (success) {
            setSelectedCancellationAppointment(null);
            setCancellationError("");

            setCancellationSuccess(
                isPackageBooking
                    ? "Appointment cancelled successfully. One session credit has been restored to the client's package."
                    : "Appointment cancelled successfully. The eligible paid appointment has been submitted for a 100% refund."
            );
        }
    };

    const getStatusStyle = (status) => {
        switch (status) {
            case "confirmed":
                return "bg-[#BCE2EA]/50 text-[#22666C] border-[#5EADB4]/40";

            case "pending":
                return "bg-[#FEF2E8] text-[#B56B16] border-[#FAA21E]/40";

            case "completed":
                return "bg-[#BCE2EA]/40 text-[#22666C] border-[#5EADB4]/30";

            case "cancelled":
                return "bg-red-50 text-red-600 border-red-200";

            case "no-show":
                return "bg-[#FEF2E8] text-[#B56B16] border-[#FAA21E]/40";

            default:
                return "bg-[#F5F5F5] text-[#555555] border-[#E8DCD2]";
        }
    };

    const renderCollapseButton = (sectionId) => (
        <button
            type="button"
            onClick={() => toggleSection(sectionId)}
            aria-expanded={!isCollapsed(sectionId)}
            aria-label={
                isCollapsed(sectionId) ? "Expand section" : "Minimize section"
            }
            title={isCollapsed(sectionId) ? "Expand" : "Minimize"}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#E8DCD2] bg-white text-xl font-bold text-[#FF7F24] transition-all hover:border-[#FF7F24] hover:bg-[#FEF2E8]"
        >
            {isCollapsed(sectionId) ? "+" : "−"}
        </button>
    );

    const renderAppointmentCard = (appointment) => {
        const packageName =
            appointment.clientPackageId?.packageId?.name ||
            appointment.clientPackageId?.package?.name ||
            "Package details unavailable";

        const isPackageBooking = Boolean(appointment.clientPackageId);
        const isUpdating = updatingId === appointment._id;

        return (
            <div
                key={appointment._id}
                className="flex h-full min-w-0 flex-col rounded-2xl border border-[#E8DCD2] bg-white p-5 shadow-sm transition-all hover:border-[#5EADB4]/50 hover:shadow-md sm:p-6"
            >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                        <h3 className="break-words text-lg font-bold text-[#111111]">
                            {appointment.clientId?.name || "Client"}
                        </h3>

                        <p className="mt-2 text-sm text-[#666666]">
                            {formatAppointmentDate(appointment.startTime)}
                        </p>

                        {appointment.endTime && (
                            <p className="mt-1 text-sm text-[#777777]">
                                Ends: {formatAppointmentDate(appointment.endTime)}
                            </p>
                        )}
                    </div>

                    <div className="flex flex-wrap gap-2 sm:flex-col sm:items-end">
                        <span
                            className={`rounded-lg border px-3 py-1 text-xs font-bold capitalize ${getStatusStyle(appointment.status)}`}
                        >
                            {appointment.status}
                        </span>

                        <span
                            className={`rounded-full border px-3 py-1 text-xs font-bold ${
                                isPackageBooking
                                    ? "border-[#FAA21E]/40 bg-[#FEF2E8] text-[#B56B16]"
                                    : "border-[#5EADB4]/40 bg-[#BCE2EA]/30 text-[#22666C]"
                            }`}
                        >
                            {isPackageBooking
                                ? "Session Package"
                                : "Regular Booking"}
                        </span>
                    </div>
                </div>

                <div className="mt-5 flex-1 rounded-xl border border-[#E8DCD2] bg-[#FEF2E8]/50 p-4">
                    <h4 className="font-bold text-[#22666C]">
                        {appointment.serviceName ||
                            appointment.serviceId?.name ||
                            "Service details unavailable"}
                    </h4>

                    <div className="mt-4 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
                        <div>
                            <p className="text-xs font-semibold text-[#999999]">
                                SESSION TYPE
                            </p>
                            <p className="mt-1 font-medium text-[#333333]">
                                {appointment.sessionType || "Session"}
                            </p>
                        </div>

                        <div>
                            <p className="text-xs font-semibold text-[#999999]">
                                DURATION
                            </p>
                            <p className="mt-1 font-medium text-[#333333]">
                                {appointment.duration || 0} minutes
                            </p>
                        </div>

                        <div>
                            <p className="text-xs font-semibold text-[#999999]">
                                PRICE
                            </p>
                            <p className="mt-1 font-bold text-[#111111]">
                                {formatAmount(appointment.price)}
                            </p>
                        </div>
                    </div>
                </div>

                {isPackageBooking && (
                    <div className="mt-4 rounded-xl border border-[#FAA21E]/40 bg-[#FEF2E8] p-4">
                        <p className="text-xs font-bold tracking-wide text-[#B56B16]">
                            PURCHASED PACKAGE USED
                        </p>

                        <p className="mt-2 font-bold text-[#111111]">
                            {packageName}
                        </p>
                    </div>
                )}

                <div className="mt-5 border-t border-[#E8DCD2] pt-5">
                    <div className="flex flex-wrap gap-2">
                        {appointment.status === "pending" && (
                            <button
                                type="button"
                                onClick={() =>
                                    updateStatus(appointment._id, "confirmed")
                                }
                                disabled={isUpdating}
                                className="rounded-lg bg-[#FF7F24] px-4 py-2 text-sm font-bold text-white transition hover:bg-[#111111] disabled:opacity-50"
                                style={{ color: "#FFFFFF" }}
                            >
                                Confirm
                            </button>
                        )}

                        {appointment.status === "confirmed" && (
                            <button
                                type="button"
                                onClick={() =>
                                    updateStatus(appointment._id, "completed")
                                }
                                disabled={isUpdating}
                                className="rounded-lg bg-[#5EADB4] px-4 py-2 text-sm font-bold text-white transition hover:bg-[#22666C] disabled:opacity-50"
                                style={{ color: "#FFFFFF" }}
                            >
                                Complete
                            </button>
                        )}

                        {["pending", "confirmed"].includes(appointment.status) && (
                            <>
                                <button
                                    type="button"
                                    onClick={() =>
                                        handleOpenCancellation(appointment)
                                    }
                                    disabled={isUpdating}
                                    className="rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm font-bold text-red-600 transition hover:bg-red-100 disabled:opacity-50"
                                >
                                    Cancel
                                </button>

                                <button
                                    type="button"
                                    onClick={() =>
                                        updateStatus(appointment._id, "no-show")
                                    }
                                    disabled={isUpdating}
                                    className="rounded-lg border border-[#E8DCD2] bg-white px-4 py-2 text-sm font-bold text-[#555555] transition hover:bg-[#FEF2E8] disabled:opacity-50"
                                >
                                    No-show
                                </button>
                            </>
                        )}

                        <Link
                            to={`/therapist/sessions/${appointment._id}/notes`}
                            className="rounded-lg border border-[#111111] bg-[#111111] px-4 py-2 text-sm font-bold text-white transition hover:border-[#FF7F24] hover:bg-[#FF7F24] hover:text-white"
                        >
                            Manage Notes
                        </Link>
                    </div>

                    {isUpdating && (
                        <p className="mt-3 text-sm font-semibold text-[#22666C]">
                            Updating appointment...
                        </p>
                    )}
                </div>
            </div>
        );
    };

    const renderAppointmentGroup = (
        title,
        appointmentList,
        type,
        sectionId
    ) => {
        const isPackageGroup = type === "package";
        const collapsed = isCollapsed(sectionId);

        return (
            <div className="overflow-hidden rounded-2xl border border-[#E8DCD2] bg-white">
                <div className="flex items-center justify-between gap-3 bg-[#FEF2E8]/70 p-4 sm:px-5">
                    <div className="min-w-0">
                        <h3 className="font-bold text-[#111111]">
                            {title}
                        </h3>

                        <p className="mt-1 text-xs text-[#777777]">
                            {appointmentList.length} appointments
                        </p>
                    </div>

                    {renderCollapseButton(sectionId)}
                </div>

                {!collapsed && (
                    <div className="p-4 sm:p-5">
                        {appointmentList.length === 0 ? (
                            <p className="rounded-xl border border-dashed border-[#E8DCD2] bg-[#FEF2E8]/40 p-5 text-sm text-[#777777]">
                                No {isPackageGroup ? "package" : "regular"} appointments in this section.
                            </p>
                        ) : (
                            <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-2">
                                {appointmentList.map(renderAppointmentCard)}
                            </div>
                        )}
                    </div>
                )}
            </div>
        );
    };

    const renderStatusSection = (
        title,
        description,
        appointmentList,
        sectionId
    ) => {
        const packageList = appointmentList.filter(
            (appointment) => Boolean(appointment.clientPackageId)
        );

        const regularList = appointmentList.filter(
            (appointment) => !appointment.clientPackageId
        );

        const collapsed = isCollapsed(sectionId);

        return (
            <section className="overflow-hidden rounded-2xl border border-[#E8DCD2] bg-white shadow-sm">
                <div className="flex items-center justify-between gap-4 p-5 sm:p-6">
                    <div className="min-w-0">
                        <h2 className="text-lg font-extrabold text-[#111111] sm:text-xl">
                            {title}
                        </h2>

                        <p className="mt-1 text-sm text-[#777777]">
                            {description}
                        </p>

                        <p className="mt-3 text-xs font-bold text-[#22666C]">
                            {appointmentList.length} TOTAL APPOINTMENTS
                        </p>
                    </div>

                    {renderCollapseButton(sectionId)}
                </div>

                {!collapsed && (
                    <div className="space-y-4 border-t border-[#E8DCD2] bg-[#FEF2E8]/30 p-4 sm:p-5">
                        {renderAppointmentGroup(
                            "Session Package Appointments",
                            packageList,
                            "package",
                            `${sectionId}-packages`
                        )}

                        {renderAppointmentGroup(
                            "Regular Appointments",
                            regularList,
                            "regular",
                            `${sectionId}-regular`
                        )}
                    </div>
                )}
            </section>
        );
    };

    if (loading) {
        return (
            <section className="rounded-2xl border border-[#E8DCD2] bg-white p-8">
                <p className="text-center font-semibold text-[#22666C]">
                    Loading appointments...
                </p>
            </section>
        );
    }

    const sortedAppointments = [...appointments].sort(
        (a, b) => new Date(a.startTime) - new Date(b.startTime)
    );

    const filteredAppointments = sortedAppointments.filter(
        (appointment) =>
            !appointmentDateFilter ||
            formatDateKey(appointment.startTime) === appointmentDateFilter
    );

    const now = new Date();

    const upcomingAppointments = filteredAppointments.filter(
        (appointment) =>
            ["pending", "confirmed"].includes(appointment.status) &&
            new Date(appointment.startTime).getTime() > now.getTime()
    );

    const previousAppointments = filteredAppointments
        .filter(
            (appointment) =>
                new Date(appointment.startTime).getTime() <= now.getTime()
        )
        .reverse();

    const isSelectedPackageBooking = Boolean(
        selectedCancellationAppointment?.clientPackageId
    );

    return (
        <>
            <section className="space-y-6 rounded-2xl border border-[#E8DCD2] bg-white p-4 shadow-sm sm:p-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h2 className="text-2xl font-extrabold text-[#111111]">
                            Appointments
                        </h2>

                        <p className="mt-1 text-sm text-[#777777]">
                            Organize and manage your upcoming sessions and appointment history.
                        </p>
                    </div>

                    <div className="rounded-xl bg-[#FEF2E8] px-4 py-3">
                        <p className="text-xs font-semibold text-[#777777]">
                            TOTAL APPOINTMENTS
                        </p>
                        <p className="mt-1 text-2xl font-extrabold text-[#FF7F24]">
                            {filteredAppointments.length}
                        </p>
                    </div>
                </div>

                {error && (
                    <div className="rounded-xl border border-red-200 bg-red-50 p-4">
                        <p className="text-sm text-red-700">{error}</p>
                    </div>
                )}

                {cancellationSuccess && (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#5EADB4]/40 bg-[#BCE2EA]/30 p-4">
                        <p className="text-sm font-medium text-[#22666C]">
                            {cancellationSuccess}
                        </p>

                        <button
                            type="button"
                            onClick={() => setCancellationSuccess("")}
                            className="text-sm font-bold text-[#22666C] hover:underline"
                        >
                            Dismiss
                        </button>
                    </div>
                )}

                {/* Filter */}
                <div className="rounded-2xl border border-[#E8DCD2] bg-[#FEF2E8]/50 p-4 sm:p-5">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                        <div>
                            <h3 className="font-bold text-[#111111]">
                                Filter Appointments
                            </h3>

                            <p className="mt-1 text-sm text-[#777777]">
                                Select a date to view appointments scheduled on that day.
                            </p>
                        </div>

                        <div className="flex flex-col gap-3 sm:flex-row">
                            <input
                                type="date"
                                value={appointmentDateFilter}
                                onChange={(event) =>
                                    setAppointmentDateFilter(event.target.value)
                                }
                                className="rounded-xl border border-[#E8DCD2] bg-white px-4 py-3 text-sm text-[#111111] outline-none transition focus:border-[#5EADB4] focus:ring-2 focus:ring-[#5EADB4]/20"
                            />

                            {appointmentDateFilter && (
                                <button
                                    type="button"
                                    onClick={() => setAppointmentDateFilter("")}
                                    className="rounded-xl border border-[#E8DCD2] bg-white px-4 py-3 text-sm font-bold text-[#555555] transition hover:border-[#FF7F24] hover:text-[#FF7F24]"
                                >
                                    Clear Filter
                                </button>
                            )}
                        </div>
                    </div>

                    <p className="mt-4 text-xs font-medium text-[#22666C]">
                        {appointmentDateFilter
                            ? `Showing ${filteredAppointments.length} appointments for ${appointmentDateFilter}.`
                            : `Showing all ${appointments.length} appointments.`}
                    </p>
                </div>

                {/* Expand / Minimize all */}
                <div className="flex flex-wrap justify-end gap-2">
                    <button
                        type="button"
                        onClick={() => setCollapsedSections({})}
                        className="rounded-lg border border-[#E8DCD2] bg-white px-4 py-2 text-xs font-bold text-[#555555] transition hover:border-[#FF7F24] hover:text-[#FF7F24]"
                    >
                        Expand All +
                    </button>

                    <button
                        type="button"
                        onClick={() => {
                            setCollapsedSections({
                                upcoming: true,
                                previous: true,
                                "upcoming-packages": true,
                                "upcoming-regular": true,
                                "previous-packages": true,
                                "previous-regular": true,
                            });
                        }}
                        className="rounded-lg border border-[#E8DCD2] bg-white px-4 py-2 text-xs font-bold text-[#555555] transition hover:border-[#FF7F24] hover:text-[#FF7F24]"
                    >
                        Minimize All −
                    </button>
                </div>

                {/* Appointment sections */}
                <div className="space-y-5">
                    {renderStatusSection(
                        "Upcoming Appointments",
                        "Future pending and confirmed appointments.",
                        upcomingAppointments,
                        "upcoming"
                    )}

                    {renderStatusSection(
                        "Previous Appointments",
                        "Appointments whose scheduled date and time have passed.",
                        previousAppointments,
                        "previous"
                    )}
                </div>
            </section>

            {/* Cancellation Modal */}
            {selectedCancellationAppointment && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-transparent p-3"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="cancellation-modal-title"
                    onClick={handleCloseCancellation}
                >
                    <div
                        className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl border border-[#E8DCD2] bg-white p-5 shadow-2xl"
                        onClick={(event) => event.stopPropagation()}
                    >
                        {/* Header */}
                        <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                                <h2
                                    id="cancellation-modal-title"
                                    className="text-lg font-extrabold text-[#111111]"
                                >
                                    Cancel Appointment?
                                </h2>

                                <p className="mt-1 text-sm text-[#666666]">
                                    {selectedCancellationAppointment.clientId?.name ||
                                        "Client"}
                                </p>

                                <p className="mt-1 text-xs text-[#777777]">
                                    {selectedCancellationAppointment.serviceName ||
                                        selectedCancellationAppointment.serviceId?.name ||
                                        "Appointment"}
                                </p>

                                <p className="mt-1 text-xs text-[#777777]">
                                    {formatAppointmentDate(
                                        selectedCancellationAppointment.startTime
                                    )}
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={handleCloseCancellation}
                                disabled={Boolean(updatingId)}
                                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#FEF2E8] text-[#555555] transition hover:bg-[#FF7F24] hover:text-white disabled:opacity-50"
                                aria-label="Close cancellation dialog"
                            >
                                ✕
                            </button>
                        </div>

                        {/* Cancellation Details */}
                        <div className="mt-4 border-t border-[#E8DCD2] pt-4">
                            {isSelectedPackageBooking ? (
                                <div className="rounded-xl border border-[#FAA21E]/40 bg-[#FEF2E8] p-3">
                                    <h3 className="text-sm font-bold text-[#B56B16]">
                                        Package Session Cancellation
                                    </h3>

                                    <p className="mt-2 text-xs leading-5 text-[#555555]">
                                        Cancelling this appointment will restore{" "}
                                        <strong>1 session credit</strong> to the
                                        client's package. The booked count
                                        decreases and remaining sessions increase.
                                    </p>

                                    <p className="mt-2 text-xs font-bold text-[#B56B16]">
                                        No cash refund will be issued.
                                    </p>
                                </div>
                            ) : (
                                <div className="space-y-2 rounded-xl bg-[#FEF2E8] p-3">
                                    <h3 className="text-sm font-bold text-[#111111]">
                                        Refund Summary
                                    </h3>

                                    <div className="flex justify-between gap-4 text-sm">
                                        <span className="text-[#777777]">
                                            Appointment payment
                                        </span>
                                        <span className="font-semibold text-[#111111]">
                                            {formatAmount(
                                                selectedCancellationAppointment.price
                                            )}
                                        </span>
                                    </div>

                                    <div className="flex justify-between gap-4 text-sm">
                                        <span className="text-[#777777]">
                                            Refund percentage
                                        </span>
                                        <span className="font-bold text-[#22666C]">
                                            100%
                                        </span>
                                    </div>

                                    <div className="flex justify-between gap-4 text-sm">
                                        <span className="text-[#777777]">
                                            Cancellation fee
                                        </span>
                                        <span className="text-[#B56B16]">
                                            {formatAmount(0)}
                                        </span>
                                    </div>

                                    <div className="flex justify-between gap-4 border-t border-[#E8DCD2] pt-2">
                                        <span className="text-sm font-bold text-[#111111]">
                                            Estimated refund
                                        </span>
                                        <span className="font-extrabold text-[#22666C]">
                                            {formatAmount(
                                                selectedCancellationAppointment.price
                                            )}
                                        </span>
                                    </div>

                                    <p className="text-[11px] leading-4 text-[#777777]">
                                        Therapist-initiated cancellations are
                                        eligible for a 100% refund on paid
                                        individual appointments. The backend
                                        verifies payment and refund eligibility
                                        before processing.
                                    </p>
                                </div>
                            )}
                        </div>

                        {cancellationError && (
                            <div className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3">
                                <p className="text-xs text-red-700">
                                    {cancellationError}
                                </p>
                            </div>
                        )}

                        <p className="mt-3 text-xs text-[#777777]">
                            The cancellation will be processed only after you
                            confirm below.
                        </p>

                        {/* Actions */}
                        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row">
                            <button
                                type="button"
                                onClick={handleCloseCancellation}
                                disabled={Boolean(updatingId)}
                                className="flex-1 rounded-xl border border-[#E8DCD2] px-4 py-2.5 text-sm font-bold text-[#555555] transition hover:bg-[#FEF2E8] disabled:opacity-50"
                            >
                                Keep Appointment
                            </button>

                            <button
                                type="button"
                                onClick={handleConfirmCancellation}
                                disabled={Boolean(updatingId)}
                                className="flex-1 rounded-xl bg-[#FF7F24] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#111111] disabled:opacity-50"
                                style={{ color: "#FFFFFF" }}
                            >
                                {updatingId
                                    ? "Cancelling..."
                                    : "Confirm Cancellation"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}

export default Appointments;
