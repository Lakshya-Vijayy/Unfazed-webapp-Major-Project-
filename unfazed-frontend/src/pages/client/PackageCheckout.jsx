import { useEffect, useState } from "react";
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

function PackageCheckout() {
    const location = useLocation();
    const navigate = useNavigate();

    const packagePurchase = location.state?.packagePurchase;
    const savedPackageId = location.state?.savedPackageId;

    const [client, setClient] = useState(null);
    const [loading, setLoading] = useState(false);
    const [profileLoading, setProfileLoading] = useState(true);
    const [error, setError] = useState("");
    const [cleanupError, setCleanupError] = useState("");
    const [paymentSuccess, setPaymentSuccess] = useState(false);
    const [clientPackage, setClientPackage] = useState(null);

    useEffect(() => {
        const loadClientProfile = async () => {
            try {
                const response = await clientAxiosInstance.get(
                    "/client/profile/me"
                );

                setClient(response.data.data);
            } catch (err) {
                console.error("Client profile loading failed:", err);

                setError(
                    "Unable to load your client profile. Please log in again."
                );
            } finally {
                setProfileLoading(false);
            }
        };

        loadClientProfile();
    }, []);

    const handlePayment = async () => {
        if (loading || paymentSuccess) return;

        if (!packagePurchase || !client) {
            setError("Package or client information is unavailable.");
            return;
        }

        try {
            setLoading(true);
            setError("");
            setCleanupError("");

            const orderResponse = await clientAxiosInstance.post(
                "/payments/packages/create-order",
                {
                    packageId: packagePurchase.packageId,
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
                description: packagePurchase.packageName,
                order_id: order.orderId,

                prefill: {
                    name: client.name,
                    email: client.email,
                },

                theme: {
                    color: "#FF7F24",
                },

                handler: async (paymentResponse) => {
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

                        if (savedPackageId) {
                            try {
                                await clientAxiosInstance.delete(
                                    `/client/profile/saved-packages/${savedPackageId}`
                                );
                            } catch (cleanupErr) {
                                console.error(
                                    "Saved package cleanup failed:",
                                    cleanupErr
                                );

                                setCleanupError(
                                    "Your payment was successful, but we couldn't remove the saved package entry. You can remove it from your dashboard."
                                );
                            }
                        }

                        setClientPackage({
                            _id: order.clientPackageId,
                            totalSessions: order.totalSessions,
                            remainingSessions: order.totalSessions,
                            expiryDate: order.expiryDate,
                        });

                        setPaymentSuccess(true);
                    } catch (err) {
                        console.error(
                            "Package payment verification failed:",
                            err
                        );

                        setError(
                            err.response?.data?.message ||
                            "Payment verification failed. Please contact support before retrying."
                        );
                    } finally {
                        setLoading(false);
                    }
                },

                modal: {
                    ondismiss: () => {
                        setLoading(false);
                    },
                },
            };

            const checkout = new window.Razorpay(options);

            checkout.on("payment.failed", (response) => {
                setError(
                    response.error?.description ||
                    "Payment failed. You can try again."
                );

                setLoading(false);
            });

            checkout.open();
            setLoading(false);
        } catch (err) {
            console.error("Package checkout failed:", err);

            setError(
                err.response?.data?.message ||
                err.message ||
                "Unable to start package payment."
            );

            setLoading(false);
        }
    };

    const primaryButtonStyle = {
        backgroundColor: "#FF7F24",
        color: "#FFFFFF",
    };

    const handleButtonEnter = (event) => {
        event.currentTarget.style.backgroundColor = "#111111";
        event.currentTarget.style.color = "#FFFFFF";
    };

    const handleButtonLeave = (event) => {
        event.currentTarget.style.backgroundColor = "#FF7F24";
        event.currentTarget.style.color = "#FFFFFF";
    };

    if (!packagePurchase) {
        return (
            <main className="min-h-screen bg-[#FFFCF9] text-[#111111] flex items-center justify-center p-6">
                <div className="bg-white border border-[#E8DCD2] rounded-3xl p-8 text-center max-w-md w-full shadow-sm">
                    <div className="w-16 h-16 mx-auto rounded-full bg-[#FEF2E8] flex items-center justify-center text-3xl mb-5">
                        !
                    </div>

                    <h1 className="text-2xl font-bold text-[#111111]">
                        Package Details Unavailable
                    </h1>

                    <p className="text-[#777777] mt-3 leading-relaxed">
                        Please return to the therapist profile and select a package.
                    </p>

                    <button
                        type="button"
                        onClick={() => navigate("/find-therapists")}
                        style={primaryButtonStyle}
                        onMouseEnter={handleButtonEnter}
                        onMouseLeave={handleButtonLeave}
                        className="mt-7 w-full font-semibold px-6 py-3.5 rounded-xl transition-colors duration-200"
                    >
                        Find Therapists
                    </button>
                </div>
            </main>
        );
    }

    if (profileLoading) {
        return (
            <main className="min-h-screen bg-[#FFFCF9] text-[#111111] flex flex-col items-center justify-center p-6">
                <div className="w-10 h-10 border-4 border-[#FEF2E8] border-t-[#FF7F24] rounded-full animate-spin" />

                <p className="text-[#777777] mt-5 text-sm font-medium">
                    Loading your checkout...
                </p>
            </main>
        );
    }

    if (!client) {
        return (
            <main className="min-h-screen bg-[#FFFCF9] text-[#111111] flex items-center justify-center p-6">
                <div className="bg-white border border-[#E8DCD2] rounded-3xl p-8 text-center max-w-md w-full shadow-sm">
                    <div className="w-16 h-16 mx-auto rounded-full bg-[#FEF2E8] flex items-center justify-center text-3xl mb-5">
                        !
                    </div>

                    <h1 className="text-2xl font-bold text-[#111111]">
                        Client Login Required
                    </h1>

                    <p className="text-[#777777] mt-3 leading-relaxed">
                        Please log in to continue with your package purchase.
                    </p>

                    <button
                        type="button"
                        onClick={() =>
                            navigate("/client-login", {
                                state: {
                                    from: "/package/checkout",
                                    packagePurchase,
                                    savedPackageId,
                                },
                            })
                        }
                        style={primaryButtonStyle}
                        onMouseEnter={handleButtonEnter}
                        onMouseLeave={handleButtonLeave}
                        className="mt-7 w-full font-semibold px-6 py-3.5 rounded-xl transition-colors duration-200"
                    >
                        Client Login
                    </button>

                    {error && (
                        <p className="text-red-600 text-sm mt-4">{error}</p>
                    )}
                </div>
            </main>
        );
    }

    return (
        <main className="min-h-screen bg-[#FFFCF9] text-[#111111] px-4 py-8 sm:px-6 sm:py-12">
            <div className="max-w-2xl mx-auto space-y-8">

                {/* Page Heading */}
                <section>
                    <p className="text-[#FF7F24] text-xs font-bold uppercase tracking-[0.2em] mb-2">
                        Secure Checkout
                    </p>

                    <h2 className="text-2xl sm:text-3xl font-bold text-[#111111]">
                        {paymentSuccess
                            ? "Package Purchase Successful"
                            : "Review Your Package"}
                    </h2>

                    <p className="text-[#777777] mt-2 leading-relaxed">
                        {paymentSuccess
                            ? "Your payment has been verified and your package is activated."
                            : "Take a moment to review your package details before proceeding to secure payment."}
                    </p>
                </section>

                {/* Payment Success */}
                {paymentSuccess && clientPackage && (
                    <section className="bg-[#F0F8F3] border border-[#CDE8D5] rounded-2xl p-5 sm:p-6">
                        <div className="flex items-center gap-3 mb-4">
                            <div className="w-11 h-11 rounded-full bg-[#D9F0E0] flex items-center justify-center text-xl text-[#23834A]">
                                ✓
                            </div>

                            <div>
                                <h3 className="text-[#237A45] font-bold text-lg">
                                    Payment Successful!
                                </h3>

                                <p className="text-[#568365] text-sm">
                                    Your session package is now active.
                                </p>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-5 pt-5 border-t border-[#CDE8D5]">
                            <div>
                                <p className="text-[#568365] text-xs uppercase tracking-wider">
                                    Total Sessions
                                </p>
                                <p className="text-[#237A45] text-xl font-bold mt-1">
                                    {clientPackage.totalSessions}
                                </p>
                            </div>

                            <div>
                                <p className="text-[#568365] text-xs uppercase tracking-wider">
                                    Remaining Sessions
                                </p>
                                <p className="text-[#237A45] text-xl font-bold mt-1">
                                    {clientPackage.remainingSessions}
                                </p>
                            </div>

                            <div className="sm:col-span-2">
                                <p className="text-[#568365] text-xs uppercase tracking-wider">
                                    Valid Until
                                </p>
                                <p className="text-[#237A45] font-semibold mt-1">
                                    {new Date(
                                        clientPackage.expiryDate
                                    ).toLocaleDateString("en-IN")}
                                </p>
                            </div>

                            <div className="sm:col-span-2">
                                <p className="text-[#568365] text-xs uppercase tracking-wider">
                                    Package ID
                                </p>
                                <p className="text-[#237A45] text-sm font-medium mt-1 break-all">
                                    {clientPackage._id}
                                </p>
                            </div>
                        </div>
                    </section>
                )}

                {/* Saved Package Cleanup Warning */}
                {cleanupError && (
                    <div className="bg-[#FFF7E9] border border-[#F2D9A8] text-[#94621B] rounded-xl p-4 text-sm leading-relaxed">
                        <span className="font-semibold">A small note: </span>
                        {cleanupError}
                    </div>
                )}

                {/* Package Card */}
                <section className="bg-white border border-[#E8DCD2] rounded-3xl p-5 sm:p-7 shadow-sm space-y-6">

                    {/* Client Details */}
                    <div>
                        <div className="flex items-center gap-2 mb-4">
                            <div className="w-9 h-9 rounded-xl bg-[#FEF2E8] flex items-center justify-center text-[#FF7F24]">
                                <span className="text-lg">👤</span>
                            </div>

                            <h3 className="text-[#111111] font-bold text-lg">
                                Client Details
                            </h3>
                        </div>

                        <div className="pl-1">
                            <p className="font-semibold text-[#222222]">
                                {client.name}
                            </p>

                            <p className="text-[#777777] text-sm mt-1">
                                {client.email}
                            </p>
                        </div>
                    </div>

                    {/* Package Details */}
                    <div className="border-t border-[#E8DCD2] pt-6">
                        <div className="flex items-center gap-2 mb-5">
                            <div className="w-9 h-9 rounded-xl bg-[#FEF2E8] flex items-center justify-center text-[#FF7F24]">
                                <span className="text-lg">✦</span>
                            </div>

                            <h3 className="text-[#111111] font-bold text-lg">
                                Package Details
                            </h3>
                        </div>

                        <div className="space-y-4 text-sm">
                            <div className="flex justify-between items-start gap-4">
                                <span className="text-[#777777]">Package</span>
                                <span className="font-semibold text-[#222222] text-right">
                                    {packagePurchase.packageName}
                                </span>
                            </div>

                            <div className="flex justify-between items-start gap-4">
                                <span className="text-[#777777]">Therapist</span>
                                <span className="font-semibold text-[#222222] text-right">
                                    {packagePurchase.therapistName}
                                </span>
                            </div>

                            <div className="flex justify-between items-center gap-4">
                                <span className="text-[#777777]">Sessions</span>
                                <span className="font-semibold text-[#222222]">
                                    {packagePurchase.totalSessions}
                                </span>
                            </div>

                            <div className="flex justify-between items-center gap-4">
                                <span className="text-[#777777]">Validity</span>
                                <span className="font-semibold text-[#222222]">
                                    {packagePurchase.validityDays} days
                                </span>
                            </div>

                            <div className="flex justify-between items-center gap-4">
                                <span className="text-[#777777]">Per Session</span>
                                <span className="font-semibold text-[#222222]">
                                    ₹{(packagePurchase.pricePerSession / 100).toFixed(2)}
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Total Amount */}
                    <div className="border-t border-[#E8DCD2] pt-6">
                        <div className="flex justify-between items-center gap-4">
                            <div>
                                <p className="text-[#222222] font-semibold">
                                    Total Amount
                                </p>

                                <p className="text-[#999999] text-xs mt-1">
                                    Secure one-time payment
                                </p>
                            </div>

                            <span className="text-2xl sm:text-3xl font-bold text-[#FF7F24]">
                                ₹{(packagePurchase.totalPrice / 100).toFixed(2)}
                            </span>
                        </div>
                    </div>
                </section>

                {/* Payment Error */}
                {error && (
                    <div className="bg-red-50 border border-red-200 text-red-600 rounded-xl p-4 text-sm leading-relaxed">
                        <span className="font-semibold">Payment notice: </span>
                        {error}
                    </div>
                )}

                {/* Action Button */}
                {!paymentSuccess ? (
                    <div className="space-y-4">
                        <button
                            type="button"
                            onClick={handlePayment}
                            disabled={loading}
                            style={primaryButtonStyle}
                            onMouseEnter={(event) => {
                                if (!loading) handleButtonEnter(event);
                            }}
                            onMouseLeave={handleButtonLeave}
                            className="w-full font-bold py-4 px-6 rounded-xl transition-all duration-200 disabled:opacity-60 disabled:cursor-not-allowed shadow-sm"
                        >
                            {loading
                                ? "Processing..."
                                : "Proceed to Razorpay Payment →"}
                        </button>

                        <p className="text-center text-[#999999] text-xs">
                            Your payment is processed securely through Razorpay.
                        </p>
                    </div>
                ) : (
                    <button
                        type="button"
                        onClick={() => navigate("/client-dashboard")}
                        style={primaryButtonStyle}
                        onMouseEnter={handleButtonEnter}
                        onMouseLeave={handleButtonLeave}
                        className="w-full font-bold py-4 px-6 rounded-xl transition-all duration-200 shadow-sm"
                    >
                        Go to Client Dashboard →
                    </button>
                )}

                {/* Footer */}
                <footer className="text-center pt-2 pb-4">
                    <p className="text-[#AAAAAA] text-xs">
                        UNFAZED · Your journey towards understanding yourself.
                    </p>
                </footer>
            </div>
        </main>
    );
}

export default PackageCheckout;
