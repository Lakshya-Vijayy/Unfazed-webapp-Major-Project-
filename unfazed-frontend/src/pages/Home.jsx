import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axiosInstance from "../api/axiosInstance";

const therapistPath = "/find-therapists";

const goToTop = () => {
    window.scrollTo({
        top: 0,
        left: 0,
        behavior: "instant",
    });
};

const specialties = [
    {
        title: "Anxiety & Panic",
        description:
            "Understand what triggers your anxiety and develop healthier ways to manage overwhelming moments.",
        icon: "🌿",
    },
    {
        title: "Depression",
        description:
            "Find a supportive space to talk through difficult emotions and work towards feeling better.",
        icon: "☀️",
    },
    {
        title: "Relationships & Couples",
        description:
            "Explore communication, emotional patterns, and ways to build healthier relationships.",
        icon: "🤝",
    },
    {
        title: "Trauma & PTSD",
        description:
            "Work with a qualified professional in a supportive environment at a pace that feels comfortable.",
        icon: "🦋",
    },
    {
        title: "Grief & Loss",
        description:
            "Make space for difficult emotions and receive support while navigating change and loss.",
        icon: "🌱",
    },
    {
        title: "Burnout & Work Stress",
        description:
            "Explore work-related stress, boundaries, and ways to create a healthier balance.",
        icon: "🌤️",
    },
];

const services = [
    {
        title: "Individual Therapy",
        description:
            "A private space to understand your experiences, explore your emotions, and work towards meaningful change.",
        icon: "🧡",
    },
    {
        title: "Teen Therapy",
        description:
            "A supportive environment for teenagers navigating emotions, relationships, school, and life changes.",
        icon: "🌼",
    },
    {
        title: "Couple Therapy",
        description:
            "Work together to understand relationship patterns, improve communication, and build mutual understanding.",
        icon: "💬",
    },
];

const testimonials = [
    {
        name: "Neha Venu Gopal",
        text: "Having a space where I could talk openly and feel heard made a meaningful difference to my experience.",
    },
    {
        name: "Astha Keshri",
        text: "The process helped me understand my thoughts better and approach difficult situations with more clarity.",
    },
    {
        name: "Anu Saluja",
        text: "I appreciated having someone listen without judgement and help me work through what I was experiencing.",
    },
    {
        name: "Anu Shree",
        text: "The sessions gave me an opportunity to reflect, learn, and take small steps forward.",
    },
];

const faqs = [
    {
        question: "Is online therapy effective?",
        answer:
            "Online therapy can be a useful way to access professional mental health support. It offers flexibility and allows you to speak with a therapist from a place where you feel comfortable. Your experience will depend on your needs, the therapist, and the approach used.",
    },
    {
        question: "Are my sessions confidential?",
        answer:
            "Your privacy is important. Therapists are expected to follow professional confidentiality standards and explain the limits of confidentiality before beginning sessions. You can ask your therapist about their privacy practices at any time.",
    },
    {
        question: "What if I don't connect with my therapist?",
        answer:
            "A good therapeutic relationship matters. If you feel that your therapist is not the right fit, you can contact the UNFAZED team to discuss available alternatives.",
    },
    {
        question: "Are your therapists qualified professionals?",
        answer:
            "UNFAZED aims to connect people with trained mental health professionals. You can explore therapist profiles to learn about their qualifications, experience, and areas of practice.",
    },
    {
        question: "I've never tried therapy. I don't know where to start.",
        answer:
            "You do not need to have everything figured out before your first session. You can start with a Discovery Call, share what is bringing you to therapy, and discuss what kind of support may be suitable.",
    },
];

const blogs = [
    {
        category: "Work & Mental Health",
        title: "Imposter Syndrome: Why You Feel Like a Fraud at Work",
        description:
            "Understand why self-doubt can persist even when you are doing well, and how to approach it.",
        content: [
            "Imposter feelings can show up even when you have worked hard, developed useful skills, and received positive feedback. You might find yourself questioning whether you really deserve your achievements or worrying that someone will eventually discover that you are not as capable as they think.",
            "These feelings can be influenced by perfectionism, comparison, workplace expectations, and previous experiences. Recognising the pattern is a useful first step. Try to notice the difference between what you know and what you fear might happen.",
            "You can also keep track of positive feedback, acknowledge the effort behind your work, and speak with someone you trust when self-doubt becomes difficult to manage. If these feelings are affecting your everyday life, a mental health professional can help you explore them.",
        ],
    },
    {
        category: "Relationships",
        title: "Gaslighting: Signs Someone Is Making You Doubt Yourself",
        description:
            "Learn about unhealthy communication patterns and why trusting your own experiences matters.",
        content: [
            "Gaslighting describes a pattern of behaviour in which someone repeatedly makes another person question their memory, perceptions, or understanding of events. It can happen in different kinds of relationships.",
            "You might notice repeated denial of events, dismissal of your feelings, or conversations that leave you feeling confused about what happened. A single disagreement does not automatically mean gaslighting; patterns and context matter.",
            "It can help to talk with someone you trust, write down important events for your own clarity, and seek professional support if a relationship is affecting your wellbeing. You deserve to have your experiences treated with respect.",
        ],
    },
    {
        category: "Understanding Anxiety",
        title: "Panic Attack vs Anxiety Attack: How to Tell the Difference",
        description:
            "Explore how anxiety and panic experiences can differ and when professional support may help.",
        content: [
            "Anxiety and panic are related experiences, but they are not always the same. Anxiety can build around a worry, situation, or anticipated event. Panic can involve a sudden and intense wave of fear or discomfort.",
            "People experience these feelings differently. It is not always possible to identify what is happening based on one symptom or experience alone, and other health conditions can sometimes cause similar symptoms.",
            "If these experiences are recurring, distressing, or interfering with daily activities, consider speaking with a qualified healthcare professional. They can help you understand what is happening and discuss suitable support.",
        ],
    },
    {
        category: "Emotional Wellbeing",
        title: "Lonely on New Year's Eve? Why It Hurts and What Helps",
        description:
            "A look at loneliness, expectations, and ways to approach difficult moments with care.",
        content: [
            "New Year's Eve can come with expectations about celebration, connection, and having everything figured out. Seeing other people's celebrations can sometimes make a quiet evening feel more difficult.",
            "Loneliness is not a measure of your worth or the quality of your life. People experience connection in different ways, and there is no single correct way to spend a special occasion.",
            "You could make a simple plan that feels comfortable, reach out to someone you trust, or give yourself permission to treat the evening like any other day. If loneliness has been persistent, talking with a mental health professional may help.",
        ],
    },
    {
        category: "Seasonal Wellbeing",
        title: "Winter Blues: Why You Feel Low When the Days Get Shorter",
        description:
            "Explore how seasonal changes can affect mood, energy, and everyday routines.",
        content: [
            "Changes in daylight, weather, and daily routines can affect how some people feel. You might notice differences in energy, motivation, sleep, or your interest in usual activities.",
            "Maintaining a regular routine, staying connected with people, and making time for activities you enjoy may support your general wellbeing. Small changes can be easier to maintain than trying to change everything at once.",
            "If changes in mood are persistent or affect everyday functioning, consider speaking with a healthcare professional. They can help you understand the possible reasons and discuss appropriate support.",
        ],
    },
    {
        category: "Students",
        title: "Pre-Board Exam Stress: How to Bounce Back Before Boards",
        description:
            "Understand academic pressure and explore practical ways to approach stressful periods.",
        content: [
            "Exams can bring pressure from expectations, deadlines, and uncertainty about results. It is understandable to feel overwhelmed when several responsibilities come together.",
            "Breaking study tasks into smaller parts, taking regular breaks, asking questions when you are stuck, and maintaining a realistic routine can make preparation feel more manageable.",
            "Remember that an exam is one part of your educational journey, not a complete measure of your abilities or future. If stress feels difficult to manage, speak with a trusted adult, school counsellor, or qualified mental health professional.",
        ],
    },
];

function SectionHeading({
    eyebrow,
    title,
    description,
    center = true,
    dark = false,
}) {
    return (
        <div className={`${center ? "mx-auto text-center" : ""} mb-12 max-w-3xl`}>
            {eyebrow && (
                <p className="mb-3 text-sm font-bold uppercase tracking-[0.18em] text-unfazed-orange">
                    {eyebrow}
                </p>
            )}

            <h2 className={`section-heading ${dark ? "!text-white" : ""}`}>
                {title}
            </h2>

            {description && (
                <p
                    className={`mt-4 text-base leading-8 sm:text-lg ${
                        dark ? "text-gray-300" : "section-description"
                    }`}
                >
                    {description}
                </p>
            )}
        </div>
    );
}

function TherapistInitials({ name }) {
    const initials = name
        ?.trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part.charAt(0).toUpperCase())
        .join("");

    return (
        <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-unfazed-peach text-3xl font-bold text-unfazed-orange">
            {initials || "UN"}
        </div>
    );
}

function Home() {
    const [expandedBlog, setExpandedBlog] = useState(null);

    const [therapists, setTherapists] = useState([]);
    const [therapistsLoading, setTherapistsLoading] = useState(true);
    const [therapistsError, setTherapistsError] = useState("");

    const toggleBlog = (title) => {
        setExpandedBlog((current) => (current === title ? null : title));
    };

    useEffect(() => {
        let isMounted = true;

        const fetchTherapists = async () => {
            try {
                setTherapistsLoading(true);
                setTherapistsError("");

                const response = await axiosInstance.get("/therapists/public");

                if (!isMounted) return;

                const therapistData = response.data?.data;

                setTherapists(
                    Array.isArray(therapistData) ? therapistData : []
                );
            } catch (error) {
                console.error("Unable to fetch public therapists:", error);

                if (isMounted) {
                    setTherapistsError(
                        "We couldn't load therapist profiles right now. Please try again."
                    );
                }
            } finally {
                if (isMounted) {
                    setTherapistsLoading(false);
                }
            }
        };

        fetchTherapists();

        return () => {
            isMounted = false;
        };
    }, []);

    return (
        <main className="overflow-hidden bg-white text-unfazed-black">
            <style>{`
                @keyframes unfazedFadeUp {
                    from {
                        opacity: 0;
                        transform: translateY(24px);
                    }
                    to {
                        opacity: 1;
                        transform: translateY(0);
                    }
                }

                @keyframes unfazedFloat {
                    0%, 100% {
                        transform: translateY(0);
                    }
                    50% {
                        transform: translateY(-10px);
                    }
                }

                .animate-fade-up {
                    animation: unfazedFadeUp 0.8s ease-out both;
                }

                .animate-fade-up-delay {
                    animation: unfazedFadeUp 0.8s ease-out 0.15s both;
                }

                .animate-float {
                    animation: unfazedFloat 5s ease-in-out infinite;
                }

                .hover-lift {
                    transition:
                        transform 0.25s ease,
                        box-shadow 0.25s ease,
                        border-color 0.25s ease;
                }

                .hover-lift:hover {
                    transform: translateY(-6px);
                    box-shadow: 0 14px 30px rgba(17, 17, 17, 0.1);
                }

                .discovery-cta {
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    gap: 12px;
                    border: 2px solid #FF7F24;
                    border-radius: 12px;
                    padding: 16px 22px;
                    background: #111111;
                    color: white;
                    font-weight: 700;
                    box-shadow: 0 8px 20px rgba(17, 17, 17, 0.16);
                    transition:
                        transform 0.2s ease,
                        background-color 0.2s ease,
                        box-shadow 0.2s ease;
                }

                .discovery-cta:hover {
                    transform: translateY(-3px);
                    background: #FF7F24;
                    color: white;
                    box-shadow: 0 12px 24px rgba(255, 127, 36, 0.25);
                }

                .discovery-cta:focus-visible {
                    outline: 3px solid #5EADB4;
                    outline-offset: 4px;
                }

                @media (prefers-reduced-motion: reduce) {
                    *,
                    *::before,
                    *::after {
                        scroll-behavior: auto !important;
                        animation-duration: 0.01ms !important;
                        animation-iteration-count: 1 !important;
                        transition-duration: 0.01ms !important;
                    }
                }
            `}</style>

            {/* Hero */}
            <section className="relative bg-unfazed-peach">
                <div className="page-container grid min-h-[650px] items-center gap-12 py-16 lg:grid-cols-2 lg:py-24">
                    <div className="relative z-10 animate-fade-up">
                        <span className="badge-orange mb-6">
                            Online Counselling Services | Online Therapy Sessions
                        </span>

                        <p className="mb-4 text-sm font-bold uppercase tracking-widest text-unfazed-orange">
                            A space to understand yourself
                        </p>

                        <h1 className="max-w-2xl text-4xl font-extrabold leading-[1.12] tracking-tight sm:text-5xl lg:text-6xl">
                            Break the cycle.
                            <span className="block text-unfazed-orange">
                                Before it breaks another relationship.
                            </span>
                        </h1>

                        <p className="mt-7 max-w-xl text-lg leading-8 text-gray-700">
                            Your pain has a pattern. It didn't start with you, but it can
                            end with you. UNFAZED connects you with mental health
                            professionals who can help you understand your experiences
                            and work towards meaningful change.
                        </p>

                        <div className="mt-9 flex flex-col gap-4 sm:flex-row">
                            <Link
                                to={therapistPath}
                                onClick={goToTop}
                                className="btn btn-primary"
                            >
                                Find My Therapist <span aria-hidden="true">→</span>
                            </Link>

                            <Link
                                to={therapistPath}
                                onClick={goToTop}
                                className="btn btn-secondary"
                            >
                                Take a Discovery Call
                            </Link>
                        </div>

                        <div className="mt-9 flex flex-wrap gap-x-7 gap-y-3 text-sm font-semibold text-gray-700">
                            <span>✓ Privacy-conscious support</span>
                            <span>✓ Professional therapists</span>
                            <span>✓ Online sessions</span>
                        </div>
                    </div>

                    <div className="relative mx-auto w-full max-w-lg animate-fade-up-delay">
                        <div className="absolute -right-8 -top-8 h-40 w-40 rounded-full bg-unfazed-golden/30 blur-2xl" />

                        <div className="relative rounded-[32px] bg-white p-4 shadow-xl shadow-orange-900/10">
                            <div className="animate-float flex min-h-[420px] flex-col items-center justify-center rounded-[24px] bg-gradient-to-br from-unfazed-blue to-unfazed-peach p-8 text-center">
                                <div className="mb-6 flex h-36 w-36 items-center justify-center rounded-full bg-white text-7xl shadow-lg">
                                    🌿
                                </div>

                                <span className="badge-teal mb-4">A space for you</span>

                                <h2 className="text-3xl font-bold">
                                    You don't have to figure it all out alone.
                                </h2>

                                <p className="mt-4 max-w-sm leading-7 text-gray-700">
                                    Start with a conversation. Take the next step at your own pace.
                                </p>

                                <Link
                                    to={therapistPath}
                                    onClick={goToTop}
                                    className="btn btn-primary mt-7"
                                >
                                    Explore Therapists
                                </Link>
                            </div>
                        </div>

                        <div className="absolute -bottom-6 -left-6 hidden rounded-2xl bg-white p-5 shadow-lg sm:block">
                            <p className="text-sm font-semibold text-gray-500">
                                Your journey
                            </p>
                            <p className="mt-1 text-lg font-bold">
                                Starts with understanding.
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* Introduction */}
            <section className="page-section">
                <div className="page-container">
                    <div className="grid gap-10 md:grid-cols-3">
                        <div className="hover-lift rounded-2xl bg-unfazed-peach p-7">
                            <p className="text-3xl">🔒</p>
                            <h3 className="mt-4 text-xl font-bold">
                                Your privacy matters
                            </h3>
                            <p className="mt-3 leading-7 text-gray-600">
                                A space where you can discuss your experiences with care and respect.
                            </p>
                        </div>

                        <div className="hover-lift rounded-2xl bg-unfazed-blue/40 p-7">
                            <p className="text-3xl">🧠</p>
                            <h3 className="mt-4 text-xl font-bold">
                                Professional support
                            </h3>
                            <p className="mt-3 leading-7 text-gray-600">
                                Explore therapists and learn about their experience and areas of practice.
                            </p>
                        </div>

                        <div className="hover-lift rounded-2xl bg-orange-50 p-7">
                            <p className="text-3xl">💻</p>
                            <h3 className="mt-4 text-xl font-bold">
                                Online sessions
                            </h3>
                            <p className="mt-3 leading-7 text-gray-600">
                                Connect online and explore session options that work with your schedule.
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* Why therapy */}
            <section className="page-section bg-[#FFFAF6]">
                <div className="page-container grid items-center gap-12 lg:grid-cols-2">
                    <div className="hover-lift rounded-[28px] bg-unfazed-blue/50 p-8 sm:p-12">
                        <div className="flex min-h-[300px] flex-col items-center justify-center text-center">
                            <span className="text-7xl">🌱</span>
                            <p className="mt-7 max-w-md text-2xl font-bold leading-relaxed">
                                Understanding yourself is a meaningful place to begin.
                            </p>
                        </div>
                    </div>

                    <div>
                        <SectionHeading
                            center={false}
                            eyebrow="Why therapy?"
                            title="Still wondering why therapy?"
                        />

                        <p className="text-lg leading-8 text-gray-700">
                            Seeking support does not mean that you are weak or that
                            something is wrong with you. Sometimes, it simply means you
                            want to understand what you are going through.
                        </p>

                        <p className="mt-5 leading-8 text-gray-600">
                            Therapy gives you an opportunity to explore your thoughts,
                            emotions, relationships, and experiences with a trained
                            professional. You can talk, reflect, ask questions, and work
                            towards changes that matter to you.
                        </p>

                        <Link
                            to="/our-story"
                            onClick={goToTop}
                            className="btn btn-outline mt-8"
                        >
                            Learn More <span aria-hidden="true">→</span>
                        </Link>
                    </div>
                </div>
            </section>

            {/* Founder story */}
            <section className="page-section">
                <div className="page-container">
                    <div className="overflow-hidden rounded-[30px] bg-unfazed-peach">
                        <div className="grid items-center lg:grid-cols-5">
                            <div className="flex min-h-[330px] items-center justify-center bg-unfazed-orange/10 p-10 lg:col-span-2">
                                <div className="animate-float flex h-48 w-48 items-center justify-center rounded-full bg-white text-8xl shadow-lg">
                                    👤
                                </div>
                            </div>

                            <div className="p-8 sm:p-12 lg:col-span-3">
                                <p className="text-sm font-bold uppercase tracking-widest text-unfazed-orange">
                                    A note from our founder
                                </p>

                                <blockquote className="mt-5 text-2xl font-semibold leading-relaxed sm:text-3xl">
                                    "UNFAZED was built because I watched people I loved fall
                                    apart, not from weakness, but from silence. Pain that
                                    had no name. Help that never came."
                                </blockquote>

                                <p className="mt-7 font-bold">Aman Agarwal</p>
                                <p className="text-sm text-gray-600">Founder & CEO</p>

                                <Link
                                    to="/our-story"
                                    onClick={goToTop}
                                    className="btn btn-primary mt-7"
                                >
                                    Get to Know UNFAZED
                                </Link>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* How it works */}
            <section className="page-section bg-[#111111]">
                <div className="page-container">
                    <SectionHeading
                        dark
                        eyebrow="Getting started"
                        title="Your journey starts with four simple steps"
                        description="You do not need to have all the answers. Start where you are."
                    />

                    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                        {[
                            {
                                number: "01",
                                title: "Name what's happening",
                                description:
                                    "Start by sharing what has been on your mind. Take your time and answer at your own pace.",
                            },
                            {
                                number: "02",
                                title: "Explore your options",
                                description:
                                    "Explore therapist profiles and find someone whose experience aligns with your needs.",
                            },
                            {
                                number: "03",
                                title: "Book your session",
                                description:
                                    "Choose an available session time that works with your schedule.",
                            },
                            {
                                number: "04",
                                title: "Begin your journey",
                                description:
                                    "Meet your therapist and start exploring what meaningful progress could look like.",
                            },
                        ].map((step) => (
                            <div
                                key={step.number}
                                className="hover-lift rounded-2xl border border-white/10 bg-[#1D1D1D] p-7 hover:border-unfazed-orange/60"
                            >
                                <span className="text-4xl font-extrabold text-unfazed-orange">
                                    {step.number}
                                </span>

                                <h3 className="mt-5 text-xl font-bold text-white">
                                    {step.title}
                                </h3>

                                <p className="mt-3 leading-7 text-gray-300">
                                    {step.description}
                                </p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Services */}
            <section className="page-section">
                <div className="page-container">
                    <SectionHeading
                        eyebrow="Our services"
                        title="Support for different stages of life"
                        description="Explore the kind of support that may be right for your situation."
                    />

                    <div className="grid gap-6 md:grid-cols-3">
                        {services.map((service) => (
                            <div key={service.title} className="global-card hover-lift">
                                <span className="text-5xl">{service.icon}</span>

                                <h3 className="mt-6 text-2xl font-bold">
                                    {service.title}
                                </h3>

                                <p className="mt-4 min-h-24 leading-7 text-gray-600">
                                    {service.description}
                                </p>

                                <Link
                                    to={therapistPath}
                                    onClick={goToTop}
                                    className="mt-6 inline-flex font-bold text-unfazed-orange hover:underline"
                                >
                                    Explore therapists →
                                </Link>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Specialties */}
            <section
                id="specialties"
                className="page-section scroll-mt-24 bg-unfazed-peach"
            >
                <div className="page-container">
                    <SectionHeading
                        eyebrow="Areas of support"
                        title="What would you like support with?"
                        description="You can explore different areas of mental health and find a professional whose experience is relevant to your needs."
                    />

                    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                        {specialties.map((specialty) => (
                            <div
                                key={specialty.title}
                                className="hover-lift rounded-2xl border border-orange-100 bg-white p-7"
                            >
                                <span className="text-4xl">{specialty.icon}</span>

                                <h3 className="mt-5 text-xl font-bold">
                                    {specialty.title}
                                </h3>

                                <p className="mt-3 leading-7 text-gray-600">
                                    {specialty.description}
                                </p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Our Therapists */}
            <section
                id="therapists"
                className="page-section scroll-mt-24 bg-[#111111]"
            >
                <div className="page-container">
                    <SectionHeading
                        dark
                        eyebrow="Meet the professionals"
                        title="Our Therapists"
                        description="Meet our therapists, explore their areas of practice, and find someone you feel comfortable talking to."
                    />

                    {therapistsLoading ? (
                        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                            {[1, 2, 3, 4].map((item) => (
                                <div
                                    key={item}
                                    className="animate-pulse rounded-2xl border border-white/10 bg-[#1D1D1D] p-6"
                                >
                                    <div className="mx-auto h-24 w-24 rounded-full bg-white/10" />
                                    <div className="mx-auto mt-5 h-5 w-32 rounded bg-white/10" />
                                    <div className="mx-auto mt-4 h-4 w-24 rounded bg-white/10" />
                                    <div className="mx-auto mt-3 h-4 w-36 rounded bg-white/10" />
                                    <div className="mt-7 h-11 rounded-lg bg-white/10" />
                                </div>
                            ))}
                        </div>
                    ) : therapistsError ? (
                        <div className="mx-auto max-w-xl rounded-2xl border border-red-400/30 bg-red-500/10 p-8 text-center">
                            <p className="font-semibold text-white">
                                {therapistsError}
                            </p>

                            <button
                                type="button"
                                onClick={() => window.location.reload()}
                                className="mt-5 rounded-lg bg-unfazed-orange px-6 py-3 font-bold text-white transition hover:bg-orange-600"
                            >
                                Refresh Page
                            </button>
                        </div>
                    ) : therapists.length === 0 ? (
                        <div className="rounded-2xl border border-white/10 bg-[#1D1D1D] px-6 py-12 text-center">
                            <p className="text-4xl">🌿</p>

                            <h3 className="mt-5 text-xl font-bold text-white">
                                Therapist profiles are coming soon
                            </h3>

                            <p className="mt-3 text-gray-400">
                                We are working on making therapist profiles available.
                                Please check back soon.
                            </p>
                        </div>
                    ) : (
                        <>
                            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                                {therapists.slice(0, 4).map((therapist) => (
                                    <div
                                        key={therapist._id || therapist.slug}
                                        className="hover-lift flex flex-col rounded-2xl border border-white/10 bg-[#1D1D1D] p-6 text-center hover:border-unfazed-orange/60"
                                    >
                                        <TherapistInitials name={therapist.name} />

                                        <h3 className="mt-5 text-xl font-bold text-white">
                                            {therapist.name}
                                        </h3>

                                        {therapist.gender && (
                                            <p className="mt-2 text-sm capitalize text-gray-400">
                                                {therapist.gender}
                                            </p>
                                        )}

                                        <div className="mt-5 flex flex-1 flex-col gap-4">
                                            <div>
                                                <p className="text-xs font-bold uppercase tracking-wider text-unfazed-orange">
                                                    Specializations
                                                </p>

                                                <div className="mt-2 flex flex-wrap justify-center gap-2">
                                                    {Array.isArray(therapist.specializations) &&
                                                    therapist.specializations.length > 0 ? (
                                                        therapist.specializations
                                                            .slice(0, 3)
                                                            .map((specialization, index) => (
                                                                <span
                                                                    key={`${specialization}-${index}`}
                                                                    className="rounded-full bg-white/10 px-3 py-1 text-xs text-gray-200"
                                                                >
                                                                    {specialization}
                                                                </span>
                                                            ))
                                                    ) : (
                                                        <span className="text-sm text-gray-400">
                                                            View profile for details
                                                        </span>
                                                    )}
                                                </div>
                                            </div>

                                            <div>
                                                <p className="text-xs font-bold uppercase tracking-wider text-unfazed-orange">
                                                    Languages
                                                </p>

                                                <p className="mt-2 text-sm text-gray-300">
                                                    {Array.isArray(therapist.languages)
                                                        ? therapist.languages.join(", ") || "Not specified"
                                                        : therapist.languages || "Not specified"}
                                                </p>
                                            </div>
                                        </div>

                                        {therapist.slug ? (
                                            <Link
                                                to={`/book/${therapist.slug}`}
                                                onClick={goToTop}
                                                className="btn btn-primary mt-7 w-full"
                                            >
                                                View Profile & Book
                                            </Link>
                                        ) : (
                                            <button
                                                type="button"
                                                disabled
                                                className="mt-7 w-full cursor-not-allowed rounded-lg bg-gray-600 px-4 py-3 font-bold text-gray-300"
                                            >
                                                Profile Unavailable
                                            </button>
                                        )}
                                    </div>
                                ))}
                            </div>

                            <div className="mt-10 text-center">
                                <Link
                                    to={therapistPath}
                                    onClick={goToTop}
                                    className="btn btn-secondary"
                                >
                                    View All Therapists →
                                </Link>
                            </div>
                        </>
                    )}
                </div>
            </section>

            {/* Discovery call and pricing */}
            <section className="page-section bg-[#FFFAF6]">
                <div className="page-container">
                    <SectionHeading
                        eyebrow="Session options"
                        title="Start with a conversation"
                        description="Explore the available session options and choose a starting point that feels right for you."
                    />

                    <div className="mx-auto grid max-w-4xl gap-7 md:grid-cols-2">
                        <div className="global-card flex flex-col">
                            <span className="badge-orange w-fit">
                                First-time clients
                            </span>

                            <h3 className="mt-5 text-2xl font-bold">
                                Discovery Call
                            </h3>

                            <p className="mt-2 text-gray-600">
                                A short introductory conversation to discuss your needs
                                and explore whether the therapist may be a suitable fit.
                            </p>

                            <div className="mt-7">
                                <span className="text-4xl font-extrabold text-unfazed-orange">
                                    ₹299
                                </span>
                                <span className="ml-2 text-gray-500">
                                    / 20 minutes
                                </span>
                            </div>

                            <ul className="mt-7 space-y-3 text-gray-700">
                                <li>✓ Introductory conversation</li>
                                <li>✓ Discuss what brings you to therapy</li>
                                <li>✓ Understand the therapist's approach</li>
                                <li>✓ Explore possible next steps</li>
                            </ul>

                            <Link
                                to={therapistPath}
                                onClick={goToTop}
                                className="discovery-cta mt-8 w-full"
                            >
                                <span>Book a Discovery Call</span>
                                <span aria-hidden="true">→</span>
                            </Link>
                        </div>

                        <div className="global-card flex flex-col border-unfazed-orange/40">
                            <span className="badge-teal w-fit">
                                Ongoing support
                            </span>

                            <h3 className="mt-5 text-2xl font-bold">
                                Therapy Sessions
                            </h3>

                            <p className="mt-2 text-gray-600">
                                Explore individual sessions and packages for continued
                                conversations with your chosen therapist.
                            </p>

                            <div className="mt-7">
                                <span className="text-3xl font-extrabold">
                                    Flexible options
                                </span>

                                <p className="mt-2 text-sm text-gray-500">
                                    Rates depend on the therapist and service.
                                </p>
                            </div>

                            <ul className="mt-7 space-y-3 text-gray-700">
                                <li>✓ Explore available therapists</li>
                                <li>✓ Compare session options</li>
                                <li>✓ View available packages</li>
                                <li>✓ Choose a suitable session time</li>
                            </ul>

                            <Link
                                to={therapistPath}
                                onClick={goToTop}
                                className="btn btn-secondary mt-8 w-full"
                            >
                                Explore Session Options
                            </Link>
                        </div>
                    </div>

                    <p className="mt-7 text-center text-sm text-gray-500">
                        Prices and availability are subject to the options displayed during booking.
                    </p>
                </div>
            </section>

            {/* Testimonials */}
            <section className="page-section">
                <div className="page-container">
                    <SectionHeading
                        eyebrow="Experiences"
                        title="A space to feel heard"
                        description="Everyone's experience is different. Here are some reflections shared by people who have explored support."
                    />

                    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                        {testimonials.map((testimonial) => (
                            <div
                                key={testimonial.name}
                                className="global-card hover-lift"
                            >
                                <div className="text-xl tracking-widest text-unfazed-golden">
                                    ★★★★★
                                </div>

                                <p className="mt-5 leading-7 text-gray-600">
                                    "{testimonial.text}"
                                </p>

                                <p className="mt-6 font-bold">
                                    {testimonial.name}
                                </p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Blog */}
            <section className="page-section bg-unfazed-peach">
                <div className="page-container">
                    <SectionHeading
                        eyebrow="The UNFAZED journal"
                        title="Read, reflect, and understand"
                        description="Explore articles about emotional wellbeing, relationships, stress, and everyday experiences."
                    />

                    <div className="grid items-start gap-6 sm:grid-cols-2 lg:grid-cols-3">
                        {blogs.map((blog) => {
                            const isExpanded = expandedBlog === blog.title;

                            return (
                                <article
                                    key={blog.title}
                                    className="global-card hover-lift flex h-full flex-col"
                                >
                                    <span className="badge-orange w-fit">
                                        {blog.category}
                                    </span>

                                    <h3 className="mt-5 text-xl font-bold leading-snug">
                                        {blog.title}
                                    </h3>

                                    <p className="mt-3 leading-7 text-gray-600">
                                        {blog.description}
                                    </p>

                                    {isExpanded && (
                                        <div className="mt-5 space-y-4 border-t border-orange-100 pt-5">
                                            {blog.content.map((paragraph, index) => (
                                                <p
                                                    key={index}
                                                    className="text-sm leading-7 text-gray-700"
                                                >
                                                    {paragraph}
                                                </p>
                                            ))}
                                        </div>
                                    )}

                                    <button
                                        type="button"
                                        onClick={() => toggleBlog(blog.title)}
                                        aria-expanded={isExpanded}
                                        className="mt-6 inline-flex w-fit items-center gap-2 font-bold text-unfazed-orange hover:underline"
                                    >
                                        {isExpanded ? "Read Less ↑" : "Read More →"}
                                    </button>
                                </article>
                            );
                        })}
                    </div>
                </div>
            </section>

            {/* FAQ */}
            <section id="faq" className="page-section scroll-mt-24">
                <div className="page-container">
                    <SectionHeading
                        eyebrow="Frequently asked questions"
                        title="Questions you might have"
                        description="A few things you may want to know before getting started."
                    />

                    <div className="mx-auto max-w-3xl space-y-4">
                        {faqs.map((faq) => (
                            <details
                                key={faq.question}
                                className="group rounded-2xl border border-orange-100 bg-white p-6 open:bg-[#FFFAF6]"
                            >
                                <summary className="flex cursor-pointer list-none items-center justify-between gap-5 text-lg font-bold">
                                    {faq.question}
                                    <span className="text-2xl text-unfazed-orange transition group-open:rotate-45">
                                        +
                                    </span>
                                </summary>

                                <p className="mt-5 leading-8 text-gray-600">
                                    {faq.answer}
                                </p>
                            </details>
                        ))}
                    </div>

                    <p className="mt-9 text-center text-gray-600">
                        Still have questions?{" "}
                        <a
                            href="mailto:contact@unfazed.in"
                            className="font-bold text-unfazed-orange hover:underline"
                        >
                            Contact our team
                        </a>
                    </p>
                </div>
            </section>

            {/* Final CTA */}
            <section className="bg-unfazed-orange py-20 text-white">
                <div className="page-container text-center">
                    <p className="text-sm font-bold uppercase tracking-widest text-white/80">
                        Your next step starts here
                    </p>

                    <h2 className="mx-auto mt-5 max-w-4xl text-3xl font-extrabold leading-tight sm:text-5xl">
                        Your pain has a pattern. You can start working towards changing it.
                    </h2>

                    <p className="mx-auto mt-6 max-w-2xl text-lg leading-8 text-white/90">
                        Start with a ₹299 Discovery Call. No pressure to have everything
                        figured out. Just a first conversation.
                    </p>

                    <Link
                        to={therapistPath}
                        onClick={goToTop}
                       className="mt-9 inline-flex items-center justify-center gap-3 rounded-xl border-2 border-[#111111] bg-[#111111] px-8 py-4 font-bold !text-white shadow-lg transition-all duration-300 hover:-translate-y-1 hover:border-white hover:bg-white hover:!text-[#111111]">
                        Book a Discovery Call <span aria-hidden="true">→</span>
                    </Link>
                </div>
            </section>
        </main>
    );
}

export default Home;