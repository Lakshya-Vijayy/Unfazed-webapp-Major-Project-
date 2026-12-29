import { useEffect, useState } from "react";
import axiosInstance from "../../api/axiosInstance";

const inputClass =
    "w-full p-3 rounded-xl bg-white border border-[#E8D8CC] text-[#111111] outline-none focus:border-[#5EADB4] focus:ring-2 focus:ring-[#5EADB4]/20 disabled:opacity-50 transition";

function CreateAppointment() {
    const [clients, setClients] = useState([]);
    const [services, setServices] = useState([]);
    const [therapistSlug, setTherapistSlug] = useState("");

    const [formData, setFormData] = useState({
        clientId: "",
        serviceId: "",
        date: "",
        selectedSlot: "",
        clientPackageId: "",
    });

    const [slots, setSlots] = useState([]);
    const [activePackages, setActivePackages] = useState([]);
    const [timezone, setTimezone] = useState("Asia/Kolkata");

    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const [slotsLoading, setSlotsLoading] = useState(false);
    const [packagesLoading, setPackagesLoading] = useState(false);

    const [collapsedSections, setCollapsedSections] = useState({
        client: false,
        session: false,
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

    useEffect(() => {
        const fetchInitialData = async () => {
            try {
                const [
                    clientsResponse,
                    profileResponse,
                    servicesResponse,
                ] = await Promise.all([
                    axiosInstance.get("/clients"),
                    axiosInstance.get("/therapists/me"),
                    axiosInstance.get("/services"),
                ]);

                setClients(clientsResponse.data.data || []);
                setTherapistSlug(profileResponse.data.data.slug);

                const activeServices = (
                    servicesResponse.data.data || []
                ).filter((service) => service.isActive);

                setServices(activeServices);
            } catch (err) {
                setError(
                    err.response?.data?.message ||
                    "Unable to load appointment details"
                );
            }
        };

        fetchInitialData();
    }, []);

    useEffect(() => {
        if (!formData.clientId) {
            setActivePackages([]);
            return;
        }

        const fetchActivePackages = async () => {
            setPackagesLoading(true);
            setActivePackages([]);

            try {
                const response = await axiosInstance.get(
                    `/session-packages/client/${formData.clientId}/active`
                );

                setActivePackages(response.data.data || []);
            } catch (err) {
                setError(
                    err.response?.data?.message ||
                    "Unable to load client packages"
                );
            } finally {
                setPackagesLoading(false);
            }
        };

        fetchActivePackages();
    }, [formData.clientId]);

    useEffect(() => {
        if (
            !formData.date ||
            !therapistSlug ||
            !formData.serviceId
        ) {
            setSlots([]);
            return;
        }

        const fetchSlots = async () => {
            setSlotsLoading(true);
            setSlots([]);

            setFormData((previous) => ({
                ...previous,
                selectedSlot: "",
            }));

            setError("");

            try {
                const response = await axiosInstance.get(
                    `/sessions/public/${therapistSlug}/slots`,
                    {
                        params: {
                            date: formData.date,
                            serviceId: formData.serviceId,
                        },
                    }
                );

                setSlots(response.data.data || []);
                setTimezone(
                    response.data.timezone || "Asia/Kolkata"
                );
            } catch (err) {
                setError(
                    err.response?.data?.message ||
                    "Unable to load available slots"
                );
            } finally {
                setSlotsLoading(false);
            }
        };

        fetchSlots();
    }, [
        formData.date,
        formData.serviceId,
        therapistSlug,
    ]);

    const handleChange = (e) => {
        const { name, value } = e.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value,
            ...(name === "serviceId" || name === "date"
                ? { selectedSlot: "" }
                : {}),
            ...(name === "clientId"
                ? { clientPackageId: "" }
                : {}),
        }));

        setMessage("");
        setError("");
    };

    const formatTime = (dateTime) => {
        return new Intl.DateTimeFormat("en-IN", {
            timeZone: timezone,
            hour: "2-digit",
            minute: "2-digit",
            hour12: true,
        }).format(new Date(dateTime));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        setMessage("");
        setError("");

        if (!formData.serviceId) {
            setError("Please select a service");
            return;
        }

        if (!formData.selectedSlot) {
            setError("Please select an available time slot");
            return;
        }

        const selectedSlot = slots.find(
            (slot) =>
                slot.startDateTime === formData.selectedSlot
        );

        if (!selectedSlot) {
            setError("Please select a valid available slot");
            return;
        }

        setLoading(true);

        try {
            await axiosInstance.post("/sessions", {
                clientId: formData.clientId,
                serviceId: formData.serviceId,
                startTime: selectedSlot.startDateTime,
                clientPackageId: formData.clientPackageId || null,
            });

            setMessage("Appointment created successfully!");

            setFormData({
                clientId: "",
                serviceId: "",
                date: "",
                selectedSlot: "",
                clientPackageId: "",
            });

            setSlots([]);
            setActivePackages([]);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to create appointment"
            );
        } finally {
            setLoading(false);
        }
    };

    const selectedService = services.find(
        (service) => service._id === formData.serviceId
    );

    const selectedPackage = activePackages.find(
        (item) => item._id === formData.clientPackageId
    );

    return (
        <section className="bg-white border border-[#F3DCCB] rounded-2xl p-5 sm:p-6 shadow-sm">
            <div className="mb-6">
                <h2 className="text-xl font-bold text-[#111111]">
                    Create Appointment
                </h2>

                <p className="text-[#777777] text-sm mt-1">
                    Book a session for one of your existing clients.
                </p>
            </div>

            {message && (
                <p className="text-[#287D61] text-sm bg-[#EAF7F0] border border-[#B9E3CE] rounded-xl p-4 mb-5">
                    {message}
                </p>
            )}

            {error && (
                <p className="text-red-600 text-sm bg-red-50 border border-red-200 rounded-xl p-4 mb-5">
                    {error}
                </p>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">

                {/* CLIENT DETAILS */}
                <div className="bg-[#FEF2E8] border border-[#F3DCCB] rounded-xl p-4 sm:p-5 space-y-5">
                    <div className="flex items-center justify-between gap-3">
                        <div>
                            <h3 className="font-semibold text-[#111111]">
                                Client Details
                            </h3>

                            <p className="text-xs text-[#888888] mt-1">
                                Select a client and their session package.
                            </p>
                        </div>

                        {renderCollapseButton("client", "Client Details")}
                    </div>

                    {!collapsedSections.client && (
                        <div className="space-y-5">
                            <div>
                                <label className="block mb-2 text-sm font-medium text-[#333333]">
                                    Select Client
                                </label>

                                <select
                                    name="clientId"
                                    value={formData.clientId}
                                    onChange={handleChange}
                                    required
                                    className={inputClass}
                                >
                                    <option value="">
                                        Choose a client
                                    </option>

                                    {clients.map((client) => (
                                        <option
                                            key={client._id}
                                            value={client._id}
                                        >
                                            {client.name}
                                        </option>
                                    ))}
                                </select>

                                {clients.length === 0 && (
                                    <p className="text-[#C47A20] text-sm mt-2">
                                        No clients are available yet.
                                    </p>
                                )}
                            </div>

                            {formData.clientId && (
                                <div>
                                    <label className="block mb-2 text-sm font-medium text-[#333333]">
                                        Session Package (Optional)
                                    </label>

                                    {packagesLoading ? (
                                        <p className="text-[#777777] text-sm">
                                            Loading client packages...
                                        </p>
                                    ) : (
                                        <>
                                            <select
                                                name="clientPackageId"
                                                value={formData.clientPackageId}
                                                onChange={handleChange}
                                                className={inputClass}
                                            >
                                                <option value="">
                                                    No package (regular appointment)
                                                </option>

                                                {activePackages.map((clientPackage) => (
                                                    <option
                                                        key={clientPackage._id}
                                                        value={clientPackage._id}
                                                    >
                                                        {clientPackage.packageId?.name ||
                                                            "Session Package"}
                                                        {" - "}
                                                        {clientPackage.remainingSessions}{" "}
                                                        sessions remaining
                                                    </option>
                                                ))}
                                            </select>

                                            {activePackages.length === 0 && (
                                                <p className="text-[#777777] text-sm mt-2">
                                                    This client has no active packages.
                                                </p>
                                            )}

                                            {selectedPackage && (
                                                <div className="mt-4 p-4 rounded-xl bg-white border border-[#E8D8CC] space-y-3">
                                                    <p className="font-semibold text-[#111111]">
                                                        {selectedPackage.packageId?.name}
                                                    </p>

                                                    <div className="grid grid-cols-2 gap-3 text-sm">
                                                        <div>
                                                            <p className="text-[#888888]">
                                                                Total sessions
                                                            </p>
                                                            <p className="text-[#111111] mt-1 font-medium">
                                                                {selectedPackage.totalSessions}
                                                            </p>
                                                        </div>

                                                        <div>
                                                            <p className="text-[#888888]">
                                                                Used sessions
                                                            </p>
                                                            <p className="text-[#111111] mt-1 font-medium">
                                                                {selectedPackage.usedSessions}
                                                            </p>
                                                        </div>

                                                        <div>
                                                            <p className="text-[#888888]">
                                                                Remaining sessions
                                                            </p>
                                                            <p className="text-[#287D61] font-semibold mt-1">
                                                                {selectedPackage.remainingSessions}
                                                            </p>
                                                        </div>

                                                        <div>
                                                            <p className="text-[#888888]">
                                                                Expiry date
                                                            </p>
                                                            <p className="text-[#111111] mt-1 font-medium">
                                                                {new Date(
                                                                    selectedPackage.expiryDate
                                                                ).toLocaleDateString("en-IN")}
                                                            </p>
                                                        </div>
                                                    </div>
                                                </div>
                                            )}
                                        </>
                                    )}
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {/* SESSION DETAILS */}
                <div className="bg-[#FEF2E8] border border-[#F3DCCB] rounded-xl p-4 sm:p-5 space-y-5">
                    <div className="flex items-center justify-between gap-3">
                        <div>
                            <h3 className="font-semibold text-[#111111]">
                                Session Details
                            </h3>

                            <p className="text-xs text-[#888888] mt-1">
                                Choose a service, date and available time.
                            </p>
                        </div>

                        {renderCollapseButton("session", "Session Details")}
                    </div>

                    {!collapsedSections.session && (
                        <div className="space-y-5">
                            <div>
                                <label className="block mb-2 text-sm font-medium text-[#333333]">
                                    Select Service
                                </label>

                                <select
                                    name="serviceId"
                                    value={formData.serviceId}
                                    onChange={handleChange}
                                    required
                                    className={inputClass}
                                >
                                    <option value="">
                                        Choose a service
                                    </option>

                                    {services.map((service) => (
                                        <option
                                            key={service._id}
                                            value={service._id}
                                        >
                                            {service.name} - {service.duration} mins
                                        </option>
                                    ))}
                                </select>

                                {services.length === 0 && (
                                    <p className="text-[#C47A20] text-sm mt-2">
                                        No active services available. Please create a service first.
                                    </p>
                                )}
                            </div>

                            {selectedService && (
                                <div className="p-4 rounded-xl bg-white border border-[#E8D8CC]">
                                    <p className="font-semibold text-[#111111]">
                                        {selectedService.name}
                                    </p>

                                    <div className="grid grid-cols-2 gap-3 mt-3 text-sm">
                                        <div>
                                            <p className="text-[#888888]">
                                                Duration
                                            </p>
                                            <p className="text-[#333333] mt-1">
                                                {selectedService.duration} minutes
                                            </p>
                                        </div>

                                        <div>
                                            <p className="text-[#888888]">
                                                Price
                                            </p>
                                            <p className="text-[#FF7F24] font-semibold mt-1">
                                                ₹{(selectedService.price / 100).toFixed(2)}
                                            </p>
                                        </div>

                                        <div>
                                            <p className="text-[#888888]">
                                                Session type
                                            </p>
                                            <p className="text-[#333333] mt-1 capitalize">
                                                {selectedService.sessionType}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            )}

                            <div>
                                <label className="block mb-2 text-sm font-medium text-[#333333]">
                                    Appointment Date
                                </label>

                                <input
                                    type="date"
                                    name="date"
                                    value={formData.date}
                                    onChange={handleChange}
                                    min={new Date().toLocaleDateString("en-CA")}
                                    required
                                    disabled={!formData.serviceId}
                                    className={inputClass}
                                />
                            </div>

                            {formData.date && formData.serviceId && (
                                <div>
                                    <label className="block mb-2 text-sm font-medium text-[#333333]">
                                        Available Time Slots
                                    </label>

                                    {slotsLoading ? (
                                        <p className="text-[#777777] text-sm">
                                            Loading available slots...
                                        </p>
                                    ) : slots.length === 0 ? (
                                        <p className="text-[#C47A20] text-sm bg-[#FFF8EB] border border-[#F5D9A8] rounded-xl p-4">
                                            No available slots for this date.
                                        </p>
                                    ) : (
                                        <select
                                            name="selectedSlot"
                                            value={formData.selectedSlot}
                                            onChange={handleChange}
                                            required
                                            className={inputClass}
                                        >
                                            <option value="">
                                                Choose a time slot
                                            </option>

                                            {slots.map((slot) => (
                                                <option
                                                    key={slot.startDateTime}
                                                    value={slot.startDateTime}
                                                >
                                                    {formatTime(slot.startDateTime)}
                                                    {" - "}
                                                    {formatTime(slot.endDateTime)}
                                                </option>
                                            ))}
                                        </select>
                                    )}
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {/* SUBMIT BUTTON */}
                <button
                    type="submit"
                    disabled={
                        loading ||
                        slotsLoading ||
                        packagesLoading ||
                        clients.length === 0 ||
                        services.length === 0 ||
                        !formData.clientId ||
                        !formData.serviceId ||
                        !formData.selectedSlot
                    }
                    className="w-full bg-[#FF7F24] hover:bg-[#111111] disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold p-3.5 rounded-xl transition duration-200"
                    style={{ color: "#FFFFFF" }}
                >
                    {loading ? "Creating..." : "Create Appointment"}
                </button>
            </form>
        </section>
    );
}

export default CreateAppointment;
