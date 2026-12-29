import { useEffect, useState } from "react";
import axiosInstance from "../../api/axiosInstance";

const initialForm = {
    name: "",
    totalSessions: "3",
    pricePerSession: "",
    validityDays: "30",
};

const inputClass =
    "w-full rounded-xl border border-[#BCE2EA] bg-white px-4 py-3 text-[#111111] outline-none transition placeholder:text-gray-400 focus:border-[#5EADB4] focus:ring-2 focus:ring-[#5EADB4]/20";

function SessionPackages() {
    const [packages, setPackages] = useState([]);
    const [formData, setFormData] = useState(initialForm);
    const [editingId, setEditingId] = useState(null);
    const [expandedPackages, setExpandedPackages] = useState([]);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const fetchPackages = async () => {
        try {
            setLoading(true);

            const response = await axiosInstance.get("/session-packages");

            const result = response.data.data;
            setPackages(Array.isArray(result) ? result : result?.packages || []);
        } catch (err) {
            console.error("Package loading failed:", err);
            setError(
                err.response?.data?.message ||
                "Unable to load session packages."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchPackages();
    }, []);

    const togglePackage = (id) => {
        setExpandedPackages((previous) =>
            previous.includes(id)
                ? previous.filter((itemId) => itemId !== id)
                : [...previous, id]
        );
    };

    const handleChange = (event) => {
        const { name, value } = event.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value,
        }));
    };

    const resetForm = () => {
        setFormData(initialForm);
        setEditingId(null);
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        setError("");
        setSuccess("");

        const price = Number(formData.pricePerSession);
        const sessions = Number(formData.totalSessions);
        const validity = Number(formData.validityDays);

        if (!formData.name.trim()) {
            setError("Package name is required.");
            return;
        }

        if (!Number.isFinite(price) || price <= 0) {
            setError("Enter a valid price per session.");
            return;
        }

        if (!Number.isInteger(sessions) || ![3, 6, 12].includes(sessions)) {
            setError("Select a valid number of sessions.");
            return;
        }

        if (!Number.isInteger(validity) || validity <= 0) {
            setError("Enter a valid package validity.");
            return;
        }

        try {
            setSaving(true);

            const payload = {
                name: formData.name.trim(),
                totalSessions: sessions,
                pricePerSession: Math.round(price * 100),
                validityDays: validity,
            };

            if (editingId) {
                await axiosInstance.put(
                    `/session-packages/${editingId}`,
                    payload
                );

                setSuccess("Package updated successfully!");
            } else {
                await axiosInstance.post("/session-packages", payload);

                setSuccess("Package created successfully!");
            }

            resetForm();
            await fetchPackages();
        } catch (err) {
            console.error("Package save failed:", err);

            setError(
                err.response?.data?.message ||
                "Unable to save the package."
            );
        } finally {
            setSaving(false);
        }
    };

    const handleEdit = (item) => {
        setFormData({
            name: item.name || "",
            totalSessions: String(item.totalSessions),
            pricePerSession: String(item.pricePerSession / 100),
            validityDays: String(item.validityDays),
        });

        setEditingId(item._id);
        setError("");
        setSuccess("");

        setExpandedPackages((previous) =>
            previous.includes(item._id)
                ? previous
                : [...previous, item._id]
        );

        document.getElementById("package-form")?.scrollIntoView({
            behavior: "smooth",
            block: "start",
        });
    };

    const handleToggleStatus = async (item) => {
        try {
            setError("");
            setSuccess("");

            await axiosInstance.put(`/session-packages/${item._id}`, {
                isActive: !item.isActive,
            });

            setSuccess(
                item.isActive
                    ? "Package deactivated successfully."
                    : "Package activated successfully."
            );

            await fetchPackages();
        } catch (err) {
            console.error("Package status update failed:", err);

            setError(
                err.response?.data?.message ||
                "Unable to update package status."
            );
        }
    };

    return (
        <section className="space-y-7 rounded-2xl border border-[#BCE2EA] bg-white p-5 shadow-sm sm:p-7">

            {/* Header */}
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                    <div className="flex items-center gap-2">
                        <span className="h-8 w-1.5 rounded-full bg-[#FF7F24]" />
                        <h2 className="text-xl font-bold text-[#111111]">
                            Session Packages
                        </h2>
                    </div>

                    <p className="mt-2 text-sm text-gray-500">
                        Create and manage prepaid therapy session packages.
                    </p>
                </div>

                <div className="rounded-xl border border-[#FAD7BE] bg-[#FEF2E8] px-5 py-3">
                    <p className="text-xs font-medium text-gray-600">
                        Total packages
                    </p>
                    <p className="mt-1 text-2xl font-bold text-[#FAA21E]">
                        {packages.length}
                    </p>
                </div>
            </div>

            {/* Package Form */}
            <form
                id="package-form"
                onSubmit={handleSubmit}
                className="space-y-5 rounded-2xl border border-[#FAD7BE] bg-[#FEF2E8]/60 p-5 sm:p-6"
            >
                <div>
                    <h3 className="text-lg font-bold text-[#111111]">
                        {editingId ? "Edit Package" : "Create New Package"}
                    </h3>
                    <p className="mt-1 text-sm text-gray-500">
                        Set the package details and pricing.
                    </p>
                </div>

                <div>
                    <label className="mb-2 block text-sm font-semibold text-[#111111]">
                        Package Name
                    </label>

                    <input
                        type="text"
                        name="name"
                        value={formData.name}
                        onChange={handleChange}
                        placeholder="e.g. Wellness Starter Package"
                        required
                        className={inputClass}
                    />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                        <label className="mb-2 block text-sm font-semibold text-[#111111]">
                            Number of Sessions
                        </label>

                        <select
                            name="totalSessions"
                            value={formData.totalSessions}
                            onChange={handleChange}
                            className={inputClass}
                        >
                            <option value="3">3 Sessions</option>
                            <option value="6">6 Sessions</option>
                            <option value="12">12 Sessions</option>
                        </select>
                    </div>

                    <div>
                        <label className="mb-2 block text-sm font-semibold text-[#111111]">
                            Price Per Session (₹)
                        </label>

                        <input
                            type="number"
                            name="pricePerSession"
                            value={formData.pricePerSession}
                            onChange={handleChange}
                            placeholder="e.g. 1000"
                            min="1"
                            step="0.01"
                            required
                            className={inputClass}
                        />
                    </div>

                    <div>
                        <label className="mb-2 block text-sm font-semibold text-[#111111]">
                            Validity (Days)
                        </label>

                        <input
                            type="number"
                            name="validityDays"
                            value={formData.validityDays}
                            onChange={handleChange}
                            min="1"
                            required
                            className={inputClass}
                        />
                    </div>
                </div>

                {formData.pricePerSession && (
                    <div className="rounded-xl border border-[#FAD7BE] bg-white p-4">
                        <p className="text-sm font-medium text-gray-500">
                            Total package price
                        </p>

                        <p className="mt-1 text-2xl font-bold text-[#FAA21E]">
                            ₹
                            {(
                                Number(formData.pricePerSession) *
                                Number(formData.totalSessions)
                            ).toLocaleString("en-IN", {
                                maximumFractionDigits: 2,
                            })}
                        </p>
                    </div>
                )}

                <div className="flex flex-wrap gap-3">
                    <button
                        type="submit"
                        disabled={saving}
                        className="rounded-xl bg-[#FF7F24] px-6 py-3 font-semibold text-white transition hover:bg-[#111111] disabled:cursor-not-allowed disabled:opacity-50"
                        style={{ color: "#FFFFFF" }}
                    >
                        {saving
                            ? "Saving..."
                            : editingId
                                ? "Update Package"
                                : "Create Package"}
                    </button>

                    {editingId && (
                        <button
                            type="button"
                            onClick={resetForm}
                            disabled={saving}
                            className="rounded-xl border border-gray-300 bg-white px-6 py-3 font-semibold text-[#111111] transition hover:border-[#111111] hover:bg-[#111111] hover:text-white disabled:opacity-50"
                        >
                            Cancel Edit
                        </button>
                    )}
                </div>
            </form>

            {/* Feedback */}
            {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                    {error}
                </div>
            )}

            {success && (
                <div className="rounded-xl border border-[#BCE2EA] bg-[#BCE2EA]/30 p-4 text-sm font-medium text-[#22666C]">
                    {success}
                </div>
            )}

            {/* Package List */}
            <div className="space-y-4">
                <div>
                    <h3 className="text-lg font-bold text-[#111111]">
                        Your Packages
                    </h3>
                    <p className="mt-1 text-sm text-gray-500">
                        Expand a package to view its details and manage it.
                    </p>
                </div>

                {loading ? (
                    <p className="py-8 text-center text-sm text-gray-500">
                        Loading packages...
                    </p>
                ) : packages.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-[#BCE2EA] bg-[#FEF2E8]/40 p-8 text-center">
                        <p className="font-semibold text-[#111111]">
                            No packages created yet.
                        </p>
                        <p className="mt-1 text-sm text-gray-500">
                            Create your first package using the form above.
                        </p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
                        {packages.map((item) => {
                            const isExpanded = expandedPackages.includes(item._id);

                            return (
                                <article
                                    key={item._id}
                                    className="overflow-hidden rounded-2xl border border-[#FAD7BE] bg-white shadow-sm transition hover:shadow-md"
                                >
                                    {/* Always visible card header */}
                                    <div className="flex items-center justify-between gap-3 p-5">
                                        <div className="min-w-0">
                                            <h4 className="truncate font-bold text-[#111111]">
                                                {item.name}
                                            </h4>

                                            <p className="mt-1 text-sm text-gray-500">
                                                {item.totalSessions} sessions
                                            </p>

                                            <p className="mt-2 text-xl font-bold text-[#FAA21E]">
                                                ₹
                                                {(item.totalPrice / 100).toLocaleString(
                                                    "en-IN",
                                                    { maximumFractionDigits: 2 }
                                                )}
                                            </p>
                                        </div>

                                        <div className="flex shrink-0 flex-col items-end gap-3">
                                            <span
                                                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                                    item.isActive
                                                        ? "bg-[#BCE2EA]/40 text-[#22666C]"
                                                        : "bg-gray-100 text-gray-500"
                                                }`}
                                            >
                                                {item.isActive ? "Active" : "Inactive"}
                                            </span>

                                            <button
                                                type="button"
                                                onClick={() => togglePackage(item._id)}
                                                aria-expanded={isExpanded}
                                                aria-label={
                                                    isExpanded
                                                        ? `Collapse ${item.name}`
                                                        : `Expand ${item.name}`
                                                }
                                                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#FF7F24] bg-[#FEF2E8] text-xl font-bold text-[#FF7F24] transition hover:bg-[#FF7F24] hover:text-white"
                                                style={{
                                                    color: isExpanded ? "#FFFFFF" : "#FF7F24",
                                                    backgroundColor: isExpanded ? "#FF7F24" : "#FEF2E8",
                                                }}
                                            >
                                                {isExpanded ? "−" : "+"}
                                            </button>
                                        </div>
                                    </div>

                                    {/* Expandable details */}
                                    {isExpanded && (
                                        <div className="space-y-4 border-t border-[#FAD7BE] bg-[#FEF2E8]/40 p-5">
                                            <div className="space-y-2">
                                                <div className="flex items-center justify-between gap-2 text-sm">
                                                    <span className="text-gray-500">
                                                        Number of sessions
                                                    </span>
                                                    <span className="font-semibold text-[#111111]">
                                                        {item.totalSessions}
                                                    </span>
                                                </div>

                                                <div className="flex items-center justify-between gap-2 text-sm">
                                                    <span className="text-gray-500">
                                                        Price per session
                                                    </span>
                                                    <span className="font-semibold text-[#111111]">
                                                        ₹
                                                        {(item.pricePerSession / 100).toLocaleString(
                                                            "en-IN",
                                                            { maximumFractionDigits: 2 }
                                                        )}
                                                    </span>
                                                </div>

                                                <div className="flex items-center justify-between gap-2 text-sm">
                                                    <span className="text-gray-500">
                                                        Total package price
                                                    </span>
                                                    <span className="font-bold text-[#FAA21E]">
                                                        ₹
                                                        {(item.totalPrice / 100).toLocaleString(
                                                            "en-IN",
                                                            { maximumFractionDigits: 2 }
                                                        )}
                                                    </span>
                                                </div>

                                                <div className="flex items-center justify-between gap-2 text-sm">
                                                    <span className="text-gray-500">
                                                        Validity
                                                    </span>
                                                    <span className="font-semibold text-[#111111]">
                                                        {item.validityDays} days
                                                    </span>
                                                </div>
                                            </div>

                                            <div className="flex flex-wrap gap-2 border-t border-[#FAD7BE] pt-4">
                                                <button
                                                    type="button"
                                                    onClick={() => handleEdit(item)}
                                                    className="flex-1 rounded-lg bg-[#FF7F24] px-3 py-2.5 text-sm font-semibold text-white transition hover:bg-[#111111]"
                                                    style={{ color: "#FFFFFF" }}
                                                >
                                                    Edit
                                                </button>

                                                <button
                                                    type="button"
                                                    onClick={() => handleToggleStatus(item)}
                                                    className={`flex-1 rounded-lg px-3 py-2.5 text-sm font-semibold transition ${
                                                        item.isActive
                                                            ? "border border-red-200 bg-red-50 text-red-600 hover:bg-red-100"
                                                            : "border border-[#BCE2EA] bg-[#BCE2EA]/40 text-[#22666C] hover:bg-[#BCE2EA]"
                                                    }`}
                                                >
                                                    {item.isActive ? "Deactivate" : "Activate"}
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </article>
                            );
                        })}
                    </div>
                )}
            </div>
        </section>
    );
}

export default SessionPackages;
