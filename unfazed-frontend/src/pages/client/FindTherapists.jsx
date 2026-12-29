import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import axiosInstance from "../../api/axiosInstance";

const specializationGroups = {
    individual: [
        "Anxiety",
        "Depression",
        "Stress Management",
        "Trauma Support",
        "Grief and Loss",
        "Self-Esteem",
        "Anger Management",
        "Emotional Regulation",
        "Work-Life Balance",
        "Personal Growth",
        "Life Transitions",
        "Teen Counselling",
        "Sleep and Wellbeing",
        "Mindfulness",
    ],

    relationship: [
        "Relationship Issues",
        "Couples Therapy",
        "Family Therapy",
        "Parenting Support",
        "Communication Skills",
    ],

    comprehensive: [
        "Anxiety",
        "Depression",
        "Stress Management",
        "Relationship Issues",
        "Couples Therapy",
        "Family Therapy",
        "Trauma Support",
        "Grief and Loss",
        "Self-Esteem",
        "Anger Management",
        "Emotional Regulation",
        "Work-Life Balance",
        "Personal Growth",
        "Life Transitions",
        "Teen Counselling",
        "Parenting Support",
        "Addiction Recovery Support",
        "Sleep and Wellbeing",
        "Communication Skills",
        "Mindfulness",
    ],
};

const categories = [
    {
        id: "individual",
        icon: "👤",
        title: "Personalized Individual Therapy",
        description:
            "Tailored one-on-one sessions focused on mental wellness, personal growth, and coping strategies.",
    },
    {
        id: "relationship",
        icon: "👥",
        title: "Couples and Relationship Therapy",
        description:
            "Structured guidance for partners to strengthen communication, resolve conflicts, and enhance emotional connection.",
    },
    {
        id: "comprehensive",
        icon: "✦",
        title: "Comprehensive Therapeutic Services",
        description:
            "Professional assessments, evidence-based interventions, and treatment planning.",
    },
];

const actionButtonClass =
    "mt-8 block w-full appearance-none border-0 text-center rounded-full bg-[#FF7F24] hover:bg-[#111111] text-white font-semibold py-3.5 transition duration-300 cursor-pointer";

function TherapistAvatar({ gender, name }) {
    const normalizedGender = ["Male", "Female", "Other"].includes(gender)
        ? gender
        : "Other";

    const avatarBackground =
        normalizedGender === "Male"
            ? "#BCE2EA"
            : normalizedGender === "Female"
                ? "#FEF2E8"
                : "#E4F2F2";

    const avatarColor =
        normalizedGender === "Male"
            ? "#5EADB4"
            : normalizedGender === "Female"
                ? "#FF7F24"
                : "#5EADB4";

    return (
        <div
            className="w-40 h-40 rounded-full flex items-center justify-center overflow-hidden"
            style={{ backgroundColor: avatarBackground }}
            role="img"
            aria-label={`${name || "Therapist"} default avatar`}
        >
            <svg
                viewBox="0 0 200 200"
                className="w-full h-full"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
            >
                <circle cx="100" cy="100" r="100" fill={avatarBackground} />

                <path
                    d="M78 133 L78 158 Q100 174 122 158 L122 133 Z"
                    fill="#D6A17B"
                />

                <path
                    d="M35 200 Q39 158 76 151 Q100 169 124 151 Q161 158 165 200 Z"
                    fill={avatarColor}
                />

                <ellipse cx="100" cy="88" rx="43" ry="53" fill="#E8B994" />
                <ellipse cx="57" cy="91" rx="8" ry="13" fill="#E8B994" />
                <ellipse cx="143" cy="91" rx="8" ry="13" fill="#E8B994" />

                {normalizedGender === "Male" && (
                    <>
                        <path
                            d="M57 85 Q49 28 100 30 Q151 28 143 85 L133 65 Q117 49 98 51 Q76 49 65 69 Z"
                            fill="#334155"
                        />
                        <path
                            d="M57 83 Q52 111 65 126 L67 91 Z"
                            fill="#334155"
                        />
                        <path
                            d="M143 83 Q148 111 135 126 L133 91 Z"
                            fill="#334155"
                        />
                    </>
                )}

                {normalizedGender === "Female" && (
                    <>
                        <path
                            d="M56 100 Q42 25 100 25 Q158 25 144 100 L151 151 Q134 162 126 135 L130 78 Q119 51 99 51 Q78 51 69 78 L73 135 Q65 162 49 151 Z"
                            fill="#334155"
                        />
                        <path
                            d="M57 83 Q52 39 100 36 Q144 37 143 83 Q125 59 101 59 Q76 59 57 83 Z"
                            fill="#334155"
                        />
                    </>
                )}

                {normalizedGender === "Other" && (
                    <>
                        <path
                            d="M57 88 Q48 29 100 29 Q152 29 143 88 L135 69 Q119 51 100 52 Q78 51 65 70 Z"
                            fill="#475569"
                        />
                        <path
                            d="M57 83 Q51 112 66 124 L67 91 Z"
                            fill="#475569"
                        />
                        <path
                            d="M143 83 Q149 112 134 124 L133 91 Z"
                            fill="#475569"
                        />
                    </>
                )}

                <ellipse cx="83" cy="91" rx="3" ry="3.5" fill="#334155" />
                <ellipse cx="117" cy="91" rx="3" ry="3.5" fill="#334155" />

                <path
                    d="M100 94 L96 108 Q100 111 104 108"
                    fill="none"
                    stroke="#B87959"
                    strokeWidth="2"
                    strokeLinecap="round"
                />

                <path
                    d="M88 119 Q100 128 112 119"
                    fill="none"
                    stroke="#925B4A"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                />
            </svg>
        </div>
    );
}

function FindTherapists() {
    const [therapists, setTherapists] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [selectedCategory, setSelectedCategory] = useState(null);
    const [modalOpen, setModalOpen] = useState(false);
    const [questionStep, setQuestionStep] = useState(1);

    const [selectedConcerns, setSelectedConcerns] = useState([]);
    const [otherConcern, setOtherConcern] = useState("");

    const [preferredLanguage, setPreferredLanguage] =
        useState("No Preference");

    const [preferredGender, setPreferredGender] =
        useState("No Preference");

    const [filtersApplied, setFiltersApplied] = useState(false);

    useEffect(() => {
        const fetchTherapists = async () => {
            try {
                const response = await axiosInstance.get("/therapists/public");
                setTherapists(response.data.data || []);
            } catch (err) {
                setError(
                    err.response?.data?.message ||
                    "Unable to load therapists."
                );
            } finally {
                setLoading(false);
            }
        };

        fetchTherapists();
    }, []);

    const languages = useMemo(() => {
        const allLanguages = therapists.flatMap(
            (therapist) => therapist.languages || []
        );

        return [...new Set(allLanguages)]
            .filter(Boolean)
            .sort();
    }, [therapists]);

    const openQuestionnaire = (category) => {
        setSelectedCategory(category);
        setSelectedConcerns([]);
        setOtherConcern("");
        setPreferredLanguage("No Preference");
        setPreferredGender("No Preference");
        setQuestionStep(1);
        setModalOpen(true);
    };

    const closeQuestionnaire = () => {
        setModalOpen(false);
        setQuestionStep(1);
    };

    const toggleConcern = (concern) => {
        setSelectedConcerns((previous) =>
            previous.includes(concern)
                ? previous.filter((item) => item !== concern)
                : [...previous, concern]
        );
    };

    const applyQuestionnaire = () => {
        setFiltersApplied(true);
        setModalOpen(false);
        setQuestionStep(1);
    };

    const clearFilters = () => {
        setFiltersApplied(false);
        setSelectedCategory(null);
        setSelectedConcerns([]);
        setOtherConcern("");
        setPreferredLanguage("No Preference");
        setPreferredGender("No Preference");
    };

    const filteredTherapists = useMemo(() => {
        if (!filtersApplied) return therapists;

        let results = [...therapists];

        const concernsToMatch = [
            ...selectedConcerns,
            ...(otherConcern.trim() ? [otherConcern.trim()] : []),
        ];

        if (concernsToMatch.length > 0) {
            results = results.filter((therapist) => {
                const specializations = (
                    therapist.specializations || []
                ).map((item) => item.toLowerCase().trim());

                return concernsToMatch.some((concern) =>
                    specializations.includes(concern.toLowerCase().trim())
                );
            });
        } else if (selectedCategory !== "comprehensive") {
            const categoryKeywords =
                specializationGroups[selectedCategory] || [];

            results = results.filter((therapist) =>
                (therapist.specializations || []).some(
                    (specialization) =>
                        categoryKeywords.some(
                            (keyword) =>
                                keyword.toLowerCase() ===
                                specialization.toLowerCase().trim()
                        )
                )
            );
        }

        if (preferredLanguage !== "No Preference") {
            results = results.filter((therapist) =>
                (therapist.languages || []).some(
                    (language) =>
                        language.toLowerCase() ===
                        preferredLanguage.toLowerCase()
                )
            );
        }

        if (preferredGender !== "No Preference") {
            results = results.filter(
                (therapist) =>
                    (therapist.gender || "").toLowerCase() ===
                    preferredGender.toLowerCase()
            );
        }

        return results;
    }, [
        therapists,
        filtersApplied,
        selectedCategory,
        selectedConcerns,
        otherConcern,
        preferredLanguage,
        preferredGender,
    ]);

    return (
        <main className="min-h-screen bg-[#FFFCF9] text-[#111111]">

            {/* Hero */}
            <section className="max-w-7xl mx-auto px-6 pt-20 pb-16">

                <div className="text-center max-w-3xl mx-auto mb-14">

                    <span className="inline-flex items-center gap-2 bg-[#FEF2E8] text-[#FF7F24] px-5 py-2 rounded-full text-xs font-bold tracking-[0.18em] uppercase">
                        <span className="w-2 h-2 rounded-full bg-[#FF7F24]" />
                        Find Your Support
                    </span>

                    <h1 className="text-4xl md:text-6xl font-bold tracking-tight leading-tight mt-7">
                        Empower Your Mind,
                        <span className="block text-[#FF7F24]">
                            Elevate Your Life.
                        </span>
                    </h1>

                    <p className="text-[#666666] mt-6 max-w-2xl mx-auto text-base md:text-lg leading-relaxed">
                        The right support can make a meaningful difference.
                        Explore our therapists and find someone whose expertise
                        and approach align with your needs.
                    </p>

                    <div className="flex justify-center mt-8">
                        <a
                            href="#therapist-directory"
                            className={actionButtonClass}
                            style={{ color: "#FFFFFF", width: "auto", paddingLeft: "2rem", paddingRight: "2rem", marginTop: 0 }}
                        >
                            Explore Therapists
                            <span className="ml-2">→</span>
                        </a>
                    </div>

                </div>

                {/* Category Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-6xl mx-auto">

                    {categories.map((category, index) => (
                        <article
                            key={category.id}
                            className="group bg-white border border-[#E8DCD2] rounded-3xl p-7 md:p-8 shadow-sm hover:shadow-xl hover:-translate-y-1 hover:border-[#FF7F24] transition duration-300 flex flex-col"
                        >

                            <div className="flex items-center justify-between mb-7">
                                <div className="w-14 h-14 rounded-2xl bg-[#FEF2E8] flex items-center justify-center text-2xl">
                                    {category.icon}
                                </div>

                                <span className="text-sm font-bold text-[#FF7F24]">
                                    0{index + 1}
                                </span>
                            </div>

                            <h2 className="text-xl font-bold leading-snug min-h-[56px]">
                                {category.title}
                            </h2>

                            <p className="text-[#666666] text-sm leading-relaxed mt-4 flex-1">
                                {category.description}
                            </p>

                            <button
                                type="button"
                                onClick={() => openQuestionnaire(category.id)}
                                className={actionButtonClass}
                                style={{ color: "#FFFFFF" }}
                            >
                                Explore This Option
                                <span className="ml-2">→</span>
                            </button>

                        </article>
                    ))}

                </div>
            </section>

            {/* Therapist Directory */}
            <section
                id="therapist-directory"
                className="bg-white border-t border-[#E8DCD2]"
            >
                <div className="max-w-7xl mx-auto px-6 py-20">

                    <div className="flex flex-col sm:flex-row justify-between sm:items-end gap-5 mb-10">

                        <div>
                            <span className="text-[#FF7F24] text-xs font-bold tracking-[0.2em] uppercase">
                                Our Professionals
                            </span>

                            <h2 className="text-3xl md:text-4xl font-bold mt-3">
                                {filtersApplied
                                    ? "Matching Therapists"
                                    : "Meet Our Therapists"}
                            </h2>

                            <p className="text-[#666666] mt-3 max-w-xl leading-relaxed">
                                Explore experienced professionals and learn
                                about their areas of expertise.
                            </p>
                        </div>

                        {filtersApplied && (
                            <button
                                type="button"
                                onClick={clearFilters}
                                className="text-[#FF7F24] font-semibold hover:text-[#111111] transition"
                            >
                                Clear Filters ×
                            </button>
                        )}

                    </div>

                    {filtersApplied && (
                        <div className="flex flex-wrap gap-2 mb-8">
                            {selectedConcerns.map((concern) => (
                                <span
                                    key={concern}
                                    className="bg-[#FEF2E8] text-[#FF7F24] text-xs font-semibold px-4 py-2 rounded-full"
                                >
                                    {concern}
                                </span>
                            ))}

                            {otherConcern.trim() && (
                                <span className="bg-[#FEF2E8] text-[#FF7F24] text-xs font-semibold px-4 py-2 rounded-full">
                                    {otherConcern.trim()}
                                </span>
                            )}

                            {preferredLanguage !== "No Preference" && (
                                <span className="bg-[#BCE2EA]/50 text-[#347D87] text-xs font-semibold px-4 py-2 rounded-full">
                                    {preferredLanguage}
                                </span>
                            )}

                            {preferredGender !== "No Preference" && (
                                <span className="bg-[#BCE2EA]/50 text-[#347D87] text-xs font-semibold px-4 py-2 rounded-full">
                                    {preferredGender}
                                </span>
                            )}
                        </div>
                    )}

                    {loading && (
                        <div className="text-center py-20">
                            <div className="w-10 h-10 border-4 border-[#FEF2E8] border-t-[#FF7F24] rounded-full animate-spin mx-auto" />
                            <p className="text-[#666666] mt-5">
                                Finding your therapists...
                            </p>
                        </div>
                    )}

                    {!loading && error && (
                        <div className="rounded-2xl bg-red-50 border border-red-100 p-7 text-center text-red-600">
                            {error}
                        </div>
                    )}

                    {!loading && !error && filteredTherapists.length === 0 && (
                        <div className="rounded-3xl bg-[#FFFCF9] border border-[#E8DCD2] p-12 text-center">

                            <div className="w-16 h-16 rounded-full bg-[#FEF2E8] flex items-center justify-center text-3xl mx-auto">
                                ✦
                            </div>

                            <h3 className="text-xl font-bold mt-5">
                                No matching therapists found
                            </h3>

                            <p className="text-[#666666] mt-3">
                                Try adjusting your preferences or browse all
                                available therapists.
                            </p>

                            <button
                                type="button"
                                onClick={clearFilters}
                                className="mt-7 bg-[#FF7F24] hover:bg-[#111111] text-white font-semibold px-7 py-3 rounded-full transition"
                            >
                                View All Therapists
                            </button>

                        </div>
                    )}

                    {!loading && !error && filteredTherapists.length > 0 && (
                        <>
                            <p className="text-[#777777] text-sm mb-7">
                                {filteredTherapists.length} therapist
                                {filteredTherapists.length !== 1 ? "s" : ""} available
                            </p>

                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">

                                {filteredTherapists.map((therapist) => (
                                    <article
                                        key={therapist._id}
                                        className="group bg-white border border-[#E8DCD2] rounded-3xl overflow-hidden shadow-sm hover:shadow-xl hover:-translate-y-1 hover:border-[#FF7F24] transition duration-300 flex flex-col"
                                    >

                                        <div className="h-64 bg-[#FEF2E8] flex items-center justify-center overflow-hidden relative">
                                            <div className="absolute top-5 left-5 bg-white/80 backdrop-blur-sm text-[#FF7F24] text-xs font-bold px-4 py-2 rounded-full">
                                                UNFAZED PROFESSIONAL
                                            </div>

                                            <TherapistAvatar
                                                gender={therapist.gender}
                                                name={therapist.name}
                                            />
                                        </div>

                                        <div className="p-7 flex flex-col flex-1">

                                            <h3 className="text-xl font-bold">
                                                {therapist.name}
                                            </h3>

                                            <p className="text-[#666666] text-sm mt-3 leading-relaxed line-clamp-4">
                                                {therapist.bio ||
                                                    "No biography available yet."}
                                            </p>

                                            {therapist.specializations?.length > 0 && (
                                                <div className="mt-6">
                                                    <h4 className="text-xs font-bold text-[#FF7F24] uppercase tracking-wider">
                                                        Specializations
                                                    </h4>

                                                    <div className="flex flex-wrap gap-2 mt-3">
                                                        {therapist.specializations.map(
                                                            (item, index) => (
                                                                <span
                                                                    key={index}
                                                                    className="bg-[#FEF2E8] text-[#FF7F24] text-xs font-medium px-3 py-2 rounded-full"
                                                                >
                                                                    {item}
                                                                </span>
                                                            )
                                                        )}
                                                    </div>
                                                </div>
                                            )}

                                            {therapist.languages?.length > 0 && (
                                                <div className="mt-6">
                                                    <h4 className="text-xs font-bold text-[#347D87] uppercase tracking-wider">
                                                        Languages
                                                    </h4>

                                                    <p className="text-[#666666] text-sm mt-2">
                                                        {therapist.languages.join(", ")}
                                                    </p>
                                                </div>
                                            )}

                                            <div className="mt-auto">
                                                <Link
                                                    to={`/book/${therapist.slug}`}
                                                    onClick={() =>
                                                        window.scrollTo({
                                                            top: 0,
                                                            left: 0,
                                                            behavior: "instant",
                                                        })
                                                    }
                                                    className={actionButtonClass}
                                                    style={{ color: "#FFFFFF" }}
                                                >
                                                    View Profile & Book
                                                    <span className="ml-2">→</span>
                                                </Link>
                                            </div>

                                        </div>
                                    </article>
                                ))}

                            </div>
                        </>
                    )}

                </div>
            </section>

            {/* Questionnaire Modal */}
            {modalOpen && selectedCategory && (
                <div
                    className="fixed inset-0 z-50 bg-[#111111]/60 backdrop-blur-sm flex items-center justify-center p-4"
                    onClick={closeQuestionnaire}
                >
                    <div
                        className="bg-white w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-3xl shadow-2xl p-6 sm:p-9"
                        onClick={(event) => event.stopPropagation()}
                    >

                        {/* Modal Header */}
                        <div className="flex justify-between items-start gap-4">

                            <div>
                                <span className="text-[#FF7F24] text-xs font-bold tracking-[0.2em] uppercase">
                                    Find Your Therapist
                                </span>

                                <h2 className="text-2xl font-bold mt-3">
                                    {questionStep === 1
                                        ? "Let's understand your needs"
                                        : "Your preferences"}
                                </h2>

                                <p className="text-[#777777] text-sm mt-2">
                                    A few simple choices will help narrow down
                                    your options.
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={closeQuestionnaire}
                                className="w-10 h-10 flex-shrink-0 rounded-full bg-[#FEF2E8] text-[#111111] hover:bg-[#FF7F24] hover:text-white text-2xl transition"
                                aria-label="Close questionnaire"
                            >
                                ×
                            </button>

                        </div>

                        {/* Progress */}
                        <div className="flex gap-2 mt-7 mb-8">
                            <div className="h-1.5 flex-1 rounded-full bg-[#FF7F24]" />
                            <div
                                className={`h-1.5 flex-1 rounded-full transition ${
                                    questionStep === 2
                                        ? "bg-[#FF7F24]"
                                        : "bg-[#F1E8E1]"
                                }`}
                            />
                        </div>

                        {/* Step 1 */}
                        {questionStep === 1 && (
                            <div>

                                <h3 className="font-bold text-[#111111]">
                                    What would you like support with?
                                </h3>

                                <p className="text-[#777777] text-sm mt-2">
                                    Select one or more areas. You can skip this question.
                                </p>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-5">

                                    {specializationGroups[selectedCategory].map(
                                        (concern) => {
                                            const selected =
                                                selectedConcerns.includes(concern);

                                            return (
                                                <button
                                                    key={concern}
                                                    type="button"
                                                    onClick={() => toggleConcern(concern)}
                                                    className={`text-left border rounded-xl px-4 py-3 text-sm transition ${
                                                        selected
                                                            ? "border-[#FF7F24] bg-[#FEF2E8] text-[#FF7F24]"
                                                            : "border-[#E8DCD2] hover:border-[#FF7F24] text-[#444444] hover:bg-[#FFFCF9]"
                                                    }`}
                                                >
                                                    <span className="mr-2 font-bold">
                                                        {selected ? "✓" : "○"}
                                                    </span>
                                                    {concern}
                                                </button>
                                            );
                                        }
                                    )}

                                </div>

                                <div className="mt-7">
                                    <label className="block text-sm font-semibold text-[#333333]">
                                        Something else? (Optional)
                                    </label>

                                    <input
                                        type="text"
                                        value={otherConcern}
                                        onChange={(event) =>
                                            setOtherConcern(event.target.value)
                                        }
                                        placeholder="Tell us what you're looking for"
                                        className="mt-2 w-full border border-[#E8DCD2] rounded-xl px-4 py-3 outline-none focus:border-[#FF7F24] focus:ring-2 focus:ring-[#FF7F24]/10 transition"
                                    />
                                </div>

                            </div>
                        )}

                        {/* Step 2 */}
                        {questionStep === 2 && (
                            <div>

                                <div>
                                    <h3 className="font-bold text-[#111111]">
                                        Which language would you prefer?
                                    </h3>

                                    <p className="text-[#777777] text-sm mt-2">
                                        Choose a language in which you feel
                                        comfortable communicating.
                                    </p>

                                    <select
                                        value={preferredLanguage}
                                        onChange={(event) =>
                                            setPreferredLanguage(event.target.value)
                                        }
                                        className="mt-5 w-full border border-[#E8DCD2] rounded-xl px-4 py-3 bg-white outline-none focus:border-[#FF7F24] transition"
                                    >
                                        <option value="No Preference">
                                            No Preference
                                        </option>

                                        {languages.map((language) => (
                                            <option key={language} value={language}>
                                                {language}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div className="mt-8">
                                    <h3 className="font-bold text-[#111111]">
                                        Do you have a therapist gender preference?
                                    </h3>

                                    <p className="text-[#777777] text-sm mt-2">
                                        Choose a preference or leave it open
                                        to all therapists.
                                    </p>

                                    <select
                                        value={preferredGender}
                                        onChange={(event) =>
                                            setPreferredGender(event.target.value)
                                        }
                                        className="mt-5 w-full border border-[#E8DCD2] rounded-xl px-4 py-3 bg-white outline-none focus:border-[#FF7F24] transition"
                                    >
                                        <option value="No Preference">
                                            No Preference
                                        </option>
                                        <option value="Male">Male</option>
                                        <option value="Female">Female</option>
                                        <option value="Other">Other</option>
                                    </select>
                                </div>

                                <p className="text-xs text-[#888888] mt-6 bg-[#FFFCF9] border border-[#E8DCD2] rounded-xl p-4 leading-relaxed">
                                    Your answers are used to filter therapist
                                    profiles. They are not a clinical assessment.
                                </p>

                            </div>
                        )}

                        {/* Modal Actions */}
                        <div className="flex justify-between gap-3 mt-9">

                            {questionStep === 1 ? (
                                <button
                                    type="button"
                                    onClick={closeQuestionnaire}
                                    className="px-5 py-3 rounded-full text-[#666666] hover:bg-[#FFFCF9] font-semibold transition"
                                >
                                    Cancel
                                </button>
                            ) : (
                                <button
                                    type="button"
                                    onClick={() => setQuestionStep(1)}
                                    className="px-5 py-3 rounded-full border border-[#E8DCD2] text-[#333333] hover:bg-[#FFFCF9] font-semibold transition"
                                >
                                    ← Back
                                </button>
                            )}

                            {questionStep === 1 ? (
                                <button
                                    type="button"
                                    onClick={() => setQuestionStep(2)}
                                    className="px-7 py-3 rounded-full bg-[#FF7F24] hover:bg-[#111111] text-white font-semibold transition"
                                >
                                    Continue →
                                </button>
                            ) : (
                                <button
                                    type="button"
                                    onClick={applyQuestionnaire}
                                    className="px-7 py-3 rounded-full bg-[#FF7F24] hover:bg-[#111111] text-white font-semibold transition"
                                >
                                    Find Therapists
                                </button>
                            )}

                        </div>

                    </div>
                </div>
            )}

        </main>
    );
}

export default FindTherapists;
