import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import axiosInstance from "../api/axiosInstance";
import clientAxiosInstance from "../api/clientAxiosInstance";

function ForgotPassword() {
    const [searchParams] = useSearchParams();
    const role = searchParams.get("role") === "client" ? "client" : "therapist";

    const [email, setEmail] = useState("");
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    const isEmailValid =
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (!isEmailValid || loading) return;

        try {
            setLoading(true);
            setMessage("");
            setError("");

            const api =
                role === "client"
                    ? clientAxiosInstance
                    : axiosInstance;

            const endpoint =
                role === "client"
                    ? "/client-auth/forgot-password"
                    : "/auth/forgot-password";

            const response = await api.post(endpoint, {
                email: email.trim(),
            });

            setMessage(
                response.data.message ||
                "If an account exists with this email, a password reset link has been sent."
            );
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to process your request. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <main className="flex min-h-screen items-center justify-center bg-[#FEF2E8] px-5 py-10 text-[#111111]">

            <div className="w-full max-w-md rounded-3xl border border-[#E8DCD2] bg-white p-8 shadow-2xl shadow-[#111111]/10 sm:p-10">

                {/* Logo */}
                <div className="text-center">
                    <Link
                        to="/"
                        className="text-3xl font-black tracking-tight text-[#111111]"
                    >
                        unfazed<span className="text-[#FF7F24]">.</span>
                    </Link>

                    <p className="mt-2 text-sm font-medium text-[#666666]">
                        Password Recovery
                    </p>
                </div>

                {/* Heading */}
                <div className="mb-7 mt-9">
                    <h2 className="text-2xl font-extrabold tracking-tight text-[#111111]">
                        Forgot Password?
                    </h2>

                    <p className="mt-2 text-sm leading-relaxed text-[#555555]">
                        Enter your registered email address. If an account
                        exists, we'll send you a password reset link.
                    </p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-5">

                    {/* Email */}
                    <div>
                        <label className="mb-2 block text-sm font-bold text-[#222222]">
                            Email Address
                        </label>

                        <input
                            type="email"
                            value={email}
                            onChange={(event) => {
                                setEmail(event.target.value);
                                setMessage("");
                                setError("");
                            }}
                            required
                            autoComplete="email"
                            placeholder="Enter your registered email"
                            className="w-full rounded-xl border-2 border-[#E8DCD2] bg-white p-3.5 text-[#111111] outline-none transition-all placeholder:text-[#999999] focus:border-[#5EADB4] focus:ring-2 focus:ring-[#5EADB4]/20"
                        />
                    </div>

                    {/* Success Message */}
                    {message && (
                        <p className="rounded-xl border border-[#5EADB4]/40 bg-[#BCE2EA]/30 p-3 text-sm font-medium text-[#22666C]">
                            {message}
                        </p>
                    )}

                    {/* Error Message */}
                    {error && (
                        <p className="rounded-xl border border-red-300 bg-red-50 p-3 text-sm font-medium text-red-700">
                            {error}
                        </p>
                    )}

                    {/* Submit Button */}
                    <button
                        type="submit"
                        disabled={!isEmailValid || loading}
                        className={`w-full rounded-full py-3.5 font-extrabold transition-all duration-300 ${
                            !isEmailValid || loading
                                ? "cursor-not-allowed bg-gray-400 text-white opacity-70"
                                : "bg-[#FF7F24] text-white shadow-lg shadow-[#FF7F24]/25 hover:-translate-y-0.5 hover:bg-[#E96B13] hover:shadow-xl"
                        }`}
                    >
                        {loading ? "Sending..." : "Send Reset Link →"}
                    </button>

                </form>

                {/* Back to Login */}
                <p className="mt-7 text-center text-sm text-[#555555]">
                    Remembered your password?{" "}
                    <Link
                        to={
                            role === "client"
                                ? "/login"
                                : "/therapist-login"
                        }
                        className="!font-extrabold !text-[#FF7F24] transition-colors hover:!text-[#E96B13]"
                    >
                        Back to Login
                    </Link>
                </p>

            </div>
        </main>
    );
}

export default ForgotPassword;