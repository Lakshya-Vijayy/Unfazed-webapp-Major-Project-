import { useEffect, useState } from "react";
import axiosInstance from "../../api/axiosInstance";

const initialForm = {
    date: "",
    isBlocked: true,
    startTime: "09:00",
    endTime: "17:00",
    note: "",
};

const inputClass =
    "w-full p-3 rounded-xl bg-white border border-[#E8D8CC] text-[#111111] outline-none focus:border-[#5EADB4] focus:ring-2 focus:ring-[#5EADB4]/20 transition";

function ScheduleOverrides() {
    const [overrides, setOverrides] = useState([]);
    const [formData, setFormData] = useState(initialForm);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    const [collapsedSections, setCollapsedSections] = useState({
        form: false,
        saved: false,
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

    const fetchOverrides = async () => {
        try {
            const response = await axiosInstance.get("/schedule-overrides");
            setOverrides(response.data.data);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load schedule overrides"
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchOverrides();
    }, []);

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;

        setFormData((previous) => ({
            ...previous,
            [name]: type === "checkbox" ? checked : value,
        }));

        setError("");
        setMessage("");
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        setError("");
        setMessage("");

        if (!formData.date) {
            setError("Please select a date.");
            return;
        }

        if (
            !formData.isBlocked &&
            (!formData.startTime ||
                !formData.endTime ||
                formData.startTime >= formData.endTime)
        ) {
            setError("Please enter valid working hours.");
            return;
        }

        setSaving(true);

        try {
            await axiosInstance.put("/schedule-overrides", formData);

            setMessage("Schedule override saved successfully!");
            setFormData(initialForm);

            await fetchOverrides();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to save schedule override"
            );
        } finally {
            setSaving(false);
        }
    };

    const formatDate = (date) => {
        return new Intl.DateTimeFormat("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            timeZone: "Asia/Kolkata",
        }).format(new Date(`${date}T00:00:00+05:30`));
    };

    if (loading) {
        return (
            <section className="bg-white border border-[#F3DCCB] rounded-2xl p-6 shadow-sm">
                <p className="text-[#777777] text-center py-8">
                    Loading schedule overrides...
                </p>
            </section>
        );
    }

    return (
        <section className="bg-white border border-[#F3DCCB] rounded-2xl p-5 sm:p-6 space-y-6 shadow-sm">

            {/* HEADER */}
            <div>
                <h2 className="text-xl font-bold text-[#111111]">
                    Schedule Overrides
                </h2>

                <p className="text-[#777777] text-sm mt-1">
                    Manage holidays, leave days and custom working hours.
                </p>
            </div>

            {/* SUCCESS MESSAGE */}
            {message && (
                <p className="p-4 rounded-xl bg-[#EAF7F0] border border-[#B9E3CE] text-[#287D61] text-sm">
                    {message}
                </p>
            )}

            {/* ERROR MESSAGE */}
            {error && (
                <p className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-600 text-sm">
                    {error}
                </p>
            )}

            {/* ADD DATE OVERRIDE */}
            <div className="bg-[#FEF2E8] border border-[#F3DCCB] rounded-xl p-4 sm:p-5 space-y-5">

                <div className="flex items-center justify-between gap-3">
                    <div>
                        <h3 className="text-lg font-semibold text-[#111111]">
                            Add Date Override
                        </h3>

                        <p className="text-[#777777] text-sm mt-1">
                            Block a date or set different working hours.
                        </p>
                    </div>

                    {renderCollapseButton("form", "Add Date Override")}
                </div>

                {!collapsedSections.form && (
                    <form
                        onSubmit={handleSubmit}
                        className="space-y-5"
                    >
                        {/* DATE */}
                        <div>
                            <label className="block mb-2 text-sm font-medium text-[#333333]">
                                Select Date
                            </label>

                            <input
                                type="date"
                                name="date"
                                value={formData.date}
                                onChange={handleChange}
                                min={new Date().toLocaleDateString("en-CA", {
                                    timeZone: "Asia/Kolkata",
                                })}
                                required
                                className={inputClass}
                            />
                        </div>

                        {/* BLOCK DATE */}
                        <label className="flex items-center gap-3 bg-white border border-[#E8D8CC] rounded-xl p-4 cursor-pointer">
                            <input
                                type="checkbox"
                                name="isBlocked"
                                checked={formData.isBlocked}
                                onChange={handleChange}
                                className="w-4 h-4 accent-[#FF7F24]"
                            />

                            <span className="text-[#333333] text-sm font-medium">
                                Block this entire date
                            </span>
                        </label>

                        {/* CUSTOM HOURS */}
                        {!formData.isBlocked && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block mb-2 text-sm font-medium text-[#333333]">
                                        Start Time
                                    </label>

                                    <input
                                        type="time"
                                        name="startTime"
                                        value={formData.startTime}
                                        onChange={handleChange}
                                        required
                                        className={inputClass}
                                    />
                                </div>

                                <div>
                                    <label className="block mb-2 text-sm font-medium text-[#333333]">
                                        End Time
                                    </label>

                                    <input
                                        type="time"
                                        name="endTime"
                                        value={formData.endTime}
                                        onChange={handleChange}
                                        required
                                        className={inputClass}
                                    />
                                </div>
                            </div>
                        )}

                        {/* NOTE */}
                        <div>
                            <label className="block mb-2 text-sm font-medium text-[#333333]">
                                Note
                            </label>

                            <input
                                type="text"
                                name="note"
                                value={formData.note}
                                onChange={handleChange}
                                placeholder="e.g. Personal leave, Holiday"
                                maxLength={200}
                                className={inputClass}
                            />
                        </div>

                        {/* SAVE BUTTON */}
                        <button
                            type="submit"
                            disabled={saving}
                            className="w-full sm:w-auto bg-[#FF7F24] hover:bg-[#111111] disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold px-6 py-3 rounded-xl transition duration-200"
                            style={{ color: "#FFFFFF" }}
                        >
                            {saving ? "Saving..." : "Save Override"}
                        </button>
                    </form>
                )}
            </div>

            {/* SAVED OVERRIDES */}
            <div className="bg-white border border-[#F3DCCB] rounded-xl p-4 sm:p-5 space-y-5">

                <div className="flex items-center justify-between gap-3">
                    <div>
                        <h3 className="text-lg font-semibold text-[#111111]">
                            Saved Overrides
                        </h3>

                        <p className="text-[#777777] text-sm mt-1">
                            Your existing date-specific schedule changes.
                        </p>
                    </div>

                    {renderCollapseButton("saved", "Saved Overrides")}
                </div>

                {!collapsedSections.saved && (
                    <>
                        {overrides.length === 0 ? (
                            <div className="bg-[#FEF2E8] border border-[#F3DCCB] rounded-xl p-8 text-center">
                                <p className="text-[#333333] font-medium">
                                    No schedule overrides configured yet.
                                </p>

                                <p className="text-[#888888] text-sm mt-1">
                                    Your saved holidays and custom hours will appear here.
                                </p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {overrides.map((item) => (
                                    <article
                                        key={item._id}
                                        className="p-5 rounded-xl bg-[#FEF2E8] border border-[#F3DCCB]"
                                    >
                                        <div className="flex flex-col sm:flex-row sm:justify-between gap-3">
                                            <div>
                                                <h4 className="font-semibold text-[#111111]">
                                                    {formatDate(item.date)}
                                                </h4>

                                                <p className="text-sm text-[#777777] mt-1">
                                                    {item.note || "No note added"}
                                                </p>
                                            </div>

                                            <span
                                                className={`self-start text-xs font-semibold px-3 py-1 rounded-full ${
                                                    item.isBlocked
                                                        ? "bg-[#FCE8E6] text-[#B94A48]"
                                                        : "bg-[#EAF7F0] text-[#287D61]"
                                                }`}
                                            >
                                                {item.isBlocked
                                                    ? "Blocked"
                                                    : "Custom Hours"}
                                            </span>
                                        </div>

                                        {!item.isBlocked && (
                                            <p className="text-sm text-[#333333] mt-4 bg-white border border-[#E8D8CC] rounded-lg p-3">
                                                {item.startTime} – {item.endTime}
                                            </p>
                                        )}
                                    </article>
                                ))}
                            </div>
                        )}
                    </>
                )}
            </div>
        </section>
    );
}

export default ScheduleOverrides;
