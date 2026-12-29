import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axiosInstance from "../../api/axiosInstance";

function ClientProfile() {
    const { id } = useParams();
    const navigate = useNavigate();

    const [client, setClient] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [expandedSections, setExpandedSections] = useState({
        overview: true,
        intake: true,
        consent: true,
    });

    useEffect(() => {
        const fetchClient = async () => {
            setLoading(true);
            setError("");

            try {
                const response = await axiosInstance.get(`/clients/${id}`);
                setClient(response.data.data);
            } catch (err) {
                setError(
                    err.response?.data?.message ||
                    "Unable to load client profile."
                );
            } finally {
                setLoading(false);
            }
        };

        fetchClient();
    }, [id]);

    const toggleSection = (section) => {
        setExpandedSections((prev) => ({
            ...prev,
            [section]: !prev[section],
        }));
    };

    const intakeFields = [
        { label: "Occupation", key: "occupation" },
        { label: "Preferred Language", key: "preferredLanguage" },
        { label: "Presenting Concern", key: "presentingConcern" },
        { label: "Relevant History", key: "relevantHistory" },
        { label: "Goals", key: "goals" },
        { label: "Additional Concerns", key: "concerns" },
    ];

    const consent = client?.consent;

    const sectionButton = (section) => (
        <button
            type="button"
            onClick={() => toggleSection(section)}
            aria-expanded={!!expandedSections[section]}
            aria-label={
                expandedSections[section]
                    ? "Collapse section"
                    : "Expand section"
            }
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FF7F24] text-white text-2xl font-medium hover:bg-[#111111] transition-colors duration-200"
        >
            {expandedSections[section] ? "−" : "+"}
        </button>
    );

    return (
        <main className="min-h-screen bg-white text-[#111111]">

            <div className="max-w-5xl mx-auto px-5 sm:px-6 py-8 sm:py-10">

                {loading ? (
                    <div className="text-center py-16 text-[#FF7F24] font-medium">
                        Loading client profile...
                    </div>
                ) : error ? (
                    <div className="bg-[#FEF2E8] border border-[#F3DCCB] text-[#B94A48] rounded-xl p-5">
                        {error}
                    </div>
                ) : client && (
                    <div className="space-y-6">

                        {/* CLIENT OVERVIEW */}
                        <section className="bg-white border border-[#F3DCCB] rounded-2xl shadow-sm overflow-hidden">

                            <div className="flex justify-between items-center gap-4 p-5 sm:p-6">

                                <div>
                                    <p className="text-[#FF7F24] text-xs font-bold tracking-wider">
                                        CLIENT PROFILE
                                    </p>

                                    <h1 className="text-2xl sm:text-3xl font-bold text-[#111111] mt-2">
                                        Client Overview
                                    </h1>

                                    <p className="text-[#777777] text-sm mt-1">
                                        Personal information and account details.
                                    </p>
                                </div>

                                {sectionButton("overview")}

                            </div>

                            {expandedSections.overview && (
                                <div className="px-5 sm:px-6 pb-6">

                                    <div className="bg-[#FEF2E8] border border-[#F3DCCB] rounded-xl p-5 sm:p-6">

                                        <div className="flex flex-wrap justify-between items-start gap-4">

                                            <div className="min-w-0">

                                                <h2 className="text-xl font-bold text-[#111111]">
                                                    {client.name}
                                                </h2>

                                                <p className="text-[#777777] mt-2 break-all">
                                                    {client.email || "No email provided"}
                                                </p>

                                                <p className="text-[#777777] mt-1">
                                                    {client.phone || "No phone provided"}
                                                </p>

                                                {client.clientAccountId && (
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            navigate(
                                                                `/therapist/chat/${client.therapistId?._id || client.therapistId}/${client._id}`
                                                            )
                                                        }
                                                        className="mt-5 bg-[#FF7F24] text-white hover:bg-[#111111] font-semibold px-5 py-2.5 rounded-xl transition-colors duration-200"
                                                        style={{ color: "#FFFFFF" }}
                                                    >
                                                        Open Chat
                                                    </button>
                                                )}

                                            </div>

                                            <span className="bg-[#EAF7F0] text-[#287D61] border border-[#B9E3CE] px-4 py-2 rounded-full text-sm font-semibold capitalize">
                                                {client.status}
                                            </span>

                                        </div>

                                        <div className="grid sm:grid-cols-2 gap-4 mt-7">

                                            <div className="bg-white border border-[#E8D8CC] rounded-xl p-4">
                                                <p className="text-[#888888] text-xs">
                                                    Client Since
                                                </p>

                                                <p className="text-[#111111] font-semibold mt-2">
                                                    {new Date(client.createdAt).toLocaleDateString("en-IN")}
                                                </p>
                                            </div>

                                            <div className="bg-white border border-[#E8D8CC] rounded-xl p-4">
                                                <p className="text-[#888888] text-xs">
                                                    Last Updated
                                                </p>

                                                <p className="text-[#111111] font-semibold mt-2">
                                                    {new Date(client.updatedAt).toLocaleDateString("en-IN")}
                                                </p>
                                            </div>

                                        </div>

                                    </div>

                                </div>
                            )}

                        </section>

                        {/* INTAKE INFORMATION */}
                        <section className="bg-white border border-[#F3DCCB] rounded-2xl shadow-sm overflow-hidden">

                            <div className="flex justify-between items-center gap-4 p-5 sm:p-6">

                                <div>
                                    <p className="text-[#FF7F24] text-xs font-bold tracking-wider">
                                        CLIENT INTAKE
                                    </p>

                                    <h2 className="text-xl sm:text-2xl font-bold text-[#111111] mt-2">
                                        Intake Information
                                    </h2>

                                    <p className="text-[#777777] text-sm mt-2">
                                        Information shared by the client across appointments with you.
                                    </p>
                                </div>

                                {sectionButton("intake")}

                            </div>

                            {expandedSections.intake && (
                                <div className="px-5 sm:px-6 pb-6">

                                    <div className="bg-[#FEF2E8] border border-[#F3DCCB] rounded-xl px-5 sm:px-6">

                                        {intakeFields.map((field) => (
                                            <div
                                                key={field.key}
                                                className="border-b border-[#E8D8CC] py-5 last:border-0"
                                            >

                                                <h3 className="text-sm font-semibold text-[#333333]">
                                                    {field.label}
                                                </h3>

                                                <p className="text-[#666666] mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed">
                                                    {client.intake?.[field.key]?.trim()
                                                        || "Not provided"}
                                                </p>

                                            </div>
                                        ))}

                                    </div>

                                </div>
                            )}

                        </section>

                        {/* CONSENT INFORMATION */}
                        <section className="bg-white border border-[#F3DCCB] rounded-2xl shadow-sm overflow-hidden">

                            <div className="flex justify-between items-center gap-4 p-5 sm:p-6">

                                <div>
                                    <p className="text-[#FF7F24] text-xs font-bold tracking-wider">
                                        CLIENT CONSENT
                                    </p>

                                    <h2 className="text-xl sm:text-2xl font-bold text-[#111111] mt-2">
                                        Consent Status
                                    </h2>

                                    <p className="text-[#777777] text-sm mt-2">
                                        Review the client's consent information.
                                    </p>
                                </div>

                                {sectionButton("consent")}

                            </div>

                            {expandedSections.consent && (
                                <div className="px-5 sm:px-6 pb-6">

                                    <div className="bg-[#FEF2E8] border border-[#F3DCCB] rounded-xl p-5 sm:p-6">

                                        <div className="flex flex-wrap items-center gap-3">

                                            <span
                                                className={`px-4 py-2 rounded-full text-sm font-semibold border ${
                                                    consent?.hasConsented
                                                        ? "bg-[#EAF7F0] text-[#287D61] border-[#B9E3CE]"
                                                        : consent?.withdrawnAt
                                                            ? "bg-[#FCE8E6] text-[#B94A48] border-[#F1C5C1]"
                                                            : "bg-[#FFF6E5] text-[#A66B12] border-[#F5D9A8]"
                                                }`}
                                            >
                                                {consent?.hasConsented
                                                    ? "Consent Granted"
                                                    : consent?.withdrawnAt
                                                        ? "Consent Withdrawn"
                                                        : "Consent Not Granted"}
                                            </span>

                                        </div>

                                        {consent?.consentVersion && (
                                            <div className="bg-white border border-[#E8D8CC] rounded-xl p-4 mt-5">
                                                <p className="text-[#888888] text-xs">
                                                    Consent Version
                                                </p>

                                                <p className="text-[#111111] text-sm font-semibold mt-2">
                                                    {consent.consentVersion}
                                                </p>
                                            </div>
                                        )}

                                        {consent?.consentedAt && (
                                            <div className="bg-white border border-[#E8D8CC] rounded-xl p-4 mt-3">
                                                <p className="text-[#888888] text-xs">
                                                    Granted On
                                                </p>

                                                <p className="text-[#111111] text-sm font-semibold mt-2">
                                                    {new Date(consent.consentedAt).toLocaleString("en-IN")}
                                                </p>
                                            </div>
                                        )}

                                        {consent?.withdrawnAt && (
                                            <div className="bg-white border border-[#E8D8CC] rounded-xl p-4 mt-3">
                                                <p className="text-[#888888] text-xs">
                                                    Withdrawn On
                                                </p>

                                                <p className="text-[#111111] text-sm font-semibold mt-2">
                                                    {new Date(consent.withdrawnAt).toLocaleString("en-IN")}
                                                </p>
                                            </div>
                                        )}

                                    </div>

                                </div>
                            )}

                        </section>

                    </div>
                )}

            </div>

        </main>
    );
}

export default ClientProfile;
