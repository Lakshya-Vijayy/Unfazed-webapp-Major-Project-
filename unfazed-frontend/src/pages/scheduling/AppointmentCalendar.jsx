import { useEffect, useState } from "react";
import {
    Calendar,
    dateFnsLocalizer,
} from "react-big-calendar";

import {
    format,
    parse,
    startOfWeek,
    getDay,
    addMonths,
    subMonths,
    addWeeks,
    subWeeks,
    addDays,
    subDays,
} from "date-fns";

import { enIN } from "date-fns/locale";
import axiosInstance from "../../api/axiosInstance";

import "react-big-calendar/lib/css/react-big-calendar.css";

const locales = {
    "en-IN": enIN,
};

const localizer = dateFnsLocalizer({
    format,
    parse,
    startOfWeek: (date) =>
        startOfWeek(date, { weekStartsOn: 1 }),
    getDay,
    locales,
});

const formatIndianDate = (date) => {
    return new Intl.DateTimeFormat("en-IN", {
        timeZone: "Asia/Kolkata",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
    }).format(date);
};

const formatIndianTime = (date) => {
    return new Intl.DateTimeFormat("en-IN", {
        timeZone: "Asia/Kolkata",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
    }).format(date);
};

const viewOptions = ["month", "week", "day", "agenda"];

const statusColors = {
    pending: "#FAA21E",
    confirmed: "#5EADB4",
    completed: "#FF7F24",
    cancelled: "#111111",
    "no-show": "#8A817C",
};

function AppointmentCalendar() {
    const [events, setEvents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [currentDate, setCurrentDate] = useState(new Date());
    const [currentView, setCurrentView] = useState("month");

    useEffect(() => {
        const fetchAppointments = async () => {
            try {
                const response = await axiosInstance.get("/sessions");

                const calendarEvents = response.data.data.map(
                    (appointment) => ({
                        id: appointment._id,
                        title: `${appointment.clientId?.name || "Client"} - ${appointment.status}`,
                        start: new Date(appointment.startTime),
                        end: new Date(appointment.endTime),
                        status: appointment.status,
                    })
                );

                setEvents(calendarEvents);
            } catch (err) {
                setError(
                    err.response?.data?.message ||
                    "Unable to load calendar appointments"
                );
            } finally {
                setLoading(false);
            }
        };

        fetchAppointments();
    }, []);

    const eventStyleGetter = (event) => {
        return {
            style: {
                backgroundColor: statusColors[event.status] || "#8A817C",
                borderRadius: "7px",
                color: "#FFFFFF",
                border: "none",
                padding: "4px 7px",
                fontWeight: "600",
                fontSize: "12px",
            },
        };
    };

    const navigateCalendar = (direction) => {
        setCurrentDate((previousDate) => {
            if (currentView === "month") {
                return direction === "next"
                    ? addMonths(previousDate, 1)
                    : subMonths(previousDate, 1);
            }

            if (currentView === "week") {
                return direction === "next"
                    ? addWeeks(previousDate, 1)
                    : subWeeks(previousDate, 1);
            }

            return direction === "next"
                ? addDays(previousDate, 1)
                : subDays(previousDate, 1);
        });
    };

    const calendarHeading = () => {
        if (currentView === "month") {
            return new Intl.DateTimeFormat("en-IN", {
                month: "long",
                year: "numeric",
                timeZone: "Asia/Kolkata",
            }).format(currentDate);
        }

        if (currentView === "week") {
            return `Week of ${formatIndianDate(currentDate)}`;
        }

        return formatIndianDate(currentDate);
    };

    const primaryButton =
        "rounded-xl bg-[#FF7F24] px-4 py-2.5 font-bold text-white shadow-md shadow-[#FF7F24]/20 transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#111111] hover:text-white disabled:cursor-not-allowed";

    const secondaryButton =
        "rounded-xl border border-[#E8DCD2] bg-white px-4 py-2.5 font-semibold text-[#111111] transition-all duration-200 hover:border-[#5EADB4] hover:bg-[#BCE2EA]/30";

    if (loading) {
        return (
            <section className="rounded-2xl border border-[#E8DCD2] bg-white p-6 shadow-sm">
                <div className="flex flex-col items-center justify-center gap-3 py-10">
                    <div className="h-9 w-9 animate-spin rounded-full border-4 border-[#FEF2E8] border-t-[#FF7F24]" />
                    <p className="text-sm font-medium text-[#666666]">
                        Loading calendar...
                    </p>
                </div>
            </section>
        );
    }

    if (error) {
        return (
            <section className="rounded-2xl border border-[#E8DCD2] bg-white p-6 shadow-sm">
                <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700">
                    {error}
                </p>
            </section>
        );
    }

    return (
        <section className="space-y-6 rounded-2xl border border-[#E8DCD2] bg-white p-5 shadow-sm sm:p-6">

            {/* Header */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-[#FEF2E8] px-3 py-1">
                        <span className="h-2 w-2 rounded-full bg-[#FF7F24]" />
                        <span className="text-xs font-bold uppercase tracking-wider text-[#C65B17]">
                            Scheduling
                        </span>
                    </div>

                    <h2 className="text-xl font-extrabold tracking-tight text-[#111111] sm:text-2xl">
                        Appointment Calendar
                    </h2>

                    <p className="mt-1 text-sm text-[#666666]">
                        View and manage your scheduled sessions by date.
                    </p>
                </div>

                {/* Appointment Count */}
                <div className="min-w-[145px] rounded-2xl border border-[#F6D5BC] bg-[#FEF2E8] px-5 py-3">
                    <p className="text-xs font-semibold text-[#8A5A3B]">
                        Total Appointments
                    </p>
                    <p className="mt-1 text-2xl font-extrabold text-[#FF7F24]">
                        {events.length}
                    </p>
                </div>
            </div>

            {/* Status Legend */}
            <div className="rounded-xl border border-[#E8DCD2] bg-[#FEF2E8]/60 p-4">
                <p className="mb-3 text-xs font-bold uppercase tracking-wider text-[#666666]">
                    Appointment Status
                </p>

                <div className="flex flex-wrap gap-x-5 gap-y-3">
                    {Object.entries(statusColors).map(([status, color]) => (
                        <span
                            key={status}
                            className="flex items-center gap-2 text-sm font-medium capitalize text-[#333333]"
                        >
                            <span
                                className="h-2.5 w-2.5 rounded-full"
                                style={{ backgroundColor: color }}
                            />
                            {status}
                        </span>
                    ))}
                </div>
            </div>

            {/* Calendar Container */}
            <div className="rounded-2xl border border-[#E8DCD2] bg-[#FEF2E8]/40 p-3 sm:p-5">

                {/* Calendar Toolbar */}
                <div className="mb-5 flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">

                    {/* Navigation */}
                    <div className="flex flex-wrap items-center justify-center gap-2">
                        <button
                            type="button"
                            onClick={() => navigateCalendar("previous")}
                            className={secondaryButton}
                        >
                            ← Back
                        </button>

                        <button
                            type="button"
                            onClick={() => setCurrentDate(new Date())}
                            className={primaryButton}
                            style={{ color: "#FFFFFF" }}
                        >
                            Today
                        </button>

                        <button
                            type="button"
                            onClick={() => navigateCalendar("next")}
                            className={secondaryButton}
                        >
                            Next →
                        </button>
                    </div>

                    {/* Current Date */}
                    <h3 className="text-center text-lg font-extrabold text-[#111111] sm:text-xl">
                        {calendarHeading()}
                    </h3>

                    {/* View Selector */}
                    <div className="flex flex-wrap justify-center gap-2">
                        {viewOptions.map((view) => (
                            <button
                                key={view}
                                type="button"
                                onClick={() => setCurrentView(view)}
                                aria-pressed={currentView === view}
                                className={`rounded-xl px-3 py-2 text-sm font-bold capitalize transition-all duration-200 ${
                                    currentView === view
                                        ? "bg-[#FF7F24] text-white shadow-md shadow-[#FF7F24]/20 hover:bg-[#111111] hover:text-white"
                                        : "border border-[#E8DCD2] bg-white text-[#555555] hover:border-[#5EADB4] hover:bg-[#BCE2EA]/30 hover:text-[#111111]"
                                }`}
                                style={
                                    currentView === view
                                        ? { color: "#FFFFFF" }
                                        : undefined
                                }
                            >
                                {view}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Calendar */}
                <div className="overflow-x-auto rounded-xl border border-[#E8DCD2] bg-white p-2 shadow-sm sm:p-4">
                    <div className="min-w-[650px]">
                        <div style={{ height: "700px" }}>
                            <Calendar
                                localizer={localizer}
                                events={events}
                                startAccessor="start"
                                endAccessor="end"
                                titleAccessor="title"
                                eventPropGetter={eventStyleGetter}
                                date={currentDate}
                                view={currentView}
                                onNavigate={(date) => setCurrentDate(date)}
                                onView={(view) => setCurrentView(view)}
                                toolbar={false}
                                step={15}
                                timeslots={4}
                                popup
                                culture="en-IN"
                                formats={{
                                    dateFormat: "dd",
                                    dayFormat: "EEE dd/MM",
                                    weekdayFormat: "EEEE",
                                    monthHeaderFormat: "MMMM yyyy",
                                    dayHeaderFormat: "EEEE dd/MM/yyyy",
                                    dayRangeHeaderFormat: ({ start, end }) =>
                                        `${formatIndianDate(start)} - ${formatIndianDate(end)}`,
                                    timeGutterFormat: (date) =>
                                        formatIndianTime(date),
                                    eventTimeRangeFormat: ({ start, end }) =>
                                        `${formatIndianTime(start)} - ${formatIndianTime(end)}`,
                                    agendaDateFormat: (date) =>
                                        formatIndianDate(date),
                                    agendaTimeFormat: (date) =>
                                        formatIndianTime(date),
                                    agendaTimeRangeFormat: ({ start, end }) =>
                                        `${formatIndianTime(start)} - ${formatIndianTime(end)}`,
                                }}
                            />
                        </div>
                    </div>
                </div>
            </div>

            {/* Calendar Note */}
            <div className="flex items-start gap-3 rounded-xl border border-[#BCE2EA] bg-[#BCE2EA]/25 p-4">
                <span className="text-lg">ℹ️</span>
                <p className="text-sm leading-relaxed text-[#355F63]">
                    Appointment dates and times are displayed in Indian Standard Time (IST).
                    Select a calendar view to explore your schedule.
                </p>
            </div>
        </section>
    );
}

export default AppointmentCalendar;
