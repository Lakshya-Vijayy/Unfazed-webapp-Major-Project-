import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import axiosInstance from "../api/axiosInstance";
import clientAxiosInstance from "../api/clientAxiosInstance";

function ResetPassword() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();

    const token = searchParams.get("token");
    const role = searchParams.get("role") === "client" ? "client" : "therapist";

    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    const loginPath = role === "client"
        ? "/client-login"
        : "/therapist-login";

    const handleSubmit = async (event) => {
        event.preventDefault();

        setError("");
        setMessage("");

        if (!token) {
            setError("Invalid or missing password reset link.");
            return;
        }

        if (password.length < 8) {
            setError("Password must be at least 8 characters long.");
            return;
        }

        if (password !== confirmPassword) {
            setError("Passwords do not match.");
            return;
        }

        try {
            setLoading(true);

            const api = role === "client"
                ? clientAxiosInstance
                : axiosInstance;

            const endpoint = role === "client"
                ? "/client-auth/reset-password"
                : "/auth/reset-password";

            const response = await api.post(endpoint, {
                token,
                password,
            });

            setMessage(
                response.data.message || "Password reset successfully."
            );

            setTimeout(() => {
                navigate(loginPath, { replace: true });
            }, 1500);

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to reset password. The link may have expired."
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <main className="min-h-screen bg-[#FEF2E8] flex items-center justify-center px-4 py-10 relative overflow-hidden">

            {/* BACKGROUND DECORATION */}
            <div className="absolute -top-24 -right-24 w-72 h-72 bg-[#FAA21E]/15 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute -bottom-24 -left-24 w-80 h-80 bg-[#BCE2EA]/50 rounded-full blur-3xl pointer-events-none" />

            <div className="relative w-full max-w-md bg-white border border-[#F3DCCB] rounded-3xl p-7 sm:p-9 shadow-xl shadow-[#111111]/5">

                {/* BRAND */}
                <div className="text-center">
                    <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#111111]">
                        UNFAZED<span className="text-[#FF7F24]">.</span>
                    </h1>

                    <p className="text-[#777777] text-sm mt-2">
                        Account Security
                    </p>

                    <div className="w-14 h-1 bg-[#FF7F24] rounded-full mx-auto mt-5" />
                </div>

                {/* HEADING */}
                <div className="mt-8 mb-7">
                    <h2 className="text-2xl font-bold text-[#111111]">
                        Reset Password
                    </h2>

                    <p className="text-[#777777] text-sm mt-2 leading-relaxed">
                        Create a new password for your {role} account.
                        Enter your new password below.
                    </p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-5">

                    {/* NEW PASSWORD */}
                    <div>
                        <label className="block text-sm font-semibold text-[#333333] mb-2">
                            New Password
                        </label>

                        <input
                            type="password"
                            value={password}
                            onChange={(event) => setPassword(event.target.value)}
                            required
                            minLength={8}
                            autoComplete="new-password"
                            placeholder="Enter new password"
                            className="w-full bg-white border border-[#E8D8CC] rounded-xl px-4 py-3 text-[#111111] placeholder-[#999999] outline-none focus:border-[#5EADB4] focus:ring-2 focus:ring-[#BCE2EA] transition"
                        />

                        <p className="text-xs text-[#888888] mt-2">
                            Password must be at least 8 characters long.
                        </p>
                    </div>

                    {/* CONFIRM PASSWORD */}
                    <div>
                        <label className="block text-sm font-semibold text-[#333333] mb-2">
                            Confirm New Password
                        </label>

                        <input
                            type="password"
                            value={confirmPassword}
                            onChange={(event) => setConfirmPassword(event.target.value)}
                            required
                            minLength={8}
                            autoComplete="new-password"
                            placeholder="Confirm new password"
                            className="w-full bg-white border border-[#E8D8CC] rounded-xl px-4 py-3 text-[#111111] placeholder-[#999999] outline-none focus:border-[#5EADB4] focus:ring-2 focus:ring-[#BCE2EA] transition"
                        />
                    </div>

                    {/* ERROR */}
                    {error && (
                        <div className="bg-[#FFF1F0] border border-[#F5C6C2] rounded-xl p-3">
                            <p className="text-[#B42318] text-sm">
                                {error}
                            </p>
                        </div>
                    )}

                    {/* SUCCESS */}
                    {message && (
                        <div className="bg-[#EAF7F0] border border-[#B9E3CE] rounded-xl p-3">
                            <p className="text-[#287D61] text-sm font-medium">
                                {message}
                            </p>

                            <p className="text-[#287D61] text-xs mt-1">
                                Redirecting you to login...
                            </p>
                        </div>
                    )}

                    {/* SUBMIT BUTTON */}
                    <button
                        type="submit"
                        disabled={loading || !token}
                        className="w-full bg-[#FF7F24] hover:bg-[#111111] disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold py-3.5 rounded-xl transition-colors duration-200 shadow-md shadow-[#FF7F24]/20"
                        style={{ color: "#FFFFFF" }}
                    >
                        {loading ? "Updating Password..." : "Reset Password"}
                    </button>

                    {!token && (
                        <p className="text-center text-sm text-[#B42318]">
                            This password reset link is invalid or incomplete.
                        </p>
                    )}
                </form>

                {/* BACK TO LOGIN */}
                <div className="text-center mt-7 pt-5 border-t border-[#F3DCCB]">
                    <Link
                        to={loginPath}
                        className="inline-flex items-center gap-2 text-sm font-semibold text-[#FF7F24] hover:text-[#111111] transition-colors"
                    >
                        <span>←</span>
                        Back to Login
                    </Link>
                </div>

                {/* FOOTER */}
                <p className="text-center text-xs text-[#AAAAAA] mt-6">
                    © UNFAZED. Your privacy matters.
                </p>

            </div>
        </main>
    );
}

export default ResetPassword;
