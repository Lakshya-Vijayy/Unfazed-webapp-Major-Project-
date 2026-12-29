import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import clientAxiosInstance from "../../api/clientAxiosInstance";

function ClientIntake() {
    const { therapistId } = useParams();

    const CONSENT_VERSION = "unfazed-consent-v1";

    const [formData, setFormData] = useState({
        occupation: "",
        preferredLanguage: "",
        presentingConcern: "",
        relevantHistory: "",
        goals: "",
        concerns: "",
    });

    const [hasConsented, setHasConsented] = useState(false);
    const [consentData, setConsentData] = useState(null);
    const [consentLoading, setConsentLoading] = useState(false);
    const [consentFetching, setConsentFetching] = useState(true);
    const [consentError, setConsentError] = useState("");
    const [consentSuccess, setConsentSuccess] = useState("");

    const [loading, setLoading] = useState(false);
    const [fetching, setFetching] = useState(true);
    const [isCompleted, setIsCompleted] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const checkCompletion = (data) => {
        return Object.values(data).some(
            (value) =>
                typeof value === "string" && value.trim().length > 0
        );
    };

    useEffect(() => {
        const fetchIntake = async () => {
            setFetching(true);
            setError("");

            try {
                const response = await clientAxiosInstance.get(
                    `/client/profile/intake/${therapistId}`
                );

                const savedIntake = response.data.data || {};

                setFormData((previous) => ({
                    ...previous,
                    ...savedIntake,
                }));

                setIsCompleted(checkCompletion(savedIntake));
            } catch (err) {
                setError(
                    err.response?.status === 404
                        ? ""
                        : err.response?.data?.message ||
                          "Unable to load your intake information."
                );
            } finally {
                setFetching(false);
            }
        };

        fetchIntake();
    }, [therapistId]);

    useEffect(() => {
        const fetchConsent = async () => {
            setConsentFetching(true);
            setConsentError("");

            try {
                const response = await clientAxiosInstance.get(
                    `/client/profile/consent/${therapistId}`
                );

                const consent = response.data.data;

                setConsentData(consent);
                setHasConsented(consent.hasConsented);
            } catch (err) {
                setConsentError(
                    err.response?.data?.message ||
                    "Unable to load your consent status."
                );
            } finally {
                setConsentFetching(false);
            }
        };

        fetchConsent();
    }, [therapistId]);

    const handleChange = (e) => {
        const { name, value } = e.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value,
        }));

        setError("");
        setSuccess("");
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        setLoading(true);
        setError("");
        setSuccess("");

        try {
            const response = await clientAxiosInstance.put(
                `/client/profile/intake/${therapistId}`,
                formData
            );

            setIsCompleted(checkCompletion(formData));

            setSuccess(
                response.data.message ||
                "Your intake information has been saved successfully."
            );
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to save your intake information."
            );
        } finally {
            setLoading(false);
        }
    };

    const handleConsentChange = async (action) => {
        setConsentLoading(true);
        setConsentError("");
        setConsentSuccess("");

        try {
            const response = await clientAxiosInstance.patch(
                `/client/profile/consent/${therapistId}`,
                {
                    action,
                    ...(action === "grant" && {
                        consentVersion: CONSENT_VERSION,
                    }),
                }
            );

            setConsentData(response.data.data);
            setHasConsented(response.data.data.hasConsented);

            setConsentSuccess(
                response.data.message ||
                "Your consent preference has been updated."
            );
        } catch (err) {
            setConsentError(
                err.response?.data?.message ||
                "Unable to update your consent preference."
            );
        } finally {
            setConsentLoading(false);
        }
    };

    const inputClass =
        "mt-2 w-full rounded-xl border border-[#E8DCD2] bg-[#FFFCF9] px-4 py-3.5 text-sm text-[#222222] placeholder:text-gray-400 outline-none transition-all duration-200 hover:border-[#FF7F24]/50 focus:border-[#FF7F24] focus:ring-4 focus:ring-[#FF7F24]/10";

    const labelClass =
        "block text-sm font-bold text-[#222222]";

    const sectionHeadingClass =
        "text-lg font-bold text-[#111111]";

    return (
        <main className="relative min-h-screen overflow-hidden bg-[#FFFCF9] text-[#222222]">

            {/* Background decoration */}
            <div className="pointer-events-none absolute -right-32 -top-40 h-[420px] w-[420px] rounded-full bg-[#FEF2E8] blur-3xl opacity-80" />

            <div className="pointer-events-none absolute -bottom-40 -left-32 h-[400px] w-[400px] rounded-full bg-[#FCE8D9] blur-3xl opacity-50" />

            <div className="relative z-10 mx-auto max-w-4xl px-5 py-10 md:px-8 md:py-14">

                {/* Page heading */}
                <section className="mb-9">

                    <div className="mb-4 flex flex-wrap items-center gap-3">

                        <span className="inline-flex items-center gap-2 rounded-full border border-[#FF7F24]/20 bg-[#FEF2E8] px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[1.5px] text-[#E66A15]">
                            <span className="h-1.5 w-1.5 rounded-full bg-[#FF7F24]" />
                            Client Intake
                        </span>

                        {isCompleted && (
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[11px] font-bold tracking-wide text-emerald-700">
                                <svg
                                    className="h-3.5 w-3.5"
                                    viewBox="0 0 20 20"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2.5"
                                >
                                    <path
                                        d="m4 10 4 4 8-8"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                    />
                                </svg>
                                INTAKE COMPLETED
                            </span>
                        )}

                    </div>

                    <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-[#111111] md:text-4xl">
                        Tell Us About Yourself
                        <span className="text-[#FF7F24]">.</span>
                    </h1>

                    <p className="mt-4 max-w-2xl text-sm leading-7 text-gray-500 md:text-base">
                        A little about you can make a meaningful difference.
                        Share your background, concerns, and goals to help
                        your therapist better understand your needs.
                    </p>

                </section>

                {/* Intake form */}
                {fetching ? (

                    <div className="rounded-2xl border border-[#F0E6DD] bg-white p-12 text-center shadow-sm">
                        <div className="mx-auto mb-4 h-9 w-9 animate-spin rounded-full border-[3px] border-[#FF7F24]/20 border-t-[#FF7F24]" />

                        <p className="text-sm font-medium text-gray-500">
                            Loading your intake information...
                        </p>
                    </div>

                ) : (

                    <form
                        onSubmit={handleSubmit}
                        className="overflow-hidden rounded-2xl border border-[#F0E6DD] bg-white shadow-[0_12px_45px_rgba(17,17,17,0.05)]"
                    >

                        {/* Form heading */}
                        <div className="border-b border-[#F0E6DD] bg-gradient-to-r from-[#FFF7F0] to-white px-6 py-6 md:px-8">

                            <div className="flex items-center gap-4">

                                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#FF7F24] text-white shadow-md shadow-[#FF7F24]/20">
                                    <svg
                                        className="h-6 w-6"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="1.8"
                                    >
                                        <path
                                            d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                        />
                                        <path
                                            d="M4 21a8 8 0 0 1 16 0"
                                            strokeLinecap="round"
                                        />
                                    </svg>
                                </div>

                                <div>
                                    <h2 className="text-lg font-bold text-[#111111]">
                                        Personal Information
                                    </h2>

                                    <p className="mt-1 text-xs text-gray-500">
                                        Your information and preferences
                                    </p>
                                </div>

                            </div>

                            {isCompleted && (
                                <div className="mt-5 rounded-xl border border-emerald-100 bg-emerald-50 p-4">
                                    <p className="flex items-center gap-2 text-sm font-semibold text-emerald-700">
                                        <span>✓</span>
                                        Your intake information is saved.
                                    </p>

                                    <p className="mt-1 text-xs leading-relaxed text-emerald-700/80">
                                        You can review and update your details whenever needed.
                                    </p>
                                </div>
                            )}

                        </div>

                        <div className="space-y-7 px-6 py-7 md:px-8 md:py-8">

                            {/* Basic details */}
                            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">

                                <div>
                                    <label
                                        htmlFor="occupation"
                                        className={labelClass}
                                    >
                                        Occupation
                                    </label>

                                    <input
                                        id="occupation"
                                        type="text"
                                        name="occupation"
                                        value={formData.occupation}
                                        onChange={handleChange}
                                        maxLength={100}
                                        placeholder="Enter your occupation"
                                        className={inputClass}
                                    />
                                </div>

                                <div>
                                    <label
                                        htmlFor="preferredLanguage"
                                        className={labelClass}
                                    >
                                        Preferred Language
                                    </label>

                                    <input
                                        id="preferredLanguage"
                                        type="text"
                                        name="preferredLanguage"
                                        value={formData.preferredLanguage}
                                        onChange={handleChange}
                                        maxLength={50}
                                        placeholder="e.g. English, Hindi"
                                        className={inputClass}
                                    />
                                </div>

                            </div>

                            <div className="h-px bg-[#F3EAE3]" />

                            {/* Presenting concern */}
                            <div>
                                <label
                                    htmlFor="presentingConcern"
                                    className={labelClass}
                                >
                                    What brings you here?
                                </label>

                                <p className="mt-1.5 text-xs leading-relaxed text-gray-400">
                                    Share the main concerns or challenges you would like to discuss with your therapist.
                                </p>

                                <textarea
                                    id="presentingConcern"
                                    name="presentingConcern"
                                    value={formData.presentingConcern}
                                    onChange={handleChange}
                                    maxLength={3000}
                                    rows={4}
                                    placeholder="Share what you feel comfortable sharing..."
                                    className={`${inputClass} resize-y`}
                                />
                            </div>

                            {/* Relevant history */}
                            <div>
                                <label
                                    htmlFor="relevantHistory"
                                    className={labelClass}
                                >
                                    Relevant History
                                </label>

                                <p className="mt-1.5 text-xs leading-relaxed text-gray-400">
                                    Is there any background information you would like your therapist to know?
                                </p>

                                <textarea
                                    id="relevantHistory"
                                    name="relevantHistory"
                                    value={formData.relevantHistory}
                                    onChange={handleChange}
                                    maxLength={5000}
                                    rows={4}
                                    placeholder="Share any relevant background information..."
                                    className={`${inputClass} resize-y`}
                                />
                            </div>

                            {/* Goals */}
                            <div>
                                <label
                                    htmlFor="goals"
                                    className={labelClass}
                                >
                                    Your Goals
                                </label>

                                <p className="mt-1.5 text-xs leading-relaxed text-gray-400">
                                    What would you like to work towards?
                                </p>

                                <textarea
                                    id="goals"
                                    name="goals"
                                    value={formData.goals}
                                    onChange={handleChange}
                                    maxLength={3000}
                                    rows={3}
                                    placeholder="Share what you hope to achieve..."
                                    className={`${inputClass} resize-y`}
                                />
                            </div>

                            {/* Additional concerns */}
                            <div>
                                <label
                                    htmlFor="concerns"
                                    className={labelClass}
                                >
                                    Additional Concerns
                                </label>

                                <p className="mt-1.5 text-xs leading-relaxed text-gray-400">
                                    Anything else you would like your therapist to know?
                                </p>

                                <textarea
                                    id="concerns"
                                    name="concerns"
                                    value={formData.concerns}
                                    onChange={handleChange}
                                    maxLength={3000}
                                    rows={3}
                                    placeholder="Anything else you'd like to share..."
                                    className={`${inputClass} resize-y`}
                                />
                            </div>

                            {/* Error */}
                            {error && (
                                <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600">
                                    <span className="font-bold">!</span>
                                    <p>{error}</p>
                                </div>
                            )}

                            {/* Success */}
                            {success && (
                                <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
                                    <span className="font-bold">✓</span>
                                    <p>{success}</p>
                                </div>
                            )}

                            {/* Submit */}
                            <div className="border-t border-[#F3EAE3] pt-6">

                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#FF7F24] px-6 py-4 text-sm font-bold text-white shadow-md shadow-[#FF7F24]/20 transition-all duration-300 hover:bg-[#111111] hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    {loading ? (
                                        <>
                                            <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                                            Saving Information...
                                        </>
                                    ) : (
                                        <>
                                            {isCompleted
                                                ? "Update Intake Information"
                                                : "Save Intake Information"}

                                            <svg
                                                className="h-4 w-4"
                                                viewBox="0 0 24 24"
                                                fill="none"
                                                stroke="currentColor"
                                                strokeWidth="2"
                                            >
                                                <path
                                                    d="M5 12h14m-7-7 7 7-7 7"
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                />
                                            </svg>
                                        </>
                                    )}
                                </button>

                                <p className="mt-3 text-center text-xs text-gray-400">
                                    You can update your intake information at any time.
                                </p>

                            </div>

                        </div>
                    </form>
                )}

                {/* Consent section */}
                <section className="mt-8 overflow-hidden rounded-2xl border border-[#F0E6DD] bg-white shadow-[0_12px_45px_rgba(17,17,17,0.05)]">

                    {/* Consent heading */}
                    <div className="border-b border-[#F0E6DD] bg-gradient-to-r from-[#FFF7F0] to-white px-6 py-6 md:px-8">

                        <div className="flex flex-wrap items-center justify-between gap-4">

                            <div className="flex items-center gap-4">

                                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#FEF2E8] text-[#FF7F24]">
                                    <svg
                                        className="h-6 w-6"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="1.8"
                                    >
                                        <path
                                            d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                        />
                                        <path
                                            d="m9 12 2 2 4-4"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                        />
                                    </svg>
                                </div>

                                <div>
                                    <h2 className={sectionHeadingClass}>
                                        Your Consent
                                    </h2>

                                    <p className="mt-1 text-xs text-gray-500">
                                        Your privacy and your choice
                                    </p>
                                </div>

                            </div>

                            {!consentFetching && !consentError && (
                                <span
                                    className={`rounded-full border px-3 py-1.5 text-[10px] font-bold tracking-wider ${
                                        hasConsented
                                            ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                            : "border-amber-200 bg-amber-50 text-amber-700"
                                    }`}
                                >
                                    {hasConsented
                                        ? "CONSENT GRANTED"
                                        : "CONSENT NOT GRANTED"}
                                </span>
                            )}

                        </div>

                    </div>

                    <div className="px-6 py-6 md:px-8 md:py-7">

                        <p className="text-sm leading-7 text-gray-500">
                            Please review the following information carefully before making your choice.
                        </p>

                        {/* Consent information */}
                        <div className="mt-5 space-y-4 rounded-xl border border-[#F0E6DD] bg-[#FFFCF9] p-5 text-sm leading-7 text-gray-600">

                            <div className="flex items-start gap-3">
                                <span className="mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#FEF2E8] text-xs font-bold text-[#FF7F24]">
                                    01
                                </span>

                                <p>
                                    By granting consent, you agree to share the information you provide through this intake form with the therapist associated with this account for the purpose of discussing and arranging therapy services.
                                </p>
                            </div>

                            <div className="flex items-start gap-3">
                                <span className="mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#FEF2E8] text-xs font-bold text-[#FF7F24]">
                                    02
                                </span>

                                <p>
                                    You are free to decide whether to grant consent. You may withdraw your consent later using this section.
                                </p>
                            </div>

                            <div className="rounded-lg border border-[#E8DCD2] bg-white p-4">
                                <p className="text-xs leading-relaxed text-gray-500">
                                    Please review the applicable privacy information before granting consent. This summary is not a substitute for a complete privacy policy.
                                </p>
                            </div>

                        </div>

                        {/* Consent status */}
                        {consentFetching ? (

                            <div className="mt-6 flex items-center gap-3 text-sm text-gray-500">
                                <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#FF7F24]/20 border-t-[#FF7F24]" />
                                Loading consent status...
                            </div>

                        ) : (

                            <>
                                {consentData?.consentedAt && (
                                    <p className="mt-5 text-xs text-gray-400">
                                        Last granted:{" "}
                                        <span className="font-medium text-gray-600">
                                            {new Date(
                                                consentData.consentedAt
                                            ).toLocaleString("en-IN")}
                                        </span>
                                    </p>
                                )}

                                {consentData?.withdrawnAt && (
                                    <p className="mt-2 text-xs text-gray-400">
                                        Last withdrawn:{" "}
                                        <span className="font-medium text-gray-600">
                                            {new Date(
                                                consentData.withdrawnAt
                                            ).toLocaleString("en-IN")}
                                        </span>
                                    </p>
                                )}

                                {/* Consent error */}
                                {consentError && (
                                    <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600">
                                        {consentError}
                                    </div>
                                )}

                                {/* Consent success */}
                                {consentSuccess && (
                                    <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
                                        ✓ {consentSuccess}
                                    </div>
                                )}

                                {/* Consent actions */}
                                {!consentError && (
                                    <div className="mt-6">

                                        {hasConsented ? (

                                            <button
                                                type="button"
                                                onClick={() =>
                                                    handleConsentChange("withdraw")
                                                }
                                                disabled={consentLoading}
                                                className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-white px-5 py-3.5 text-sm font-bold text-red-500 transition-all duration-300 hover:border-red-300 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                                            >
                                                {consentLoading ? (
                                                    <>
                                                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-red-300 border-t-red-500" />
                                                        Processing...
                                                    </>
                                                ) : (
                                                    "Withdraw Consent"
                                                )}
                                            </button>

                                        ) : (

                                            <button
                                                type="button"
                                                onClick={() =>
                                                    handleConsentChange("grant")
                                                }
                                                disabled={consentLoading}
                                                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#FF7F24] px-5 py-3.5 text-sm font-bold text-white shadow-md shadow-[#FF7F24]/20 transition-all duration-300 hover:bg-[#111111] disabled:cursor-not-allowed disabled:opacity-50"
                                            >
                                                {consentLoading ? (
                                                    <>
                                                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                                                        Processing...
                                                    </>
                                                ) : (
                                                    <>
                                                        I Agree and Grant Consent
                                                        <span>→</span>
                                                    </>
                                                )}
                                            </button>

                                        )}

                                    </div>
                                )}
                            </>
                        )}

                    </div>
                </section>

                {/* Bottom note */}
                <div className="mt-8 text-center">

                    <p className="mx-auto max-w-xl text-xs leading-6 text-gray-400">
                        Share only information you feel comfortable providing.
                        Your consent preference is managed separately from
                        your intake form.
                    </p>

                    <div className="mt-6 flex items-center justify-center gap-3">
                        <span className="h-px w-8 bg-[#E8DCD2]" />

                        <span className="text-[10px] font-bold tracking-[3px] text-gray-400">
                            UNFAZED
                        </span>

                        <span className="h-px w-8 bg-[#E8DCD2]" />
                    </div>

                </div>

            </div>
        </main>
    );
}

export default ClientIntake;
