import { useEffect, useRef, useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import axiosInstance from "../../api/axiosInstance";

function VerifyEmail() {
    const [searchParams] = useSearchParams();

    const [status, setStatus] = useState("loading");
    const [message, setMessage] = useState("Verifying your email...");

    const attemptedToken = useRef(null);

    const token = searchParams.get("token");

    useEffect(() => {
        const verifyEmail = async () => {
            if (!token) {
                setStatus("error");
                setMessage("Verification token is missing.");
                return;
            }

            if (attemptedToken.current === token) {
                return;
            }

            attemptedToken.current = token;

            try {
                const response = await axiosInstance.get(
                    `/client-auth/verify-email?token=${encodeURIComponent(token)}`
                );

                setStatus("success");
                setMessage(response.data.message);
            } catch (error) {
                setStatus("error");
                setMessage(
                    error.response?.data?.message ||
                    "Email verification failed. Please try again."
                );
            }
        };

        verifyEmail();
    }, [token]);

    return (
        <main className="min-h-screen bg-[#FFFCF9] flex items-center justify-center p-6 text-[#111111]">
            <div className="w-full max-w-md rounded-3xl border border-[#E8DCD2] bg-white p-8 sm:p-10 text-center shadow-lg">

                {/* Brand */}
                <h1 className="text-3xl font-extrabold tracking-wider text-[#FF7F24] mb-8">
                    UNFAZED
                </h1>

                {/* Status Icon */}
                <div
                    className={`w-20 h-20 mx-auto mb-6 rounded-full flex items-center justify-center text-3xl font-bold ${
                        status === "loading"
                            ? "bg-[#FEF2E8] text-[#FF7F24]"
                            : status === "success"
                                ? "bg-[#BCE2EA] text-[#347D87]"
                                : "bg-[#FEF2E8] text-[#FAA21E]"
                    }`}
                >
                    {status === "loading" ? (
                        <div className="w-9 h-9 border-4 border-[#F5D6BE] border-t-[#FF7F24] rounded-full animate-spin" />
                    ) : status === "success" ? (
                        "✓"
                    ) : (
                        "!"
                    )}
                </div>

                {/* Heading */}
                <h2 className="text-2xl font-bold text-[#111111] mb-3">
                    {status === "loading"
                        ? "Verifying Email"
                        : status === "success"
                            ? "Email Verified!"
                            : "Verification Failed"}
                </h2>

                {/* Main Message */}
                <p className="text-[#666666] leading-relaxed">
                    {message}
                </p>

                {/* Success Message */}
                {status === "success" && (
                    <div className="mt-6 rounded-xl bg-[#BCE2EA]/40 border border-[#BCE2EA] p-4">
                        <p className="text-[#347D87] text-sm font-medium">
                            Your account is now verified. You can log in.
                        </p>
                    </div>
                )}

                {/* Error Message */}
                {status === "error" && (
                    <div className="mt-6 rounded-xl bg-[#FEF2E8] border border-[#FAA21E]/40 p-4">
                        <p className="text-[#A85C13] text-sm font-medium">
                            You may need a new verification link.
                        </p>
                    </div>
                )}

                {/* Navigation Buttons */}
                <div className="flex flex-col gap-3 mt-8">

                    {status === "success" && (
                        <Link
                            to="/client-login"
                            className="w-full rounded-xl bg-[#FF7F24] px-6 py-3.5 font-semibold text-white hover:bg-[#111111] transition-colors shadow-sm"
                            style={{ color: "#FFFFFF" }}
                        >
                            Login Now
                        </Link>
                    )}

                    <Link
                        to="/"
                        className="w-full rounded-xl border border-[#E8DCD2] bg-white px-6 py-3.5 font-semibold text-[#111111] hover:bg-[#FEF2E8] hover:border-[#FF7F24] transition-colors"
                    >
                        Return Home
                    </Link>

                </div>

                <p className="text-xs text-[#999999] mt-8">
                    Your journey towards understanding yourself starts here.
                </p>
            </div>
        </main>
    );
}

export default VerifyEmail;
