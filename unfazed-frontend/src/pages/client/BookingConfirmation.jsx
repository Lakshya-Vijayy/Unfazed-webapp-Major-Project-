import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import clientAxiosInstance from "../../api/clientAxiosInstance";

const loadRazorpayScript = () => {
    return new Promise((resolve) => {
        if (window.Razorpay) {
            resolve(true);
            return;
        }

        const script = document.createElement("script");
        script.src = "https://checkout.razorpay.com/v1/checkout.js";
        script.onload = () => resolve(true);
        script.onerror = () => resolve(false);

        document.body.appendChild(script);
    });
};

const primaryButtonClass =
    "w-full bg-[#FF7F24] hover:bg-[#111111] text-white font-semibold py-3.5 rounded-full transition duration-300 disabled:opacity-60 disabled:cursor-not-allowed";

function BookingConfirmation() {
    const location = useLocation();
    const navigate = useNavigate();

    const booking = location.state?.booking;
    const client = location.state?.client;
    const existingAppointment = location.state?.existingAppointment;

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [pendingSession, setPendingSession] = useState(null);
    const [confirmedBooking, setConfirmedBooking] = useState(null);
    const [monthlyLimitMessage, setMonthlyLimitMessage] = useState("");

    const appointment = existingAppointment || booking;

    const formatDate = (date) => {
        if (!date) return "";

        return new Date(date).toLocaleDateString("en-IN", {
            day: "numeric",
            month: "long",
            year: "numeric",
            timeZone: "Asia/Kolkata",
        });
    };

    const formatTime = (date) => {
        if (!date) return "";

        return new Date(date).toLocaleTimeString("en-IN", {
            hour: "numeric",
            minute: "2-digit",
            hour12: true,
            timeZone: "Asia/Kolkata",
        });
    };

    const handleConfirmBooking = async () => {
        if (loading || confirmedBooking) return;

        if (!appointment || !client) {
            setError("Booking information is incomplete.");
            return;
        }

        if (
            existingAppointment &&
            existingAppointment.status !== "pending"
        ) {
            setError("Only pending appointments can be paid.");
            return;
        }

        try {
            setLoading(true);
            setError("");
            setMonthlyLimitMessage("");

            let session;

            if (existingAppointment) {
                session = {
                    _id: existingAppointment._id,
                    ...existingAppointment,
                };
            } else {
                if (
                    !booking.slug ||
                    !booking.serviceId ||
                    !booking.startDateTime
                ) {
                    throw new Error("Booking information is incomplete.");
                }

                session = pendingSession;

                if (!session) {
                    const bookingResponse = await clientAxiosInstance.post(
                        "/sessions/client-booking",
                        {
                            slug: booking.slug,
                            serviceId: booking.serviceId,
                            startTime: booking.startDateTime,
                        }
                    );

                    session = bookingResponse.data.data;
                    setPendingSession(session);
                }
            }

            const orderResponse = await clientAxiosInstance.post(
                "/payments/create-order",
                {
                    sessionId: session._id,
                }
            );

            const order = orderResponse.data.data;

            const scriptLoaded = await loadRazorpayScript();

            if (!scriptLoaded) {
                throw new Error("Unable to load Razorpay Checkout.");
            }

            const options = {
                key: order.keyId,
                amount: order.amount,
                currency: order.currency,
                name: "UNFAZED",
                description: appointment.serviceName,
                order_id: order.orderId,

                prefill: {
                    name: client.name,
                    email: client.email,
                },

                theme: {
                    color: "#FF7F24",
                },

                handler: async function (paymentResponse) {
                    try {
                        setLoading(true);
                        setError("");

                        await clientAxiosInstance.post(
                            "/payments/verify",
                            {
                                razorpay_order_id:
                                    paymentResponse.razorpay_order_id,
                                razorpay_payment_id:
                                    paymentResponse.razorpay_payment_id,
                                razorpay_signature:
                                    paymentResponse.razorpay_signature,
                            }
                        );

                        setConfirmedBooking({
                            ...session,
                            status: "confirmed",
                        });

                        setPendingSession(null);
                    } catch (err) {
                        setError(
                            err.response?.data?.message ||
                            "Payment verification failed. Please contact support before retrying."
                        );
                    } finally {
                        setLoading(false);
                    }
                },

                modal: {
                    ondismiss: function () {
                        setLoading(false);
                    },
                },
            };

            const checkout = new window.Razorpay(options);

            checkout.on("payment.failed", function (response) {
                setError(
                    response.error?.description ||
                    "Payment failed. You can try again."
                );

                setLoading(false);
            });

            checkout.open();
            setLoading(false);
        } catch (err) {
            const responseData = err.response?.data;

            if (
                responseData?.code === "PLAN_LIMIT_REACHED" &&
                responseData?.resource === "monthlySessions"
            ) {
                setError("");
                setMonthlyLimitMessage(
                    responseData.message ||
                    "The therapist's appointments are full for the selected month. Please try booking in another month."
                );
            } else {
                setError(
                    responseData?.message ||
                    err.message ||
                    "Unable to confirm booking. Please try again."
                );
            }

            setLoading(false);
        }
    };

    const handleChooseAnotherDate = () => {
        setMonthlyLimitMessage("");
        navigate(-1);
    };

    if (!appointment || !client) {
        return (
            <main className="min-h-screen bg-[#FFFCF9] text-[#111111] flex items-center justify-center p-6">
                <div className="bg-white border border-[#E8DCD2] rounded-3xl p-8 text-center max-w-md w-full shadow-sm">
                    <div className="w-16 h-16 rounded-full bg-[#FEF2E8] flex items-center justify-center mx-auto mb-5">
                        <span className="text-[#FF7F24] text-3xl">!</span>
                    </div>

                    <h1 className="text-xl font-bold text-[#111111]">
                        Booking Details Unavailable
                    </h1>

                    <p className="text-[#666666] mt-3 leading-relaxed">
                        Your booking information could not be found.
                        Please return to your dashboard and try again.
                    </p>

                    <button
                        type="button"
                        onClick={() => navigate("/client-dashboard")}
                        className={`${primaryButtonClass} mt-7`}
                    >
                        Return to Dashboard
                    </button>
                </div>
            </main>
        );
    }

    return (
        <main className="min-h-screen bg-[#FFFCF9] text-[#111111] px-5 py-12 sm:py-16">

            <div className="max-w-3xl mx-auto">

                {/* Page Header */}
                <header className="text-center mb-12">

                    <span className="inline-flex items-center gap-2 bg-[#FEF2E8] text-[#FF7F24] px-5 py-2 rounded-full text-xs font-bold tracking-[0.18em] uppercase">
                        <span className="w-2 h-2 rounded-full bg-[#FF7F24]" />
                        UNFAZED Booking
                    </span>

                    <h1 className="text-3xl sm:text-4xl font-bold tracking-tight mt-6">
                        Review Your Booking
                    </h1>

                    <p className="text-[#666666] mt-3 max-w-xl mx-auto leading-relaxed">
                        Take a moment to review your appointment details
                        before completing your booking.
                    </p>

                </header>

                {/* Booking Status */}
                <section className="mb-8">

                    <div className="flex items-center gap-3 mb-3">
                        <div className="w-9 h-9 rounded-xl bg-[#FEF2E8] flex items-center justify-center text-[#FF7F24] font-bold">
                            01
                        </div>

                        <h2 className="text-xl font-bold">
                            {confirmedBooking
                                ? "Booking Successful"
                                : existingAppointment
                                    ? "Appointment Payment"
                                    : "Booking Confirmation"}
                        </h2>
                    </div>

                    <p className="text-[#666666] text-sm leading-relaxed ml-12">
                        {confirmedBooking
                            ? "Your payment was verified and your appointment is confirmed."
                            : "Please check the information below before proceeding to payment."}
                    </p>

                </section>

                {/* Successful Payment */}
                {confirmedBooking && (
                    <div className="bg-[#F0F9F4] border border-[#CDE9D7] rounded-2xl p-6 mb-8">

                        <div className="flex items-center gap-3">
                            <div className="w-12 h-12 rounded-full bg-[#D8F3E2] flex items-center justify-center">
                                <span className="text-[#258653] text-2xl font-bold">
                                    ✓
                                </span>
                            </div>

                            <div>
                                <h3 className="text-[#258653] font-bold text-lg">
                                    Payment Successful!
                                </h3>

                                <p className="text-[#527461] text-sm mt-1">
                                    Your appointment has been confirmed.
                                </p>
                            </div>
                        </div>

                        <div className="border-t border-[#CDE9D7] mt-5 pt-4">
                            <p className="text-[#527461] text-xs font-semibold uppercase tracking-wider">
                                Booking ID
                            </p>

                            <p className="text-[#111111] text-sm font-semibold mt-2 break-all">
                                {confirmedBooking._id}
                            </p>
                        </div>

                    </div>
                )}

                {/* Appointment Card */}
                <section className="bg-white border border-[#E8DCD2] rounded-3xl shadow-sm overflow-hidden">

                    {/* Card Header */}
                    <div className="bg-[#FEF2E8] px-6 sm:px-8 py-5 border-b border-[#F0E2D6]">
                        <h3 className="text-[#FF7F24] font-bold text-lg">
                            Booking Summary
                        </h3>

                        <p className="text-[#8A6D58] text-sm mt-1">
                            Your appointment information
                        </p>
                    </div>

                    <div className="p-6 sm:p-8 space-y-8">

                        {/* Client Details */}
                        <div>
                            <div className="flex items-center gap-3 mb-5">
                                <div className="w-10 h-10 rounded-xl bg-[#FEF2E8] flex items-center justify-center text-[#FF7F24]">
                                    <svg
                                        viewBox="0 0 24 24"
                                        className="w-5 h-5"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="1.8"
                                    >
                                        <circle cx="12" cy="8" r="4" />
                                        <path d="M4 21a8 8 0 0 1 16 0" />
                                    </svg>
                                </div>

                                <h3 className="font-bold text-[#111111]">
                                    Client Details
                                </h3>
                            </div>

                            <div className="bg-[#FFFCF9] border border-[#F0E6DD] rounded-2xl p-5">
                                <p className="font-semibold text-[#111111]">
                                    {client.name}
                                </p>

                                <p className="text-[#777777] text-sm mt-2">
                                    {client.email}
                                </p>
                            </div>
                        </div>

                        {/* Appointment Details */}
                        <div className="border-t border-[#F0E6DD] pt-7">

                            <div className="flex items-center gap-3 mb-5">
                                <div className="w-10 h-10 rounded-xl bg-[#FEF2E8] flex items-center justify-center text-[#FF7F24]">
                                    <svg
                                        viewBox="0 0 24 24"
                                        className="w-5 h-5"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="1.8"
                                    >
                                        <rect
                                            x="3"
                                            y="5"
                                            width="18"
                                            height="16"
                                            rx="2"
                                        />
                                        <path d="M16 3v4M8 3v4M3 10h18" />
                                    </svg>
                                </div>

                                <h3 className="font-bold text-[#111111]">
                                    Appointment Details
                                </h3>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

                                <div className="bg-[#FFFCF9] border border-[#F0E6DD] rounded-2xl p-5 sm:col-span-2">
                                    <p className="text-[#999999] text-xs font-semibold uppercase tracking-wider">
                                        Service
                                    </p>

                                    <p className="text-[#111111] font-semibold mt-2">
                                        {appointment.serviceName}
                                    </p>
                                </div>

                                <div className="bg-[#FFFCF9] border border-[#F0E6DD] rounded-2xl p-5 sm:col-span-2">
                                    <p className="text-[#999999] text-xs font-semibold uppercase tracking-wider">
                                        Therapist
                                    </p>

                                    <p className="text-[#111111] font-semibold mt-2">
                                        {appointment.therapistId?.name || "Therapist"}
                                    </p>
                                </div>

                                <div className="bg-[#FFFCF9] border border-[#F0E6DD] rounded-2xl p-5">
                                    <p className="text-[#999999] text-xs font-semibold uppercase tracking-wider">
                                        Date
                                    </p>

                                    <p className="text-[#111111] font-semibold mt-2">
                                        {formatDate(
                                            existingAppointment
                                                ? appointment.startTime
                                                : appointment.date
                                        )}
                                    </p>
                                </div>

                                <div className="bg-[#FFFCF9] border border-[#F0E6DD] rounded-2xl p-5">
                                    <p className="text-[#999999] text-xs font-semibold uppercase tracking-wider">
                                        Time
                                    </p>

                                    <p className="text-[#111111] font-semibold mt-2">
                                        {formatTime(
                                            existingAppointment
                                                ? appointment.startTime
                                                : appointment.startDateTime
                                        )}
                                    </p>
                                </div>

                                <div className="bg-[#FFFCF9] border border-[#F0E6DD] rounded-2xl p-5">
                                    <p className="text-[#999999] text-xs font-semibold uppercase tracking-wider">
                                        Duration
                                    </p>

                                    <p className="text-[#111111] font-semibold mt-2">
                                        {appointment.duration} minutes
                                    </p>
                                </div>

                                <div className="bg-[#FFFCF9] border border-[#F0E6DD] rounded-2xl p-5">
                                    <p className="text-[#999999] text-xs font-semibold uppercase tracking-wider">
                                        Session Type
                                    </p>

                                    <p className="text-[#111111] font-semibold mt-2">
                                        {appointment.sessionType}
                                    </p>
                                </div>

                            </div>
                        </div>

                        {/* Amount */}
                        <div className="border-t border-[#F0E6DD] pt-7">

                            <div className="bg-[#FEF2E8] rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">

                                <div>
                                    <p className="text-[#8A6D58] text-sm font-medium">
                                        Total Amount
                                    </p>

                                    <p className="text-[#999999] text-xs mt-1">
                                        Inclusive of applicable charges
                                    </p>
                                </div>

                                <p className="text-3xl font-bold text-[#FF7F24]">
                                    ₹{(appointment.price / 100).toFixed(2)}
                                </p>

                            </div>

                        </div>

                    </div>
                </section>

                {/* Error Message */}
                {error && (
                    <div className="bg-red-50 border border-red-200 text-red-600 rounded-2xl p-5 mt-7 text-sm leading-relaxed">
                        <div className="flex items-start gap-3">
                            <span className="font-bold text-lg">!</span>
                            <p>{error}</p>
                        </div>
                    </div>
                )}

                {/* Payment Action */}
                <div className="mt-8">

                    {!confirmedBooking ? (
                        <>
                            <button
                                type="button"
                                onClick={handleConfirmBooking}
                                disabled={loading}
                                className={primaryButtonClass}
                            >
                                {loading
                                    ? "Processing..."
                                    : "Proceed to Payment"}
                                {!loading && (
                                    <span className="ml-2">→</span>
                                )}
                            </button>

                            <p className="text-center text-xs text-[#999999] mt-4">
                                Secure payment powered by Razorpay.
                                Your booking will be confirmed after payment verification.
                            </p>
                        </>
                    ) : (
                        <button
                            type="button"
                            onClick={() => navigate("/client-dashboard")}
                            className={primaryButtonClass}
                        >
                            Return to Dashboard
                            <span className="ml-2">→</span>
                        </button>
                    )}

                </div>

                {/* Footer */}
                <div className="text-center mt-12">
                    <p className="text-[#999999] text-xs tracking-wide">
                        YOUR WELLBEING MATTERS
                    </p>

                    <p className="text-[#FF7F24] text-sm font-bold tracking-[0.2em] mt-2">
                        UNFAZED
                    </p>
                </div>

            </div>

            {/* Monthly Booking Limit Modal */}
            {monthlyLimitMessage && (
                <div
                    className="fixed inset-0 z-50 bg-[#111111]/60 backdrop-blur-sm flex items-center justify-center p-4"
                    role="alertdialog"
                    aria-modal="true"
                    aria-labelledby="monthly-limit-title"
                    aria-describedby="monthly-limit-description"
                >
                    <div className="w-full max-w-md bg-white border border-[#E8DCD2] rounded-3xl p-7 sm:p-8 shadow-2xl">

                        <div className="w-14 h-14 rounded-2xl bg-[#FEF2E8] flex items-center justify-center mb-6">
                            <span className="text-[#FF7F24] text-3xl font-bold">
                                !
                            </span>
                        </div>

                        <span className="text-[#FF7F24] text-xs font-bold tracking-[0.18em] uppercase">
                            Booking Availability
                        </span>

                        <h2
                            id="monthly-limit-title"
                            className="text-xl sm:text-2xl font-bold text-[#111111] mt-3"
                        >
                            Monthly Booking Limit Reached
                        </h2>

                        <p
                            id="monthly-limit-description"
                            className="text-[#666666] text-sm leading-relaxed mt-4"
                        >
                            {monthlyLimitMessage}
                        </p>

                        <button
                            type="button"
                            onClick={handleChooseAnotherDate}
                            className={`${primaryButtonClass} mt-7`}
                        >
                            Choose Another Date
                            <span className="ml-2">→</span>
                        </button>

                    </div>
                </div>
            )}

        </main>
    );
}

export default BookingConfirmation;
