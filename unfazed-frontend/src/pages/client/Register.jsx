import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import clientAxiosInstance from "../../api/clientAxiosInstance";

function Register() {
    const location = useLocation();

    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [phone, setPhone] = useState("");
    const [password, setPassword] = useState("");

    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState(false);

    const hasMinLength = password.length >= 8;
    const hasUppercase = /[A-Z]/.test(password);
    const passwordValid = hasMinLength && hasUppercase;

    const isFormValid =
        name.trim().length > 0 &&
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) &&
        phone.length === 10 &&
        passwordValid;

    const handlePhoneChange = (event) => {
        const digitsOnly = event.target.value.replace(/\D/g, "").slice(0, 10);
        setPhone(digitsOnly);
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (!passwordValid) {
            setError("Please fulfill all password requirements.");
            return;
        }

        if (phone.length !== 10) {
            setError("Please enter a valid 10-digit phone number.");
            return;
        }

        try {
            setLoading(true);
            setError("");

            await clientAxiosInstance.post("/client-auth/register", {
                name,
                email,
                phone,
                password,
            });

            setSuccess(true);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to create your account. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    const Requirement = ({ fulfilled, children }) => (
        <div className="flex items-center gap-2 text-sm">
            <span
                className={`flex h-5 w-5 items-center justify-center rounded-full text-xs font-bold transition-all duration-200 ${
                    fulfilled
                        ? "bg-[#5EADB4] text-[#111111]"
                        : "bg-[#E8DCD2] text-[#777777]"
                }`}
            >
                {fulfilled ? "✓" : "○"}
            </span>

            <span
                className={
                    fulfilled
                        ? "font-semibold text-[#267B83]"
                        : "text-[#555555]"
                }
            >
                {children}
            </span>
        </div>
    );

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
                        Create your client account
                    </p>
                </div>

                {success ? (
                    <div className="mt-8 space-y-5">
                        <div className="rounded-2xl border-2 border-[#5EADB4] bg-[#BCE2EA]/40 p-5">
                            <h2 className="text-lg font-bold text-[#111111]">
                                Registration successful!
                            </h2>

                            <p className="mt-3 text-sm leading-relaxed text-[#333333]">
                                Please check your email and click the
                                verification link before logging in.
                            </p>
                        </div>

                        <Link
                            to="/login"
                            state={location.state}
                            className="block w-full rounded-full bg-[#FF7F24] py-3.5 text-center font-bold text-white shadow-md transition-all duration-300 hover:bg-[#E96B13] hover:shadow-lg"
                        >
                            Continue to Login →
                        </Link>
                    </div>
                ) : (
                    <>
                        <div className="mb-7 mt-9">
                            <h2 className="text-2xl font-extrabold tracking-tight text-[#111111]">
                                Create Account
                            </h2>

                            <p className="mt-2 text-sm text-[#555555]">
                                Start your journey towards understanding yourself.
                            </p>
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-5">

                            {/* Full Name */}
                            <div>
                                <label className="mb-2 block text-sm font-bold text-[#222222]">
                                    Full Name
                                </label>

                                <input
                                    type="text"
                                    value={name}
                                    onChange={(event) => setName(event.target.value)}
                                    required
                                    autoComplete="name"
                                    className="w-full rounded-xl border-2 border-[#E8DCD2] bg-white p-3.5 text-[#111111] outline-none transition-all placeholder:text-[#999999] focus:border-[#5EADB4] focus:ring-2 focus:ring-[#5EADB4]/20"
                                    placeholder="Enter your name"
                                />
                            </div>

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
                                    autoComplete="email"
                                    className="w-full rounded-xl border-2 border-[#E8DCD2] bg-white p-3.5 text-[#111111] outline-none transition-all placeholder:text-[#999999] focus:border-[#5EADB4] focus:ring-2 focus:ring-[#5EADB4]/20"
                                    placeholder="Enter your email"
                                />
                            </div>

                            {/* Phone */}
                            <div>
                                <label className="mb-2 block text-sm font-bold text-[#222222]">
                                    Phone Number
                                </label>

                                <div className="flex overflow-hidden rounded-xl border-2 border-[#E8DCD2] transition-all focus-within:border-[#5EADB4] focus-within:ring-2 focus-within:ring-[#5EADB4]/20">
                                    <span className="flex items-center border-r-2 border-[#E8DCD2] bg-[#FEF2E8] px-4 text-sm font-bold text-[#333333]">
                                        +91
                                    </span>

                                    <input
                                        type="tel"
                                        inputMode="numeric"
                                        value={phone}
                                        onChange={handlePhoneChange}
                                        required
                                        autoComplete="tel-national"
                                        maxLength={10}
                                        className="w-full bg-white p-3.5 text-[#111111] outline-none placeholder:text-[#999999]"
                                        placeholder="10-digit mobile number"
                                    />
                                </div>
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
                                        onChange={(event) => {
                                            setPassword(event.target.value);
                                            setError("");
                                        }}
                                        required
                                        minLength={8}
                                        autoComplete="new-password"
                                        className="w-full rounded-xl border-2 border-[#E8DCD2] bg-white p-3.5 pr-14 text-[#111111] outline-none transition-all placeholder:text-[#999999] focus:border-[#5EADB4] focus:ring-2 focus:ring-[#5EADB4]/20"
                                        placeholder="Create a password"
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

                                {/* Password Requirements */}
                                <div className="mt-4 space-y-3 rounded-xl border border-[#F1D7C3] bg-[#FEF2E8] p-4">
                                    <p className="text-xs font-extrabold uppercase tracking-wider text-[#333333]">
                                        Password requirements
                                    </p>

                                    <Requirement fulfilled={hasMinLength}>
                                        At least 8 characters
                                    </Requirement>

                                    <Requirement fulfilled={hasUppercase}>
                                        At least one uppercase letter (A–Z)
                                    </Requirement>
                                </div>
                            </div>

                            {/* Error */}
                            {error && (
                                <p className="rounded-xl border border-red-300 bg-red-50 p-3 text-sm font-medium text-red-700">
                                    {error}
                                </p>
                            )}

                            {/* Submit */}
                            <button
                                type="submit"
                                disabled={loading || !isFormValid}
                                className={`w-full rounded-full py-3.5 font-extrabold text-white shadow-lg transition-all duration-300 ${
                                    loading || !isFormValid
                                        ? "cursor-not-allowed bg-[#FFB477] opacity-80 shadow-none"
                                        : "bg-[#FF7F24] shadow-[#FF7F24]/25 hover:-translate-y-0.5 hover:bg-[#E96B13] hover:shadow-xl"
                                }`}
                            >
                                {loading ? "Creating account..." : "Create Account →"}
                            </button>
                        </form>

                        {/* Login Link */}
                        <p className="mt-7 text-center text-sm text-[#555555]">
                            Already have an account?{" "}
                            <Link
                                to="/login"
                                state={location.state}
                                className="!font-extrabold !text-[#FF7F24] transition-colors hover:!text-[#E96B13]"
                            >
                                Login
                            </Link>
                        </p>
                    </>
                )}
            </div>
        </main>
    );
}

export default Register;