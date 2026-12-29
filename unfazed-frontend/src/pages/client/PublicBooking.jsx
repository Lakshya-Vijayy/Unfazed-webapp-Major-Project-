import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axiosInstance from "../../api/axiosInstance";
import clientAxiosInstance from "../../api/clientAxiosInstance";

function TherapistAvatar({ gender, name }) {
    const normalizedGender = ["Male", "Female", "Other"].includes(gender)
        ? gender
        : "Other";

    const avatarColor =
        normalizedGender === "Male"
            ? "#347D87"
            : normalizedGender === "Female"
                ? "#FF7F24"
                : "#B7794B";

    return (
        <div
            className="w-36 h-36 sm:w-44 sm:h-44 rounded-full flex items-center justify-center overflow-hidden shrink-0 shadow-lg"
            style={{ backgroundColor: "#FEF2E8" }}
            role="img"
            aria-label={`${name || "Therapist"} default avatar`}
        >
            <svg
                viewBox="0 0 200 200"
                className="w-full h-full"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
            >
                <circle cx="100" cy="100" r="100" fill="#FEF2E8" />

                <path
                    d="M78 133 L78 158 Q100 174 122 158 L122 133 Z"
                    fill="#D6A17B"
                />

                <path
                    d="M35 200 Q39 158 76 151 Q100 169 124 151 Q161 158 165 200 Z"
                    fill={avatarColor}
                />

                <ellipse
                    cx="100"
                    cy="88"
                    rx="43"
                    ry="53"
                    fill="#E8B994"
                />

                <ellipse cx="57" cy="91" rx="8" ry="13" fill="#E8B994" />
                <ellipse cx="143" cy="91" rx="8" ry="13" fill="#E8B994" />

                {normalizedGender === "Male" && (
                    <>
                        <path
                            d="M57 85 Q49 28 100 30 Q151 28 143 85 L133 65 Q117 49 98 51 Q76 49 65 69 Z"
                            fill="#334155"
                        />
                        <path
                            d="M57 83 Q52 111 65 126 L67 91 Z"
                            fill="#334155"
                        />
                        <path
                            d="M143 83 Q148 111 135 126 L133 91 Z"
                            fill="#334155"
                        />
                    </>
                )}

                {normalizedGender === "Female" && (
                    <>
                        <path
                            d="M56 100 Q42 25 100 25 Q158 25 144 100 L151 151 Q134 162 126 135 L130 78 Q119 51 99 51 Q78 51 69 78 L73 135 Q65 162 49 151 Z"
                            fill="#334155"
                        />
                        <path
                            d="M57 83 Q52 39 100 36 Q144 37 143 83 Q125 59 101 59 Q76 59 57 83 Z"
                            fill="#334155"
                        />
                    </>
                )}

                {normalizedGender === "Other" && (
                    <>
                        <path
                            d="M57 88 Q48 29 100 29 Q152 29 143 88 L135 69 Q119 51 100 52 Q78 51 65 70 Z"
                            fill="#475569"
                        />
                        <path
                            d="M57 83 Q51 112 66 124 L67 91 Z"
                            fill="#475569"
                        />
                        <path
                            d="M143 83 Q149 112 134 124 L133 91 Z"
                            fill="#475569"
                        />
                    </>
                )}

                <ellipse cx="83" cy="91" rx="3" ry="3.5" fill="#334155" />
                <ellipse cx="117" cy="91" rx="3" ry="3.5" fill="#334155" />

                <path
                    d="M100 94 L96 108 Q100 111 104 108"
                    fill="none"
                    stroke="#B87959"
                    strokeWidth="2"
                    strokeLinecap="round"
                />

                <path
                    d="M88 119 Q100 128 112 119"
                    fill="none"
                    stroke="#925B4A"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                />
            </svg>
        </div>
    );
}

function PublicBooking() {
    const { slug } = useParams();
    const navigate = useNavigate();

    const [therapist, setTherapist] = useState(null);
    const [services, setServices] = useState([]);
    const [selectedService, setSelectedService] = useState(null);

    const [packages, setPackages] = useState([]);
    const [packagesLoading, setPackagesLoading] = useState(false);
    const [packageError, setPackageError] = useState("");

    const [selectedDate, setSelectedDate] = useState("");
    const [manualDate, setManualDate] = useState("");
    const [manualDateError, setManualDateError] = useState("");

    const [slots, setSlots] = useState([]);
    const [selectedSlot, setSelectedSlot] = useState(null);

    const [loading, setLoading] = useState(true);
    const [slotsLoading, setSlotsLoading] = useState(false);
    const [authLoading, setAuthLoading] = useState(false);

    const [selectedPackageId, setSelectedPackageId] = useState(null);
    const [savingPackageId, setSavingPackageId] = useState(null);
    const [savedPackageIds, setSavedPackageIds] = useState([]);

    const [error, setError] = useState("");
    const [slotError, setSlotError] = useState("");
    const [authError, setAuthError] = useState("");
    const [saveMessage, setSaveMessage] = useState("");
    const [saveError, setSaveError] = useState("");

    // Fetch therapist profile and services
    useEffect(() => {
        const fetchBookingDetails = async () => {
            try {
                setLoading(true);
                setError("");

                const [therapistResponse, servicesResponse] =
                    await Promise.all([
                        axiosInstance.get(`/therapists/public/${slug}`),
                        axiosInstance.get(`/services/public/${slug}`),
                    ]);

                setTherapist(therapistResponse.data.data);
                setServices(servicesResponse.data.data || []);
            } catch (err) {
                console.error("Failed to load booking details:", err);

                setError(
                    err.response?.data?.message ||
                    "Unable to load therapist details."
                );
            } finally {
                setLoading(false);
            }
        };

        fetchBookingDetails();
    }, [slug]);

    // Fetch active session packages
    useEffect(() => {
        const therapistId = therapist?._id;

        if (!therapistId) return;

        const fetchPackages = async () => {
            try {
                setPackagesLoading(true);
                setPackageError("");
                setPackages([]);

                const response = await axiosInstance.get(
                    `/session-packages/public/${therapistId}`
                );

                const packageData = response.data.data || [];

                setPackages(
                    Array.isArray(packageData) ? packageData : []
                );
            } catch (err) {
                console.error("Failed to fetch packages:", err);

                setPackageError(
                    err.response?.data?.message ||
                    "Unable to load session packages."
                );
            } finally {
                setPackagesLoading(false);
            }
        };

        fetchPackages();
    }, [therapist?._id]);

    // Fetch available time slots
    useEffect(() => {
        if (!selectedService || !selectedDate) {
            setSlots([]);
            setSelectedSlot(null);
            return;
        }

        const fetchSlots = async () => {
            try {
                setSlotsLoading(true);
                setSlotError("");
                setSelectedSlot(null);

                const response = await axiosInstance.get(
                    `/sessions/public/${slug}/slots`,
                    {
                        params: {
                            date: selectedDate,
                            serviceId: selectedService._id,
                        },
                    }
                );

                setSlots(response.data.data || []);
            } catch (err) {
                console.error("Failed to fetch slots:", err);
                setSlots([]);

                setSlotError(
                    err.response?.data?.message ||
                    "Unable to fetch available slots."
                );
            } finally {
                setSlotsLoading(false);
            }
        };

        fetchSlots();
    }, [slug, selectedService, selectedDate]);

    const today = new Date();

    const localToday = [
        today.getFullYear(),
        String(today.getMonth() + 1).padStart(2, "0"),
        String(today.getDate()).padStart(2, "0"),
    ].join("-");

    // Check whether a manually entered date is in the past.
    const isPastManualDate = (value) => {
        const trimmedValue = value.trim();

        let day;
        let month;
        let year;

        if (/^\d{2}-\d{2}-\d{4}$/.test(trimmedValue)) {
            [day, month, year] = trimmedValue.split("-").map(Number);
        } else if (/^\d{4}-\d{2}-\d{2}$/.test(trimmedValue)) {
            [year, month, day] = trimmedValue.split("-").map(Number);
        } else {
            return false;
        }

        const date = new Date(year, month - 1, day);

        if (
            date.getFullYear() !== year ||
            date.getMonth() !== month - 1 ||
            date.getDate() !== day
        ) {
            return false;
        }

        const formattedDate = [
            year,
            String(month).padStart(2, "0"),
            String(day).padStart(2, "0"),
        ].join("-");

        return formattedDate < localToday;
    };

    // Convert manually entered date into YYYY-MM-DD.
    const parseManualDate = (value) => {
        const trimmedValue = value.trim();

        let day;
        let month;
        let year;

        if (/^\d{2}-\d{2}-\d{4}$/.test(trimmedValue)) {
            [day, month, year] = trimmedValue.split("-").map(Number);
        } else if (/^\d{4}-\d{2}-\d{2}$/.test(trimmedValue)) {
            [year, month, day] = trimmedValue.split("-").map(Number);
        } else {
            return null;
        }

        const date = new Date(year, month - 1, day);

        if (
            date.getFullYear() !== year ||
            date.getMonth() !== month - 1 ||
            date.getDate() !== day
        ) {
            return null;
        }

        const formattedDate = [
            year,
            String(month).padStart(2, "0"),
            String(day).padStart(2, "0"),
        ].join("-");

        if (formattedDate < localToday) {
            return null;
        }

        return formattedDate;
    };

    // Validate immediately when the final date digit is entered.
    const handleManualDateChange = (value) => {
        setManualDate(value);

        if (!value.trim()) {
            setSelectedDate("");
            setManualDateError("");
            return;
        }

        // Wait until the complete date has been entered.
        if (value.trim().length === 10) {
            // Check for a valid past date first.
            if (isPastManualDate(value)) {
                setSelectedDate("");
                setManualDateError(
                    "Past dates are not allowed. Please select today or a future date."
                );
                return;
            }

            const parsedDate = parseManualDate(value);

            if (parsedDate) {
                setSelectedDate(parsedDate);
                setManualDateError("");
                return;
            }

            // A complete but invalid calendar date.
            setSelectedDate("");
            setManualDateError(
                "Please enter a valid date in DD-MM-YYYY format."
            );
            return;
        }

        // Clear validation while the user is still typing.
        setSelectedDate("");
        setManualDateError("");
    };

    // Keep validation as a fallback when leaving the input.
    const handleManualDateBlur = () => {
        if (!manualDate.trim()) {
            setManualDateError("");
            return;
        }

        if (isPastManualDate(manualDate)) {
            setSelectedDate("");
            setManualDateError(
                "Past dates are not allowed. Please select today or a future date."
            );
            return;
        }

        const parsedDate = parseManualDate(manualDate);

        if (!parsedDate) {
            setSelectedDate("");
            setManualDateError(
                "Please enter a valid date in DD-MM-YYYY format."
            );
            return;
        }

        setSelectedDate(parsedDate);
        setManualDateError("");
    };

    // Calendar date validation also uses the inline error.
    const handleDatePickerChange = (value) => {
        if (value && value < localToday) {
            setSelectedDate("");
            setManualDate("");
            setManualDateError(
                "Past dates are not allowed. Please select today or a future date."
            );
            return;
        }

        setSelectedDate(value);
        setManualDateError("");

        if (value) {
            const [year, month, day] = value.split("-");
            setManualDate(`${day}-${month}-${year}`);
        } else {
            setManualDate("");
        }
    };

    const formatTime = (time) => {
        const [hour, minute] = time.split(":").map(Number);
        const period = hour >= 12 ? "PM" : "AM";
        const displayHour = hour % 12 || 12;

        return `${displayHour}:${String(minute).padStart(2, "0")} ${period}`;
    };

    const formatDate = (date) => {
        if (!date) return "";

        return new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
            day: "numeric",
            month: "long",
            year: "numeric",
        });
    };

    const createPackagePurchase = (item) => ({
        packageId: item._id,
        packageName: item.name,
        therapistId: therapist._id,
        therapistName: therapist.name,
        totalSessions: item.totalSessions,
        totalPrice: item.totalPrice,
        pricePerSession: item.pricePerSession,
        validityDays: item.validityDays,
    });

    // Purchase package immediately
    const handlePackagePurchase = async (item) => {
        setAuthLoading(true);
        setAuthError("");
        setSelectedPackageId(item._id);

        const packagePurchase = createPackagePurchase(item);

        try {
            await clientAxiosInstance.get("/client/profile/me");

            navigate("/package/checkout", {
                state: {
                    packagePurchase,
                },
            });
        } catch (err) {
            if (
                err.response?.status === 401 ||
                err.response?.status === 403
            ) {
                navigate("/client-login", {
                    state: {
                        from: "/package/checkout",
                        packagePurchase,
                    },
                });
            } else {
                setAuthError(
                    "Unable to verify your session. Please try again."
                );
            }
        } finally {
            setAuthLoading(false);
            setSelectedPackageId(null);
        }
    };

    // Save package for later
    const handleSaveForLater = async (item) => {
        setSavingPackageId(item._id);
        setSaveMessage("");
        setSaveError("");

        try {
            await clientAxiosInstance.get("/client/profile/me");

            const response = await clientAxiosInstance.post(
                "/client/profile/saved-packages",
                {
                    packageId: item._id,
                }
            );

            setSavedPackageIds((previous) => [
                ...new Set([...previous, item._id]),
            ]);

            setSaveMessage(
                response.data.message || "Package saved for later."
            );
        } catch (err) {
            if (
                err.response?.status === 401 ||
                err.response?.status === 403
            ) {
                navigate("/client-login", {
                    state: {
                        from: `/book/${slug}`,
                    },
                });
            } else if (err.response?.status === 409) {
                setSavedPackageIds((previous) => [
                    ...new Set([...previous, item._id]),
                ]);

                setSaveMessage("This package is already saved.");
            } else {
                setSaveError(
                    err.response?.data?.message ||
                    "Unable to save package. Please try again."
                );
            }
        } finally {
            setSavingPackageId(null);
        }
    };

    // Continue with regular individual session booking
    const handleContinue = async () => {
        if (!selectedService || !selectedDate || !selectedSlot) {
            return;
        }

        setAuthLoading(true);
        setAuthError("");

        const booking = {
            slug,
            serviceId: selectedService._id,
            serviceName: selectedService.name,
            date: selectedDate,
            startTime: selectedSlot.startTime,
            startDateTime: selectedSlot.startDateTime,
            endDateTime: selectedSlot.endDateTime,
            duration: selectedService.duration,
            price: selectedService.price,
            sessionType: selectedService.sessionType,
        };

        try {
            const response = await clientAxiosInstance.get(
                "/client/profile/me"
            );

            navigate("/booking/confirm", {
                state: {
                    booking,
                    client: response.data.data,
                },
            });
        } catch (err) {
            if (
                err.response?.status === 401 ||
                err.response?.status === 403
            ) {
                navigate("/client-login", {
                    state: {
                        from: `/book/${slug}`,
                        booking,
                    },
                });
            } else {
                setAuthError(
                    "Unable to verify your session. Please try again."
                );
            }
        } finally {
            setAuthLoading(false);
        }
    };

    if (loading) {
        return (
            <main className="min-h-screen bg-[#FFFCF9] flex items-center justify-center p-6">
                <div className="text-center">
                    <div className="w-10 h-10 border-4 border-[#FEF2E8] border-t-[#FF7F24] rounded-full animate-spin mx-auto mb-4" />
                    <p className="text-[#666666] font-medium">
                        Loading therapist profile...
                    </p>
                </div>
            </main>
        );
    }

    if (error || !therapist) {
        return (
            <main className="min-h-screen bg-[#FFFCF9] flex items-center justify-center p-6">
                <div className="max-w-md w-full bg-white border border-[#E8DCD2] rounded-2xl p-8 text-center shadow-sm">
                    <div className="text-4xl mb-4">!</div>
                    <h2 className="text-xl font-bold text-[#111111]">
                        Unable to load profile
                    </h2>
                    <p className="text-[#666666] mt-3">
                        {error || "Therapist not found."}
                    </p>
                    <button
                        type="button"
                        onClick={() => navigate(-1)}
                        className="mt-6 px-6 py-3 rounded-xl bg-[#FF7F24] hover:bg-[#111111] text-white font-semibold transition-colors"
                        style={{ color: "#FFFFFF" }}
                    >
                        Go Back
                    </button>
                </div>
            </main>
        );
    }

    return (
        <main className="min-h-screen bg-[#FFFCF9] text-[#111111] px-4 py-8 sm:px-6 lg:px-8">
            <div className="max-w-5xl mx-auto space-y-10">

                {/* Therapist Profile */}
                <section className="bg-white border border-[#E8DCD2] rounded-3xl p-6 sm:p-9 shadow-sm">
                    <div className="flex flex-col sm:flex-row items-center sm:items-start gap-7">
                        <TherapistAvatar
                            gender={therapist.gender}
                            name={therapist.name}
                        />

                        <div className="flex-1 text-center sm:text-left">
                            <span className="inline-flex items-center rounded-full bg-[#FEF2E8] text-[#C65D16] px-4 py-1.5 text-xs font-bold tracking-wider uppercase">
                                Therapist Profile
                            </span>

                            <h1 className="text-3xl sm:text-4xl font-bold mt-4 tracking-tight">
                                {therapist.name}
                            </h1>

                            {therapist.bio && (
                                <p className="text-[#666666] leading-relaxed mt-4">
                                    {therapist.bio}
                                </p>
                            )}

                            {therapist.specializations?.length > 0 && (
                                <div className="mt-6">
                                    <h3 className="text-sm font-bold text-[#111111] mb-3">
                                        Areas of Specialization
                                    </h3>

                                    <div className="flex flex-wrap gap-2 justify-center sm:justify-start">
                                        {therapist.specializations.map((item) => (
                                            <span
                                                key={item}
                                                className="bg-[#FEF2E8] text-[#A84E13] border border-[#F5D6BE] px-3 py-2 rounded-full text-sm font-medium"
                                            >
                                                {item}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {therapist.languages?.length > 0 && (
                                <div className="mt-5">
                                    <p className="text-sm text-[#666666]">
                                        <span className="font-semibold text-[#111111]">
                                            Languages:
                                        </span>{" "}
                                        {therapist.languages.join(", ")}
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>
                </section>

                {/* Session Packages */}
                <section>
                    <div className="mb-6">
                        <span className="text-[#C65D16] text-xs font-bold tracking-[0.2em] uppercase">
                            Flexible options
                        </span>

                        <h2 className="text-2xl sm:text-3xl font-bold mt-2">
                            Session Packages
                        </h2>

                        <p className="text-[#777777] mt-2">
                            Choose a package that works for you.
                        </p>
                    </div>

                    {packagesLoading ? (
                        <div className="bg-white border border-[#E8DCD2] rounded-2xl p-8 text-center">
                            <div className="w-8 h-8 border-4 border-[#FEF2E8] border-t-[#FF7F24] rounded-full animate-spin mx-auto mb-3" />
                            <p className="text-[#666666]">
                                Loading available packages...
                            </p>
                        </div>
                    ) : packageError ? (
                        <div className="bg-white border border-red-200 rounded-2xl p-5 text-red-600">
                            {packageError}
                        </div>
                    ) : packages.length === 0 ? (
                        <div className="bg-white border border-[#E8DCD2] rounded-2xl p-6 text-center">
                            <p className="text-[#666666]">
                                No session packages are currently available.
                            </p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                            {packages.map((item) => (
                                <article
                                    key={item._id}
                                    className="bg-white border border-[#E8DCD2] hover:border-[#FF7F24] rounded-2xl p-6 sm:p-7 shadow-sm hover:shadow-md transition-all"
                                >
                                    <div className="flex items-start justify-between gap-3">
                                        <div>
                                            <h3 className="text-xl font-bold">
                                                {item.name}
                                            </h3>

                                            <p className="text-[#C65D16] font-semibold mt-2">
                                                {item.totalSessions} Sessions
                                            </p>
                                        </div>

                                        <div className="w-11 h-11 rounded-xl bg-[#FEF2E8] flex items-center justify-center text-xl">
                                            ✦
                                        </div>
                                    </div>

                                    <p className="text-3xl sm:text-4xl font-bold text-[#FF7F24] mt-5">
                                        ₹
                                        {(item.totalPrice / 100).toLocaleString(
                                            "en-IN",
                                            { maximumFractionDigits: 2 }
                                        )}
                                    </p>

                                    <div className="border-t border-[#F0E6DD] mt-5 pt-5 space-y-3 text-sm text-[#666666]">
                                        <div className="flex justify-between gap-3">
                                            <span>Price per session</span>
                                            <span className="font-semibold text-[#111111]">
                                                ₹
                                                {(item.pricePerSession / 100).toLocaleString(
                                                    "en-IN",
                                                    { maximumFractionDigits: 2 }
                                                )}
                                            </span>
                                        </div>

                                        <div className="flex justify-between gap-3">
                                            <span>Validity</span>
                                            <span className="font-semibold text-[#111111]">
                                                {item.validityDays} days
                                            </span>
                                        </div>
                                    </div>

                                    <button
                                        type="button"
                                        onClick={() =>
                                            handlePackagePurchase(item)
                                        }
                                        disabled={
                                            authLoading ||
                                            savingPackageId !== null
                                        }
                                        className="w-full mt-6 bg-[#FF7F24] hover:bg-[#111111] disabled:opacity-50 text-white font-semibold py-3.5 rounded-xl transition-colors"
                                        style={{ color: "#FFFFFF" }}
                                    >
                                        {selectedPackageId === item._id
                                            ? "Please wait..."
                                            : "Purchase Package"}
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() =>
                                            handleSaveForLater(item)
                                        }
                                        disabled={
                                            savingPackageId !== null ||
                                            authLoading ||
                                            savedPackageIds.includes(item._id)
                                        }
                                        className="w-full mt-3 border border-[#FF7F24] text-[#C65D16] hover:bg-[#FEF2E8] disabled:opacity-50 font-semibold py-3.5 rounded-xl transition-colors"
                                    >
                                        {savingPackageId === item._id
                                            ? "Saving..."
                                            : savedPackageIds.includes(item._id)
                                                ? "Saved"
                                                : "Save for Later"}
                                    </button>
                                </article>
                            ))}
                        </div>
                    )}

                    {saveMessage && (
                        <p className="text-[#347D87] text-sm font-medium mt-4">
                            {saveMessage}
                        </p>
                    )}

                    {saveError && (
                        <p className="text-red-600 text-sm mt-4">
                            {saveError}
                        </p>
                    )}

                    {authError && (
                        <p className="text-red-600 text-sm mt-4">
                            {authError}
                        </p>
                    )}
                </section>

                {/* Individual Session Booking */}
                <section>
                    <div className="mb-6">
                        <span className="text-[#C65D16] text-xs font-bold tracking-[0.2em] uppercase">
                            Book your appointment
                        </span>

                        <h2 className="text-2xl sm:text-3xl font-bold mt-2">
                            Book an Individual Session
                        </h2>

                        <p className="text-[#777777] mt-2">
                            Select a service, choose a suitable date and find an available time.
                        </p>
                    </div>

                    {/* Select Service */}
                    <div className="mb-8">
                        <h3 className="text-lg font-bold mb-4">
                            1. Select a Service
                        </h3>

                        {services.length === 0 ? (
                            <div className="bg-white border border-[#E8DCD2] rounded-2xl p-6">
                                <p className="text-[#666666]">
                                    No services are currently available.
                                </p>
                            </div>
                        ) : (
                            <div className="grid gap-4">
                                {services.map((service) => {
                                    const isSelected =
                                        selectedService?._id === service._id;

                                    return (
                                        <button
                                            key={service._id}
                                            type="button"
                                            onClick={() => {
                                                setSelectedService(service);
                                                setSelectedSlot(null);
                                            }}
                                            className={`text-left p-5 sm:p-6 rounded-2xl border transition-all ${
                                                isSelected
                                                    ? "border-[#FF7F24] bg-[#FEF2E8] shadow-sm"
                                                    : "border-[#E8DCD2] bg-white hover:border-[#FF7F24]"
                                            }`}
                                        >
                                            <div className="flex justify-between items-start gap-4">
                                                <h3 className="font-bold text-lg">
                                                    {service.name}
                                                </h3>

                                                <span className="text-[#C65D16] font-bold whitespace-nowrap">
                                                    ₹{(service.price / 100).toFixed(0)}
                                                </span>
                                            </div>

                                            <p className="text-[#777777] text-sm mt-2">
                                                {service.duration} minutes ·{" "}
                                                {service.sessionType}
                                            </p>

                                            {service.description && (
                                                <p className="text-[#666666] mt-3 text-sm leading-relaxed">
                                                    {service.description}
                                                </p>
                                            )}

                                            <p className="text-xs font-semibold mt-4 text-[#C65D16]">
                                                {isSelected
                                                    ? "✓ Selected"
                                                    : "Select this service"}
                                            </p>
                                        </button>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    {/* Choose Date */}
                    {selectedService && (
                        <section className="bg-white border border-[#E8DCD2] rounded-2xl p-5 sm:p-7 mb-6">
                            <h3 className="text-lg font-bold mb-2">
                                2. Choose a Date
                            </h3>

                            <p className="text-sm text-[#777777] mb-5">
                                Select a date using the calendar or enter it manually.
                            </p>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                                {/* Calendar Date Picker */}
                                <div>
                                    <label
                                        htmlFor="booking-date-picker"
                                        className="block text-sm font-semibold text-[#333333] mb-2"
                                    >
                                        Select from Calendar
                                    </label>

                                    <input
                                        id="booking-date-picker"
                                        type="date"
                                        min={localToday}
                                        value={selectedDate}
                                        onChange={(event) =>
                                            handleDatePickerChange(event.target.value)
                                        }
                                        className="w-full bg-[#FFFCF9] border border-[#E8DCD2] rounded-xl p-3.5 text-[#111111] outline-none focus:border-[#FF7F24] focus:ring-2 focus:ring-[#FF7F24]/10"
                                    />
                                </div>

                                {/* Manual Date Entry */}
                                <div>
                                    <label
                                        htmlFor="manual-booking-date"
                                        className="block text-sm font-semibold text-[#333333] mb-2"
                                    >
                                        Enter Date Manually
                                    </label>

                                    <input
                                        id="manual-booking-date"
                                        type="text"
                                        inputMode="numeric"
                                        placeholder="DD-MM-YYYY"
                                        value={manualDate}
                                        onChange={(event) =>
                                            handleManualDateChange(event.target.value)
                                        }
                                        onBlur={handleManualDateBlur}
                                        className={`w-full bg-[#FFFCF9] border rounded-xl p-3.5 text-[#111111] outline-none focus:ring-2 focus:ring-[#FF7F24]/10 ${
                                            manualDateError
                                                ? "border-red-400 focus:border-red-400"
                                                : "border-[#E8DCD2] focus:border-[#FF7F24]"
                                        }`}
                                    />

                                    <p className="text-xs text-[#888888] mt-2">
                                        Example: 15-01-2027
                                    </p>

                                    {manualDateError && (
                                        <p className="text-sm text-red-600 mt-2">
                                            {manualDateError}
                                        </p>
                                    )}
                                </div>
                            </div>

                            {selectedDate && !manualDateError && (
                                <div className="mt-5 bg-[#FEF2E8] border border-[#F5D6BE] rounded-xl p-4">
                                    <p className="text-sm text-[#A84E13]">
                                        <span className="font-semibold">
                                            Selected date:
                                        </span>{" "}
                                        {formatDate(selectedDate)}
                                    </p>
                                </div>
                            )}
                        </section>
                    )}

                    {/* Select Time Slot */}
                    {selectedService && selectedDate && (
                        <section className="bg-white border border-[#E8DCD2] rounded-2xl p-5 sm:p-7 mb-6">
                            <h3 className="text-lg font-bold mb-5">
                                3. Select a Time Slot
                            </h3>

                            {slotsLoading ? (
                                <p className="text-[#666666]">
                                    Loading available slots...
                                </p>
                            ) : slotError ? (
                                <p className="text-red-600">
                                    {slotError}
                                </p>
                            ) : slots.length === 0 ? (
                                <p className="text-[#666666]">
                                    No available slots for this date.
                                </p>
                            ) : (
                                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                                    {slots.map((slot) => {
                                        const isSelected =
                                            selectedSlot?.startDateTime ===
                                            slot.startDateTime;

                                        return (
                                            <button
                                                key={slot.startDateTime}
                                                type="button"
                                                onClick={() =>
                                                    setSelectedSlot(slot)
                                                }
                                                className={`p-3.5 rounded-xl border font-semibold transition-colors ${
                                                    isSelected
                                                        ? "bg-[#FF7F24] border-[#FF7F24] text-white"
                                                        : "bg-white border-[#E8DCD2] text-[#333333] hover:border-[#FF7F24] hover:bg-[#FEF2E8]"
                                                }`}
                                                style={
                                                    isSelected
                                                        ? { color: "#FFFFFF" }
                                                        : undefined
                                                }
                                            >
                                                {formatTime(slot.startTime)}
                                            </button>
                                        );
                                    })}
                                </div>
                            )}
                        </section>
                    )}

                    {/* Booking Summary */}
                    {selectedService && selectedDate && selectedSlot && (
                        <section className="bg-white border border-[#F5D6BE] rounded-2xl p-5 sm:p-7 shadow-sm">
                            <div className="flex items-center gap-3 mb-5">
                                <div className="w-10 h-10 rounded-xl bg-[#FEF2E8] flex items-center justify-center text-[#FF7F24] text-xl">
                                    ✓
                                </div>

                                <div>
                                    <h3 className="text-xl font-bold">
                                        Booking Summary
                                    </h3>
                                    <p className="text-sm text-[#777777]">
                                        Review your session details.
                                    </p>
                                </div>
                            </div>

                            <div className="space-y-3 text-sm sm:text-base">
                                <div className="flex justify-between gap-4">
                                    <span className="text-[#777777]">
                                        Therapist
                                    </span>
                                    <span className="font-semibold text-right">
                                        {therapist.name}
                                    </span>
                                </div>

                                <div className="flex justify-between gap-4">
                                    <span className="text-[#777777]">
                                        Service
                                    </span>
                                    <span className="font-semibold text-right">
                                        {selectedService.name}
                                    </span>
                                </div>

                                <div className="flex justify-between gap-4">
                                    <span className="text-[#777777]">
                                        Date
                                    </span>
                                    <span className="font-semibold text-right">
                                        {formatDate(selectedDate)}
                                    </span>
                                </div>

                                <div className="flex justify-between gap-4">
                                    <span className="text-[#777777]">
                                        Time
                                    </span>
                                    <span className="font-semibold text-right">
                                        {formatTime(selectedSlot.startTime)}
                                    </span>
                                </div>

                                <div className="flex justify-between gap-4">
                                    <span className="text-[#777777]">
                                        Duration
                                    </span>
                                    <span className="font-semibold text-right">
                                        {selectedService.duration} minutes
                                    </span>
                                </div>

                                <div className="border-t border-[#F0E6DD] pt-4 mt-4 flex justify-between gap-4">
                                    <span className="font-bold">
                                        Total
                                    </span>
                                    <span className="font-bold text-xl text-[#FF7F24]">
                                        ₹{(selectedService.price / 100).toFixed(2)}
                                    </span>
                                </div>
                            </div>

                            {authError && (
                                <p className="text-red-600 text-sm mt-4">
                                    {authError}
                                </p>
                            )}

                            <button
                                type="button"
                                onClick={handleContinue}
                                disabled={authLoading}
                                className="w-full mt-6 bg-[#FF7F24] hover:bg-[#111111] disabled:opacity-50 text-white font-semibold py-4 rounded-xl transition-colors"
                                style={{ color: "#FFFFFF" }}
                            >
                                {authLoading
                                    ? "Checking account..."
                                    : "Continue to Confirmation"}
                            </button>
                        </section>
                    )}
                </section>
            </div>
        </main>
    );
}

export default PublicBooking;
