import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axiosInstance from "../../api/axiosInstance";

function TherapistLogin() {
    const navigate = useNavigate();

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");

    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const isFormValid =
        email.trim().length > 0 && password.trim().length > 0;

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (!isFormValid || loading) return;

        try {
            setLoading(true);
            setError("");

            const response = await axiosInstance.post("/auth/login", {
                email,
                password,
            });

            localStorage.setItem("token", response.data.token);

            navigate("/therapist/dashboard");

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to sign in. Please check your credentials."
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
                        Therapist Workspace
                    </p>
                </div>

                {/* Heading */}
                <div className="mb-7 mt-9">
                    <h2 className="text-2xl font-extrabold tracking-tight text-[#111111]">
                        Therapist Login
                    </h2>

                    <p className="mt-2 text-sm text-[#555555]">
                        Welcome back. Continue to your workspace.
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
                            onChange={(event) => setEmail(event.target.value)}
                            required
                            autoComplete="username"
                            placeholder="Enter your email"
                            className="w-full rounded-xl border-2 border-[#E8DCD2] bg-white p-3.5 text-[#111111] outline-none transition-all placeholder:text-[#999999] focus:border-[#5EADB4] focus:ring-2 focus:ring-[#5EADB4]/20"
                        />
                    </div>

                    {/* Password */}
                    <div>
                        <label className="mb-2 block text-sm font-bold text-[#222222]">
                            Password
                        </label>

                        <div className="relative">
                            <input
                                type={showPassword ? "text" : "password"}
                                value={password}
                                onChange={(event) => setPassword(event.target.value)}
                                required
                                autoComplete="current-password"
                                placeholder="Enter your password"
                                className="w-full rounded-xl border-2 border-[#E8DCD2] bg-white p-3.5 pr-14 text-[#111111] outline-none transition-all placeholder:text-[#999999] focus:border-[#5EADB4] focus:ring-2 focus:ring-[#5EADB4]/20"
                            />

                            {/* Show / Hide Password */}
                            <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                aria-label={showPassword ? "Hide password" : "Show password"}
                                title={showPassword ? "Hide password" : "Show password"}
                                className="absolute right-4 top-1/2 -translate-y-1/2 text-[#555555] transition-colors hover:text-[#FF7F24]"
                            >
                                {showPassword ? (
                                    <svg
                                        xmlns="http://www.w3.org/2000/svg"
                                        width="22"
                                        height="22"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="2"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                    >
                                        <path d="m3 3 18 18" />
                                        <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8" />
                                        <path d="M9.9 5.2A10.8 10.8 0 0 1 12 5c5 0 9 4.5 10 7-0.5 1.2-1.5 2.5-2.8 3.5" />
                                        <path d="M6.2 6.2C3.8 7.7 2.5 10 2 12c1 2.5 5 7 10 7 1.3 0 2.5-.3 3.6-.8" />
                                    </svg>
                                ) : (
                                    <svg
                                        xmlns="http://www.w3.org/2000/svg"
                                        width="22"
                                        height="22"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="2"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                    >
                                        <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
                                        <circle cx="12" cy="12" r="3" />
                                    </svg>
                                )}
                            </button>
                        </div>

                        {/* Forgot Password */}
                        <div className="mt-3 text-right">
                            <Link
                                to="/forgot-password?role=therapist"
                                className="!text-sm !font-bold !text-[#FF7F24] transition-colors hover:!text-[#E96B13]"
                            >
                                Forgot Password?
                            </Link>
                        </div>
                    </div>

                    {/* Error */}
                    {error && (
                        <p className="rounded-xl border border-red-300 bg-red-50 p-3 text-sm font-medium text-red-700">
                            {error}
                        </p>
                    )}

                    {/* Login Button */}
                    <button
                        type="submit"
                        disabled={!isFormValid || loading}
                        className={`w-full rounded-full py-3.5 font-extrabold shadow-lg transition-all duration-300 ${
                            !isFormValid || loading
                                ? "cursor-not-allowed bg-gray-400 text-white opacity-70 shadow-none"
                                : "bg-[#FF7F24] text-white shadow-[#FF7F24]/25 hover:-translate-y-0.5 hover:bg-[#E96B13] hover:shadow-xl"
                        }`}
                    >
                        {loading ? "Logging in..." : "Sign In →"}
                    </button>

                </form>

                {/* Register Link */}
                <p className="mt-7 text-center text-sm text-[#555555]">
                    Don't have a therapist account?{" "}
                    <Link
                        to="/therapist-register"
                        className="!font-extrabold !text-[#FF7F24] transition-colors hover:!text-[#E96B13]"
                    >
                        Register
                    </Link>
                </p>

                {/* Client Login */}
                <p className="mt-4 text-center text-sm text-[#555555]">
                    Are you a client?{" "}
                    <Link
                        to="/login"
                        className="!font-extrabold !text-[#FF7F24] transition-colors hover:!text-[#E96B13]"
                    >
                        Client Login
                    </Link>
                </p>

                {/* Back to Home */}
                <p className="mt-5 text-center text-sm">
                    <Link
                        to="/"
                        className="!font-bold !text-[#555555] transition-colors hover:!text-[#FF7F24]"
                    >
                        ← Back to Home
                    </Link>
                </p>

            </div>
        </main>
    );
}

export default TherapistLogin;