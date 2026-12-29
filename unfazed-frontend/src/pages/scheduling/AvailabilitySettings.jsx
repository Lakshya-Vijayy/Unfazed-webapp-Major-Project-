import { useEffect, useState } from "react";
import axiosInstance from "../../api/axiosInstance";

const days = [
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
];

const defaultSchedule = days.map((day, index) => ({
    day: index,
    isAvailable: index !== 0,
    startTime: "09:00",
    endTime: index === 6 ? "15:00" : "17:00",
}));

const inputClass =
    "w-full rounded-xl border border-[#E8DCD2] bg-white p-3 text-[#111111] outline-none transition focus:border-[#5EADB4] focus:ring-2 focus:ring-[#5EADB4]/20 disabled:cursor-not-allowed disabled:bg-[#FEF2E8] disabled:opacity-50";

function AvailabilitySettings() {
    const [weeklySchedule, setWeeklySchedule] = useState(defaultSchedule);
    const [sessionDuration, setSessionDuration] = useState(60);
    const [bufferTime, setBufferTime] = useState(15);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    const [collapsedSections, setCollapsedSections] = useState({
        weekly: false,
        preferences: false,
    });

    const toggleSection = (section) => {
        setCollapsedSections((previous) => ({
            ...previous,
            [section]: !previous[section],
        }));
    };

    const renderCollapseButton = (section) => (
        <button
            type="button"
            onClick={() => toggleSection(section)}
            aria-expanded={!collapsedSections[section]}
            aria-label={
                collapsedSections[section]
                    ? "Expand section"
                    : "Minimize section"
            }
            title={collapsedSections[section] ? "Expand" : "Minimize"}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#E8DCD2] bg-white text-xl font-bold text-[#FF7F24] transition hover:border-[#FF7F24] hover:bg-[#FEF2E8]"
        >
            {collapsedSections[section] ? "+" : "−"}
        </button>
    );

    useEffect(() => {
        const fetchAvailability = async () => {
            try {
                const response = await axiosInstance.get("/availability");

                const saved = response.data.data;

                if (saved.weeklySchedule?.length) {
                    const mergedSchedule = defaultSchedule.map((defaultDay) => {
                        const savedDay = saved.weeklySchedule.find(
                            (item) => item.day === defaultDay.day
                        );

                        return savedDay
                            ? { ...defaultDay, ...savedDay }
                            : defaultDay;
                    });

                    setWeeklySchedule(mergedSchedule);
                }

                setSessionDuration(saved.sessionDuration ?? 60);
                setBufferTime(saved.bufferTime ?? 15);
            } catch (err) {
                if (err.response?.status !== 404) {
                    setError(
                        err.response?.data?.message ||
                        "Unable to load availability settings"
                    );
                }
            } finally {
                setLoading(false);
            }
        };

        fetchAvailability();
    }, []);

    const updateDay = (index, field, value) => {
        setWeeklySchedule((previous) =>
            previous.map((day) =>
                day.day === index
                    ? { ...day, [field]: value }
                    : day
            )
        );
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        setMessage("");
        setError("");

        const invalidDay = weeklySchedule.find(
            (day) =>
                day.isAvailable &&
                (!day.startTime ||
                    !day.endTime ||
                    day.startTime >= day.endTime)
        );

        if (invalidDay) {
            setError(
                `Please check the working hours for ${days[invalidDay.day]}.`
            );
            return;
        }

        setSaving(true);

        try {
            await axiosInstance.put("/availability", {
                weeklySchedule,
                sessionDuration: Number(sessionDuration),
                bufferTime: Number(bufferTime),
            });

            setMessage("Availability settings saved successfully!");
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to save availability settings"
            );
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <section className="rounded-2xl border border-[#E8DCD2] bg-white p-8 shadow-sm">
                <p className="py-8 text-center font-semibold text-[#22666C]">
                    Loading availability settings...
                </p>
            </section>
        );
    }

    const availableDays = weeklySchedule.filter(
        (day) => day.isAvailable
    ).length;

    return (
        <section className="space-y-6 rounded-2xl border border-[#E8DCD2] bg-white p-4 shadow-sm sm:p-6">
            {/* Header */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h2 className="text-2xl font-extrabold text-[#111111]">
                        Availability Settings
                    </h2>

                    <p className="mt-1 text-sm text-[#777777]">
                        Manage your weekly working hours and appointment preferences.
                    </p>
                </div>

                <div className="flex w-fit items-center gap-2 rounded-xl border border-[#FAA21E]/30 bg-[#FEF2E8] px-4 py-3">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#FF7F24]" />

                    <span className="text-sm font-bold text-[#111111]">
                        {availableDays} of 7 days available
                    </span>
                </div>
            </div>

            {/* Success Message */}
            {message && (
                <div className="flex items-start gap-3 rounded-xl border border-[#5EADB4]/40 bg-[#BCE2EA]/30 p-4">
                    <span className="font-bold text-[#22666C]">✓</span>
                    <p className="text-sm font-medium text-[#22666C]">
                        {message}
                    </p>
                </div>
            )}

            {/* Error Message */}
            {error && (
                <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4">
                    <span className="font-bold text-red-600">!</span>
                    <p className="text-sm text-red-700">{error}</p>
                </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
                {/* Weekly Working Hours */}
                <div className="overflow-hidden rounded-2xl border border-[#E8DCD2] bg-white">
                    <div className="flex items-center justify-between gap-3 bg-[#FEF2E8]/70 p-4 sm:p-5">
                        <div className="flex min-w-0 items-center gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FF7F24] text-xl text-white">
                                ◷
                            </div>

                            <div className="min-w-0">
                                <h3 className="font-bold text-[#111111]">
                                    Weekly Working Hours
                                </h3>

                                <p className="mt-0.5 text-xs text-[#777777]">
                                    Select the days and hours when clients can book sessions.
                                </p>
                            </div>
                        </div>

                        {renderCollapseButton("weekly")}
                    </div>

                    {!collapsedSections.weekly && (
                        <div className="space-y-3 border-t border-[#E8DCD2] p-4 sm:p-5">
                            {weeklySchedule.map((day) => (
                                <div
                                    key={day.day}
                                    className={`grid grid-cols-1 items-center gap-4 rounded-xl border p-4 transition sm:grid-cols-2 lg:grid-cols-[130px_110px_1fr_1fr] ${
                                        day.isAvailable
                                            ? "border-[#E8DCD2] bg-white"
                                            : "border-[#E8DCD2] bg-[#F5F5F5]/70"
                                    }`}
                                >
                                    <p className="font-bold text-[#111111]">
                                        {days[day.day]}
                                    </p>

                                    <label className="flex cursor-pointer items-center gap-2 text-sm text-[#333333]">
                                        <input
                                            type="checkbox"
                                            checked={day.isAvailable}
                                            onChange={(e) =>
                                                updateDay(
                                                    day.day,
                                                    "isAvailable",
                                                    e.target.checked
                                                )
                                            }
                                            className="h-4 w-4 cursor-pointer accent-[#FF7F24]"
                                        />

                                        <span className="font-medium">
                                            Available
                                        </span>
                                    </label>

                                    <div>
                                        <label className="mb-2 block text-xs font-semibold text-[#777777]">
                                            Start Time
                                        </label>

                                        <input
                                            type="time"
                                            value={day.startTime}
                                            disabled={!day.isAvailable}
                                            onChange={(e) =>
                                                updateDay(
                                                    day.day,
                                                    "startTime",
                                                    e.target.value
                                                )
                                            }
                                            className={inputClass}
                                        />
                                    </div>

                                    <div>
                                        <label className="mb-2 block text-xs font-semibold text-[#777777]">
                                            End Time
                                        </label>

                                        <input
                                            type="time"
                                            value={day.endTime}
                                            disabled={!day.isAvailable}
                                            onChange={(e) =>
                                                updateDay(
                                                    day.day,
                                                    "endTime",
                                                    e.target.value
                                                )
                                            }
                                            className={inputClass}
                                        />
                                    </div>
                                </div>
                            ))}

                            <p className="pt-1 text-xs text-[#777777]">
                                Unavailable days will not appear as bookable days to clients.
                            </p>
                        </div>
                    )}
                </div>

                {/* Appointment Preferences */}
                <div className="overflow-hidden rounded-2xl border border-[#E8DCD2] bg-white">
                    <div className="flex items-center justify-between gap-3 bg-[#BCE2EA]/30 p-4 sm:p-5">
                        <div className="flex min-w-0 items-center gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#5EADB4] text-lg text-white">
                                ⚙
                            </div>

                            <div className="min-w-0">
                                <h3 className="font-bold text-[#111111]">
                                    Appointment Preferences
                                </h3>

                                <p className="mt-0.5 text-xs text-[#777777]">
                                    Set your default session duration and break time.
                                </p>
                            </div>
                        </div>

                        {renderCollapseButton("preferences")}
                    </div>

                    {!collapsedSections.preferences && (
                        <div className="grid grid-cols-1 gap-5 border-t border-[#E8DCD2] p-4 sm:grid-cols-2 sm:p-5">
                            <div>
                                <label className="mb-2 block text-sm font-semibold text-[#111111]">
                                    Session Duration
                                </label>

                                <select
                                    value={sessionDuration}
                                    onChange={(e) =>
                                        setSessionDuration(e.target.value)
                                    }
                                    className={inputClass}
                                >
                                    <option value={30}>30 minutes</option>
                                    <option value={45}>45 minutes</option>
                                    <option value={60}>60 minutes</option>
                                    <option value={90}>90 minutes</option>
                                    <option value={120}>120 minutes</option>
                                </select>
                            </div>

                            <div>
                                <label className="mb-2 block text-sm font-semibold text-[#111111]">
                                    Buffer Between Sessions
                                </label>

                                <select
                                    value={bufferTime}
                                    onChange={(e) =>
                                        setBufferTime(e.target.value)
                                    }
                                    className={inputClass}
                                >
                                    <option value={0}>No buffer</option>
                                    <option value={5}>5 minutes</option>
                                    <option value={10}>10 minutes</option>
                                    <option value={15}>15 minutes</option>
                                    <option value={20}>20 minutes</option>
                                    <option value={30}>30 minutes</option>
                                </select>
                            </div>
                        </div>
                    )}
                </div>

                {/* Save Button */}
                <div className="flex flex-col gap-4 border-t border-[#E8DCD2] pt-5 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-xs text-[#777777]">
                        Remember to save your changes after updating your schedule.
                    </p>

                    <button
                        type="submit"
                        disabled={saving}
                        style={{ color: "#FFFFFF" }}
                        className="w-full rounded-xl bg-[#FF7F24] px-8 py-3 text-sm font-bold text-white shadow-sm transition duration-200 hover:bg-[#111111] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                    >
                        {saving ? "Saving..." : "Save Availability"}
                    </button>
                </div>
            </form>
        </section>
    );
}

export default AvailabilitySettings;
