import { useState } from "react";
import { Link } from "react-router-dom";
import axiosInstance from "../../api/axiosInstance";
import SpecializationSelector from "../../components/SpecializationSelector";

function Requirement({ met, children }) {
    return (
        <div className="flex items-center gap-2 text-xs">
            <span
                className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                    met
                        ? "bg-[#5EADB4] text-white"
                        : "bg-[#E8DCD2] text-[#777777]"
                }`}
            >
                {met ? "✓" : ""}
            </span>

            <span className={met ? "text-[#22666C]" : "text-[#777777]"}>
                {children}
            </span>
        </div>
    );
}

function TherapistRegister() {
    const [formData, setFormData] = useState({
        name: "",
        email: "",
        password: "",
        confirmPassword: "",
        bio: "",
        gender: "",
        specializations: [],
        languages: "",
    });

    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [resendLoading, setResendLoading] = useState(false);
    const [resendMessage, setResendMessage] = useState("");
    const [resendError, setResendError] = useState("");
    const [error, setError] = useState("");
    const [registrationComplete, setRegistrationComplete] = useState(false);

    const passwordMinLength = formData.password.length >= 8;
    const passwordHasUppercase = /[A-Z]/.test(formData.password);

    const passwordValid =
        passwordMinLength && passwordHasUppercase;

    const passwordsMatch =
        formData.password.length > 0 &&
        formData.password === formData.confirmPassword;

    const isFormValid =
        formData.name.trim().length > 0 &&
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim()) &&
        passwordValid &&
        passwordsMatch &&
        formData.gender !== "" &&
        formData.specializations.length > 0;

    const handleChange = (event) => {
        const { name, value } = event.target;

        setFormData((prev) => ({
            ...prev,
            [name]: value,
        }));

        setError("");
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        setError("");

        if (loading || !isFormValid) return;

        if (!passwordValid) {
            setError("Please satisfy all password requirements.");
            return;
        }

        if (!passwordsMatch) {
            setError("Passwords do not match.");
            return;
        }

        try {
            setLoading(true);

            const payload = {
                name: formData.name.trim(),
                email: formData.email.trim(),
                password: formData.password,
                bio: formData.bio.trim(),
                gender: formData.gender,
                specializations: formData.specializations,
                languages: formData.languages
                    .split(",")
                    .map((language) => language.trim())
                    .filter(Boolean),
            };

            await axiosInstance.post("/auth/register", payload);

            setRegistrationComplete(true);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Registration failed. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    // Resend verification email
    const handleResendVerification = async () => {
        if (resendLoading) return;

        setResendMessage("");
        setResendError("");

        try {
            setResendLoading(true);

            await axiosInstance.post("/auth/resend-verification", {
                email: formData.email.trim(),
            });

            setResendMessage(
                "Verification email sent successfully! Please check your inbox."
            );
        } catch (err) {
            setResendError(
                err.response?.data?.message ||
                "Unable to resend verification email. Please try again later."
            );
        } finally {
            setResendLoading(false);
        }
    };

    const eyeIcon = (visible) =>
        visible ? (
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
        );

    const inputClass =
        "w-full rounded-xl border-2 border-[#E8DCD2] bg-white p-3.5 text-[#111111] outline-none transition-all placeholder:text-[#999999] focus:border-[#5EADB4] focus:ring-2 focus:ring-[#5EADB4]/20";

    const labelClass =
        "mb-2 block text-sm font-bold text-[#222222]";

    return (
        <main className="flex min-h-screen items-center justify-center bg-[#FEF2E8] px-5 py-10 text-[#111111]">
            <div className="w-full max-w-2xl rounded-3xl border border-[#E8DCD2] bg-white p-6 shadow-2xl shadow-[#111111]/10 sm:p-10">

                {/* Logo */}
                <div className="mb-8 text-center">
                    <Link
                        to="/"
                        className="text-3xl font-black tracking-tight text-[#111111]"
                    >
                        unfazed<span className="text-[#FF7F24]">.</span>
                    </Link>

                    <p className="mt-2 text-sm font-medium text-[#666666]">
                        Therapist Registration
                    </p>
                </div>

                {registrationComplete ? (
                    /* Email Sent Confirmation */
                    <div className="py-8 text-center">
                        <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-[#BCE2EA]/40">
                            <svg
                                xmlns="http://www.w3.org/2000/svg"
                                width="44"
                                height="44"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="#22666C"
                                strokeWidth="1.8"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            >
                                <rect x="3" y="5" width="18" height="14" rx="2" />
                                <path d="m3 7 9 6 9-6" />
                                <path d="m16 11 2 2 4-4" />
                            </svg>
                        </div>

                        <h2 className="text-2xl font-extrabold tracking-tight text-[#111111]">
                            Verification Email Sent!
                        </h2>

                        <p className="mt-3 text-sm leading-7 text-[#555555]">
                            Your therapist account has been created successfully.
                            We've sent a verification link to your email address.
                        </p>

                        <div className="mt-7 rounded-2xl border border-[#5EADB4]/40 bg-[#BCE2EA]/30 p-5">
                            <p className="text-xs font-semibold uppercase tracking-wider text-[#22666C]">
                                Verification email sent to
                            </p>

                            <p className="mt-3 break-all text-lg font-extrabold text-[#111111]">
                                {formData.email.trim()}
                            </p>
                        </div>

                        <div className="mt-6 rounded-xl bg-[#FEF2E8] p-4 text-left">
                            <p className="font-bold text-[#222222]">
                                What should you do next?
                            </p>

                            <ol className="mt-3 space-y-2 text-sm leading-6 text-[#555555]">
                                <li>1. Open your Gmail inbox.</li>
                                <li>2. Find the verification email from UNFAZED.</li>
                                <li>3. Click the Verify Email button in that email.</li>
                                <li>4. After successful verification, you can log in as a therapist.</li>
                            </ol>
                        </div>

                        <p className="mt-6 text-sm leading-6 text-[#777777]">
                            Can't find the email? Please check your spam or junk folder.
                        </p>

                        {/* Resend feedback */}
                        {resendMessage && (
                            <div className="mt-5 rounded-xl border border-[#5EADB4]/40 bg-[#BCE2EA]/30 p-3 text-sm font-semibold text-[#22666C]">
                                {resendMessage}
                            </div>
                        )}

                        {resendError && (
                            <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-medium text-red-700">
                                {resendError}
                            </div>
                        )}

                        {/* Resend Verification Button */}
                        <button
                            type="button"
                            onClick={handleResendVerification}
                            disabled={resendLoading}
                            className={`mt-6 w-full rounded-full py-3.5 font-extrabold transition-all duration-300 ${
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

                        <p className="mt-3 text-xs text-[#999999]">
                            You can request another verification link if you haven't received the email.
                        </p>

                        <p className="mt-5 text-xs text-[#999999]">
                            You must verify your email before logging in.
                        </p>

                        <Link
                            to="/"
                            className="mt-7 inline-flex items-center justify-center rounded-full border-2 border-[#E8DCD2] px-7 py-3 font-bold text-[#555555] transition-all hover:border-[#FF7F24] hover:text-[#FF7F24]"
                        >
                            Back to Home
                        </Link>
                    </div>
                ) : (
                    <>
                        {/* Heading */}
                        <div className="mb-7">
                            <h2 className="text-2xl font-extrabold tracking-tight text-[#111111]">
                                Join UNFAZED
                            </h2>

                            <p className="mt-2 text-sm text-[#555555]">
                                Create your therapist account and start your journey with us.
                            </p>
                        </div>

                        {/* Error */}
                        {error && (
                            <div className="mb-5 rounded-xl border border-red-300 bg-red-50 p-3 text-sm font-medium text-red-700">
                                {error}
                            </div>
                        )}

                        <form onSubmit={handleSubmit} className="space-y-5">

                            {/* Full Name */}
                            <div>
                                <label className={labelClass}>
                                    Full Name
                                </label>

                                <input
                                    type="text"
                                    name="name"
                                    value={formData.name}
                                    onChange={handleChange}
                                    required
                                    autoComplete="name"
                                    placeholder="Enter your full name"
                                    className={inputClass}
                                />
                            </div>

                            {/* Email */}
                            <div>
                                <label className={labelClass}>
                                    Email Address
                                </label>

                                <input
                                    type="email"
                                    name="email"
                                    value={formData.email}
                                    onChange={handleChange}
                                    required
                                    autoComplete="email"
                                    placeholder="Enter your email"
                                    className={inputClass}
                                />
                            </div>

                            {/* Gender */}
                            <div>
                                <label className={labelClass}>
                                    Gender
                                </label>

                                <select
                                    name="gender"
                                    value={formData.gender}
                                    onChange={handleChange}
                                    required
                                    className={`${inputClass} appearance-none`}
                                >
                                    <option value="" disabled>
                                        Select your gender
                                    </option>

                                    <option value="Male">Male</option>
                                    <option value="Female">Female</option>
                                    <option value="Other">Other</option>
                                </select>

                                <p className="mt-2 text-xs text-[#777777]">
                                    This helps us display an appropriate default profile avatar.
                                </p>
                            </div>

                            {/* Password */}
                            <div>
                                <label className={labelClass}>
                                    Password
                                </label>

                                <div className="relative">
                                    <input
                                        type={showPassword ? "text" : "password"}
                                        name="password"
                                        value={formData.password}
                                        onChange={handleChange}
                                        required
                                        autoComplete="new-password"
                                        placeholder="Create your password"
                                        className={`${inputClass} pr-14`}
                                    />

                                    <button
                                        type="button"
                                        onClick={() => setShowPassword((prev) => !prev)}
                                        aria-label={showPassword ? "Hide password" : "Show password"}
                                        title={showPassword ? "Hide password" : "Show password"}
                                        className="absolute right-4 top-1/2 -translate-y-1/2 text-[#555555] transition-colors hover:text-[#FF7F24]"
                                    >
                                        {eyeIcon(showPassword)}
                                    </button>
                                </div>

                                <div className="mt-3 space-y-2 rounded-xl bg-[#FEF2E8] p-3">
                                    <p className="mb-2 text-xs font-bold text-[#444444]">
                                        Password must contain:
                                    </p>

                                    <Requirement met={passwordMinLength}>
                                        At least 8 characters
                                    </Requirement>

                                    <Requirement met={passwordHasUppercase}>
                                        At least one uppercase letter (A-Z)
                                    </Requirement>
                                </div>
                            </div>

                            {/* Confirm Password */}
                            <div>
                                <label className={labelClass}>
                                    Confirm Password
                                </label>

                                <div className="relative">
                                    <input
                                        type={showConfirmPassword ? "text" : "password"}
                                        name="confirmPassword"
                                        value={formData.confirmPassword}
                                        onChange={handleChange}
                                        required
                                        autoComplete="new-password"
                                        placeholder="Confirm your password"
                                        className={`${inputClass} pr-14`}
                                    />

                                    <button
                                        type="button"
                                        onClick={() =>
                                            setShowConfirmPassword((prev) => !prev)
                                        }
                                        aria-label={
                                            showConfirmPassword
                                                ? "Hide password"
                                                : "Show password"
                                        }
                                        title={
                                            showConfirmPassword
                                                ? "Hide password"
                                                : "Show password"
                                        }
                                        className="absolute right-4 top-1/2 -translate-y-1/2 text-[#555555] transition-colors hover:text-[#FF7F24]"
                                    >
                                        {eyeIcon(showConfirmPassword)}
                                    </button>
                                </div>

                                {formData.confirmPassword.length > 0 && (
                                    <p
                                        className={`mt-2 text-xs font-medium ${
                                            passwordsMatch
                                                ? "text-[#22666C]"
                                                : "text-red-600"
                                        }`}
                                    >
                                        {passwordsMatch
                                            ? "✓ Passwords match"
                                            : "Passwords do not match"}
                                    </p>
                                )}
                            </div>

                            {/* Professional Bio */}
                            <div>
                                <label className={labelClass}>
                                    Professional Bio
                                </label>

                                <textarea
                                    name="bio"
                                    value={formData.bio}
                                    onChange={handleChange}
                                    rows={4}
                                    placeholder="Tell clients about your professional experience and approach..."
                                    className={`${inputClass} resize-y`}
                                />
                            </div>

                            {/* Specializations */}
                            <div>
                                <SpecializationSelector
                                    value={formData.specializations}
                                    onChange={(specializations) => {
                                        setFormData((prev) => ({
                                            ...prev,
                                            specializations,
                                        }));
                                        setError("");
                                    }}
                                />
                            </div>

                            {/* Languages */}
                            <div>
                                <label className={labelClass}>
                                    Languages
                                </label>

                                <input
                                    type="text"
                                    name="languages"
                                    value={formData.languages}
                                    onChange={handleChange}
                                    placeholder="e.g. English, Hindi"
                                    className={inputClass}
                                />

                                <p className="mt-2 text-xs text-[#777777]">
                                    Separate multiple languages with commas.
                                </p>
                            </div>

                            {/* Submit Button */}
                            <button
                                type="submit"
                                disabled={!isFormValid || loading}
                                className={`w-full rounded-full py-3.5 font-extrabold shadow-lg transition-all duration-300 ${
                                    !isFormValid || loading
                                        ? "cursor-not-allowed bg-[#FFB477] text-white opacity-70 shadow-none"
                                        : "bg-[#FF7F24] text-white shadow-[#FF7F24]/25 hover:-translate-y-0.5 hover:bg-[#E96B13] hover:shadow-xl"
                                }`}
                                style={{ color: "#FFFFFF" }}
                            >
                                {loading
                                    ? "Creating Account..."
                                    : "Create Therapist Account →"}
                            </button>
                        </form>

                        {/* Login Link */}
                        <p className="mt-7 text-center text-sm text-[#555555]">
                            Already have an account?{" "}
                            <Link
                                to="/therapist-login"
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

export default TherapistRegister;
