import { useEffect, useState } from "react";
import axiosInstance from "../../api/axiosInstance";

const initialForm = {
    name: "",
    description: "",
    duration: "60",
    price: "",
    sessionType: "online",
};

const inputClass =
    "w-full bg-white border border-[#E8D8CC] rounded-xl p-3 text-[#111111] outline-none focus:border-[#5EADB4] focus:ring-2 focus:ring-[#5EADB4]/20 transition";

function Services() {
    const [services, setServices] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [formData, setFormData] = useState(initialForm);
    const [editingId, setEditingId] = useState(null);

    const [collapsedSections, setCollapsedSections] = useState({
        form: false,
        services: false,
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
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#FF7F24]/30 bg-white text-[#FF7F24] text-xl font-semibold hover:bg-[#FF7F24] hover:text-white transition"
            >
                {isCollapsed ? "+" : "−"}
            </button>
        );
    };

    const fetchServices = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await axiosInstance.get("/services");
            setServices(response.data.data || []);
        } catch (err) {
            console.error("Failed to load services:", err);
            setError(
                err.response?.data?.message ||
                "Unable to load your services."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchServices();
    }, []);

    const handleChange = (event) => {
        setFormData({
            ...formData,
            [event.target.name]: event.target.value,
        });
    };

    const resetForm = () => {
        setFormData(initialForm);
        setEditingId(null);
        setError("");
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        try {
            setSaving(true);
            setError("");
            setSuccess("");

            const serviceData = {
                name: formData.name.trim(),
                description: formData.description.trim(),
                duration: Number(formData.duration),
                price: Math.round(Number(formData.price) * 100),
                sessionType: formData.sessionType,
            };

            if (editingId) {
                await axiosInstance.put(
                    `/services/${editingId}`,
                    serviceData
                );

                setSuccess("Service updated successfully!");
            } else {
                await axiosInstance.post("/services", serviceData);
                setSuccess("Service created successfully!");
            }

            resetForm();
            await fetchServices();
        } catch (err) {
            console.error("Service save failed:", err);
            setError(
                err.response?.data?.message ||
                "Unable to save service. Please try again."
            );
        } finally {
            setSaving(false);
        }
    };

    const handleEdit = (service) => {
        setEditingId(service._id);

        setFormData({
            name: service.name || "",
            description: service.description || "",
            duration: String(service.duration),
            price: String(service.price / 100),
            sessionType: service.sessionType,
        });

        setError("");
        setSuccess("");

        setCollapsedSections((previous) => ({
            ...previous,
            form: false,
        }));
    };

    const handleToggleStatus = async (service) => {
        try {
            setError("");
            setSuccess("");

            await axiosInstance.put(`/services/${service._id}`, {
                isActive: !service.isActive,
            });

            setSuccess(
                service.isActive
                    ? "Service deactivated successfully."
                    : "Service activated successfully."
            );

            await fetchServices();
        } catch (err) {
            console.error("Service status update failed:", err);
            setError(
                err.response?.data?.message ||
                "Unable to update service status."
            );
        }
    };

    return (
        <section className="bg-white border border-[#F3DCCB] rounded-2xl p-5 sm:p-6 space-y-6 shadow-sm">

            {/* HEADER */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                    <h2 className="text-xl font-bold text-[#111111]">
                        My Services
                    </h2>

                    <p className="text-[#777777] text-sm mt-1">
                        Create and manage the services you offer to clients.
                    </p>
                </div>

                <div className="bg-[#FEF2E8] border border-[#F3DCCB] rounded-xl px-4 py-3">
                    <p className="text-xs text-[#777777]">
                        Total services
                    </p>

                    <p className="text-xl font-bold text-[#FF7F24]">
                        {services.length}
                    </p>
                </div>
            </div>

            {/* CREATE / EDIT SERVICE */}
            <div className="bg-[#FEF2E8] border border-[#F3DCCB] rounded-xl p-4 sm:p-5 space-y-5">

                <div className="flex items-center justify-between gap-3">
                    <div>
                        <h3 className="text-lg font-semibold text-[#111111]">
                            {editingId ? "Edit Service" : "Create New Service"}
                        </h3>

                        <p className="text-xs text-[#777777] mt-1">
                            Add the details, duration and pricing for your service.
                        </p>
                    </div>

                    {renderCollapseButton("form", "Service Form")}
                </div>

                {!collapsedSections.form && (
                    <form
                        onSubmit={handleSubmit}
                        className="bg-white border border-[#F3DCCB] rounded-xl p-5 sm:p-6 space-y-5"
                    >
                        <div>
                            <label className="block text-sm font-medium text-[#333333] mb-2">
                                Service Name
                            </label>

                            <input
                                type="text"
                                name="name"
                                value={formData.name}
                                onChange={handleChange}
                                required
                                maxLength={100}
                                placeholder="e.g. Discovery Call"
                                className={inputClass}
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-[#333333] mb-2">
                                Description
                            </label>

                            <textarea
                                name="description"
                                value={formData.description}
                                onChange={handleChange}
                                rows={3}
                                maxLength={1000}
                                placeholder="Describe what this service includes..."
                                className={inputClass}
                            />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-[#333333] mb-2">
                                    Duration
                                </label>

                                <select
                                    name="duration"
                                    value={formData.duration}
                                    onChange={handleChange}
                                    required
                                    className={inputClass}
                                >
                                    <option value="15">15 minutes</option>
                                    <option value="20">20 minutes</option>
                                    <option value="30">30 minutes</option>
                                    <option value="45">45 minutes</option>
                                    <option value="60">60 minutes</option>
                                    <option value="90">90 minutes</option>
                                    <option value="120">120 minutes</option>
                                </select>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-[#333333] mb-2">
                                    Price (₹)
                                </label>

                                <input
                                    type="number"
                                    name="price"
                                    value={formData.price}
                                    onChange={handleChange}
                                    required
                                    min="0"
                                    step="0.01"
                                    placeholder="299"
                                    className={inputClass}
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-[#333333] mb-2">
                                Session Type
                            </label>

                            <select
                                name="sessionType"
                                value={formData.sessionType}
                                onChange={handleChange}
                                required
                                className={inputClass}
                            >
                                <option value="online">Online</option>
                                <option value="in-person">In-person</option>
                            </select>
                        </div>

                        {error && (
                            <p className="text-red-600 text-sm bg-red-50 border border-red-200 rounded-xl p-4">
                                {error}
                            </p>
                        )}

                        {success && (
                            <p className="text-[#287D61] text-sm bg-[#EAF7F0] border border-[#B9E3CE] rounded-xl p-4">
                                {success}
                            </p>
                        )}

                        <div className="flex flex-wrap gap-3">
                            <button
                                type="submit"
                                disabled={saving}
                                className="bg-[#FF7F24] hover:bg-[#111111] disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold px-5 py-3 rounded-xl transition"
                                style={{ color: "#FFFFFF" }}
                            >
                                {saving
                                    ? "Saving..."
                                    : editingId
                                        ? "Update Service"
                                        : "Create Service"}
                            </button>

                            {editingId && (
                                <button
                                    type="button"
                                    onClick={resetForm}
                                    disabled={saving}
                                    className="bg-white border border-[#E8D8CC] hover:bg-[#FEF2E8] text-[#333333] font-semibold px-5 py-3 rounded-xl transition"
                                >
                                    Cancel
                                </button>
                            )}
                        </div>
                    </form>
                )}
            </div>

            {/* YOUR SERVICES */}
            <div className="bg-[#FEF2E8] border border-[#F3DCCB] rounded-xl p-4 sm:p-5 space-y-5">

                <div className="flex items-center justify-between gap-3">
                    <div>
                        <h3 className="text-lg font-semibold text-[#111111]">
                            Your Services
                        </h3>

                        <p className="text-xs text-[#777777] mt-1">
                            Review and update your currently listed services.
                        </p>
                    </div>

                    {renderCollapseButton("services", "Your Services")}
                </div>

                {!collapsedSections.services && (
                    <>
                        {loading ? (
                            <p className="text-[#777777] text-center py-6">
                                Loading services...
                            </p>
                        ) : services.length === 0 ? (
                            <div className="bg-white border border-[#F3DCCB] rounded-xl p-8 text-center">
                                <p className="text-[#333333] font-medium">
                                    No services created yet.
                                </p>

                                <p className="text-[#777777] text-sm mt-1">
                                    Create your first service using the form above.
                                </p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
                                {services.map((service) => (
                                    <article
                                        key={service._id}
                                        className="bg-white border border-[#F3DCCB] rounded-xl p-5 flex flex-col shadow-sm"
                                    >
                                        <div className="flex flex-col sm:flex-row sm:justify-between gap-3">
                                            <div>
                                                <h4 className="text-lg font-semibold text-[#111111]">
                                                    {service.name}
                                                </h4>

                                                <p className="text-[#777777] text-sm mt-1 capitalize">
                                                    {service.duration} minutes ·{" "}
                                                    {service.sessionType}
                                                </p>
                                            </div>

                                            <div className="flex sm:flex-col items-center sm:items-end gap-2">
                                                <span className="text-[#FF7F24] font-bold">
                                                    ₹{(service.price / 100).toFixed(2)}
                                                </span>

                                                <span
                                                    className={`text-xs px-3 py-1 rounded-full ${
                                                        service.isActive
                                                            ? "bg-[#EAF7F0] text-[#287D61]"
                                                            : "bg-red-50 text-red-600"
                                                    }`}
                                                >
                                                    {service.isActive
                                                        ? "Active"
                                                        : "Inactive"}
                                                </span>
                                            </div>
                                        </div>

                                        {service.description && (
                                            <p className="text-[#555555] text-sm mt-4 leading-relaxed">
                                                {service.description}
                                            </p>
                                        )}

                                        <div className="flex flex-wrap gap-3 mt-auto pt-5">
                                            <button
                                                type="button"
                                                onClick={() => handleEdit(service)}
                                                className="bg-[#FF7F24] hover:bg-[#111111] text-white text-sm font-semibold px-4 py-2.5 rounded-lg transition"
                                                style={{ color: "#FFFFFF" }}
                                            >
                                                Edit
                                            </button>

                                            <button
                                                type="button"
                                                onClick={() => handleToggleStatus(service)}
                                                className={`text-sm font-semibold px-4 py-2.5 rounded-lg transition ${
                                                    service.isActive
                                                        ? "bg-[#FEF2E8] hover:bg-[#FCE2D1] text-[#B94B32] border border-[#F3DCCB]"
                                                        : "bg-[#EAF7F0] hover:bg-[#D8F0E3] text-[#287D61] border border-[#B9E3CE]"
                                                }`}
                                            >
                                                {service.isActive
                                                    ? "Deactivate"
                                                    : "Activate"}
                                            </button>
                                        </div>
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

export default Services;
