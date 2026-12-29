import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import axiosInstance from "../../api/axiosInstance";

function VerifyTherapistEmail() {
    const [searchParams] = useSearchParams();

    const [status, setStatus] = useState("loading");
    const [message, setMessage] = useState(
        "Verifying your email address..."
    );

    const [email, setEmail] = useState("");
    const [resendLoading, setResendLoading] = useState(false);
    const [resendMessage, setResendMessage] = useState("");
    const [resendError, setResendError] = useState("");

    const requestStarted = useRef(false);

    useEffect(() => {
        const verifyEmail = async () => {
            if (requestStarted.current) return;

            requestStarted.current = true;

            const token = searchParams.get("token");

            if (!token) {
                setStatus("error");
                setMessage(
                    "The verification link is invalid or incomplete. Please enter your registered email address below to request a new link."
                );
                return;
            }

            try {
                const response = await axiosInstance.get(
                    `/auth/verify-email?token=${encodeURIComponent(token)}`
                );

                setStatus("success");
                setMessage(
                    response.data?.message ||
                    "Your email address has been verified successfully."
                );
            } catch (error) {
                setStatus("error");
                setMessage(
                    error.response?.data?.message ||
                    "Email verification failed. The link may have expired or already been used."
                );
            }
        };

        verifyEmail();
    }, [searchParams]);

    // Resend verification email
    const handleResendVerification = async (event) => {
        event.preventDefault();

        if (resendLoading) return;

        setResendMessage("");
        setResendError("");

        if (!email.trim()) {
            setResendError("Please enter your registered email address.");
            return;
        }

        try {
            setResendLoading(true);

            await axiosInstance.post("/auth/resend-verification", {
                email: email.trim(),
            });

            setResendMessage(
                "Your request has been processed. If an eligible unverified therapist account exists, a new verification email will be sent. Please check your inbox and spam folder."
            );
        } catch (error) {
            setResendError(
                error.response?.data?.message ||
                "Unable to process your request. Please try again later."
            );
        } finally {
            setResendLoading(false);
        }
    };

    const inputClass =
        "w-full rounded-xl border-2 border-[#E8DCD2] bg-white p-3.5 text-[#111111] outline-none transition-all placeholder:text-[#999999] focus:border-[#5EADB4] focus:ring-2 focus:ring-[#5EADB4]/20";

    return (
        <main className="flex min-h-screen items-center justify-center bg-[#FEF2E8] px-5 py-10 text-[#111111]">
            <div className="w-full max-w-lg rounded-3xl border border-[#E8DCD2] bg-white p-8 text-center shadow-2xl shadow-[#111111]/10 sm:p-10">

                {/* Logo */}
                <Link
                    to="/"
                    className="text-3xl font-black tracking-tight text-[#111111]"
                >
                    unfazed<span className="text-[#FF7F24]">.</span>
                </Link>

                <p className="mt-2 text-sm font-medium text-[#666666]">
                    Therapist Email Verification
                </p>

                {/* Loading */}
                {status === "loading" && (
                    <div className="mt-10">
                        <div className="mx-auto mb-6 h-16 w-16 animate-spin rounded-full border-4 border-[#E8DCD2] border-t-[#FF7F24]" />

                        <h1 className="text-2xl font-extrabold text-[#111111]">
                            Verifying Your Email
                        </h1>

                        <p className="mt-3 text-sm leading-6 text-[#666666]">
                            Please wait while we verify your email address.
                        </p>
                    </div>
                )}

                {/* Success */}
                {status === "success" && (
                    <div className="mt-10">
                        <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-[#BCE2EA]/40">
                            <svg
                                xmlns="http://www.w3.org/2000/svg"
                                width="44"
                                height="44"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="#22666C"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            >
                                <path d="M20 6 9 17l-5-5" />
                            </svg>
                        </div>

                        <h1 className="text-2xl font-extrabold text-[#111111]">
                            Email Verified Successfully!
                        </h1>

                        <p className="mt-4 text-sm leading-7 text-[#555555]">
                            {message}
                        </p>

                        <p className="mt-3 text-sm leading-6 text-[#555555]">
                            Your therapist account is now verified.
                            You can log in to access your UNFAZED dashboard.
                        </p>

                        <Link
                            to="/therapist-login"
                            className="mt-8 inline-flex w-full items-center justify-center rounded-full bg-[#FF7F24] px-6 py-3.5 font-extrabold text-white shadow-lg shadow-[#FF7F24]/25 transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#111111] hover:shadow-xl"
                            style={{ color: "#FFFFFF" }}
                        >
                            Login as Therapist →
                        </Link>
                    </div>
                )}

                {/* Error */}
                {status === "error" && (
                    <div className="mt-10">
                        <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-[#FEF2E8]">
                            <svg
                                xmlns="http://www.w3.org/2000/svg"
                                width="44"
                                height="44"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="#E96B13"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            >
                                <circle cx="12" cy="12" r="10" />
                                <path d="M12 8v4" />
                                <path d="M12 16h.01" />
                            </svg>
                        </div>

                        <h1 className="text-2xl font-extrabold text-[#111111]">
                            Verification Failed
                        </h1>

                        <p className="mt-4 text-sm leading-7 text-[#666666]">
                            {message}
                        </p>

                        <div className="mt-7 rounded-2xl border border-[#E8DCD2] bg-[#FEF2E8] p-5 text-left">
                            <h2 className="text-base font-extrabold text-[#111111]">
                                Request a New Verification Link
                            </h2>

                            <p className="mt-2 text-sm leading-6 text-[#666666]">
                                Enter the email address you used during therapist registration.
                            </p>

                            <form
                                onSubmit={handleResendVerification}
                                className="mt-5"
                            >
                                <label
                                    htmlFor="verification-email"
                                    className="mb-2 block text-sm font-bold text-[#222222]"
                                >
                                    Email Address
                                </label>

                                <input
                                    id="verification-email"
                                    type="email"
                                    value={email}
                                    onChange={(event) => {
                                        setEmail(event.target.value);
                                        setResendMessage("");
                                        setResendError("");
                                    }}
                                    placeholder="Enter your registered email"
                                    autoComplete="email"
                                    required
                                    className={inputClass}
                                />

                                {/* Resend feedback */}
                                {resendMessage && (
                                    <div className="mt-4 rounded-xl border border-[#5EADB4]/40 bg-[#BCE2EA]/30 p-3 text-sm leading-6 text-[#22666C]">
                                        {resendMessage}
                                    </div>
                                )}

                                {resendError && (
                                    <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm leading-6 text-red-700">
                                        {resendError}
                                    </div>
                                )}

                                <button
                                    type="submit"
                                    disabled={resendLoading}
                                    className={`mt-5 w-full rounded-full py-3.5 font-extrabold transition-all duration-300 ${
                                        resendLoading
                                            ? "cursor-not-allowed bg-[#FFB477] opacity-70"
                                            : "bg-[#FF7F24] shadow-lg shadow-[#FF7F24]/20 hover:-translate-y-0.5 hover:bg-[#111111] hover:shadow-xl"
                                    }`}
                                    style={{ color: "#FFFFFF" }}
                                >
                                    {resendLoading
                                        ? "Sending Verification Email..."
                                        : "Resend Verification Email"}
                                </button>
                            </form>
                        </div>

                        <Link
                            to="/therapist-login"
                            className="mt-6 inline-flex w-full items-center justify-center rounded-full border-2 border-[#FF7F24] px-6 py-3.5 font-bold text-[#FF7F24] transition-all duration-300 hover:bg-[#FF7F24] hover:text-white"
                        >
                            Back to Therapist Login
                        </Link>
                    </div>
                )}

                {/* Footer */}
                <p className="mt-9 text-xs text-[#999999]">
                    © {new Date().getFullYear()} UNFAZED. All rights reserved.
                </p>
            </div>
        </main>
    );
}

export default VerifyTherapistEmail;
