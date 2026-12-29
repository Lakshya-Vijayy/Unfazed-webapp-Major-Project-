import { Link } from "react-router-dom";

const findTherapistsPath = "/find-therapists";

const pillars = [
    {
        number: "01",
        icon: "🔁",
        title: "Your Pain Has a Pattern",
        description:
            "Many people find themselves repeating emotional and relationship patterns without understanding where they began. We aim to help people explore those patterns and work towards healthier ways of relating to themselves and others.",
    },
    {
        number: "02",
        icon: "🪞",
        title: "Relationships Are the Mirror",
        description:
            "Relationships can bring deeper feelings and unresolved experiences to the surface. We believe support should look beyond the immediate disagreement and make room for the person behind it.",
    },
    {
        number: "03",
        icon: "🎓",
        title: "Professional Support Matters",
        description:
            "Mental health support should be grounded in appropriate training, professional responsibility, and ethical practice. We believe people deserve more than unqualified advice or unrealistic promises.",
    },
    {
        number: "04",
        icon: "⚡",
        title: "Unfazed Is a State of Being",
        description:
            "Being unfazed does not mean being unaffected by life. It means developing the understanding and tools to respond to difficult experiences with greater clarity.",
    },
];

const vettingSteps = [
    {
        number: "01",
        title: "Credential Check",
        description:
            "Reviewing qualifications, relevant training, and professional credentials.",
    },
    {
        number: "02",
        title: "Professional Interview",
        description:
            "Discussing therapeutic approach, professional boundaries, and ethical responsibilities.",
    },
    {
        number: "03",
        title: "Sensitivity and Inclusion",
        description:
            "Considering cultural sensitivity, respectful practice, and an inclusive approach to clients.",
    },
    {
        number: "04",
        title: "Ongoing Review",
        description:
            "Using feedback and appropriate review processes to support service quality.",
    },
];

const services = [
    ["😊", "Anxiety support"],
    ["☀️", "Depression support"],
    ["💑", "Couples therapy"],
    ["🦋", "Trauma support"],
    ["🌿", "Burnout and stress"],
    ["🧠", "CBT-based support"],
    ["🎒", "Teen counselling"],
];

function StorySection({ number, eyebrow, title, children }) {
    return (
        <section className="py-16 sm:py-20">
            <div className="mx-auto max-w-7xl px-5 sm:px-8">
                <p className="mb-3 text-sm font-bold uppercase tracking-[0.18em] text-[#FF7F24]">
                    {number} / {eyebrow}
                </p>

                <h2 className="max-w-3xl text-3xl font-extrabold leading-tight text-[#111111] sm:text-4xl">
                    {title}
                </h2>

                <div className="mt-8">{children}</div>
            </div>
        </section>
    );
}

function OurStory() {
    const goToFindTherapists = () => {
        window.scrollTo({
            top: 0,
            left: 0,
            behavior: "instant",
        });
    };

    const goToRegister = () => {
        setTimeout(() => {
            window.scrollTo({
                top: 0,
                left: 0,
                behavior: "instant",
            });
        }, 0);
    };

    return (
        <main className="overflow-hidden bg-white text-[#111111]">
            {/* Hero */}
            <section className="relative bg-[#FEF2E8]">
                <div className="mx-auto grid min-h-[620px] max-w-7xl items-center gap-12 px-5 py-20 sm:px-8 lg:grid-cols-2">
                    <div>
                        <p className="mb-5 text-sm font-bold uppercase tracking-[0.2em] text-[#FF7F24]">
                            Our Story
                        </p>

                        <blockquote className="mb-8 max-w-xl text-xl font-semibold italic leading-relaxed text-[#555] sm:text-2xl">
                            "The pain you carry alone is the love you haven't learned to give yet."
                        </blockquote>

                        <h1 className="max-w-2xl text-4xl font-extrabold leading-[1.1] sm:text-5xl lg:text-6xl">
                            Online therapy in India, built from watching silence affect lives.
                        </h1>

                        <p className="mt-7 max-w-xl text-lg leading-8 text-gray-700">
                            UNFAZED didn't begin with a business plan. It began with
                            watching people we loved struggle and realising that the
                            right support, at the right time, can make a meaningful
                            difference.
                        </p>

                        <p className="mt-4 max-w-xl leading-8 text-gray-600">
                            We believe asking for help should feel accessible,
                            respectful, and free from judgement. Our goal is to connect
                            people with mental health professionals who can help them
                            understand their experiences and explore meaningful change.
                        </p>

                        <div className="mt-9 flex flex-col gap-4 sm:flex-row">
                            <Link
                                to={findTherapistsPath}
                                onClick={goToFindTherapists}
                                className="rounded-xl bg-[#FF7F24] px-7 py-4 text-center font-bold text-[#111111] shadow-lg transition hover:-translate-y-1 hover:bg-[#e96912]"
                            >
                                Explore a Discovery Call →
                            </Link>

                            <Link
                                to={findTherapistsPath}
                                onClick={goToFindTherapists}
                                className="rounded-xl border-2 border-[#111111] px-7 py-4 text-center font-bold transition hover:bg-white"
                            >
                                Meet Our Therapists
                            </Link>
                        </div>

                        <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-sm font-semibold text-gray-600">
                            <span>✓ Privacy-conscious support</span>
                            <span>✓ Professional therapists</span>
                            <span>✓ Hindi and English options</span>
                        </div>
                    </div>

                    <div className="relative">
                        <div className="absolute -inset-5 rounded-full bg-[#FAA21E]/20 blur-3xl" />

                        <div className="relative rounded-[32px] bg-white p-5 shadow-xl">
                            <div className="flex min-h-[400px] flex-col items-center justify-center rounded-[24px] bg-gradient-to-br from-[#BCE2EA] to-[#FEF2E8] p-8 text-center">
                                <span className="text-8xl">🌱</span>

                                <p className="mt-8 text-3xl font-extrabold leading-tight">
                                    Your story matters.
                                </p>

                                <p className="mt-4 max-w-sm leading-7 text-gray-600">
                                    You do not need to have everything figured out before
                                    asking for support.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Trust indicators */}
            <section className="border-b border-orange-100 bg-white py-10">
                <div className="mx-auto grid max-w-7xl grid-cols-2 gap-8 px-5 text-center sm:px-8 lg:grid-cols-4">
                    {[
                        ["60%", "Clients staying beyond 6 months"],
                        ["8,000+", "People helped so far"],
                        ["4.9★", "Average therapist rating"],
                        ["100%", "Therapists certified"],
                    ].map(([value, label]) => (
                        <div key={label}>
                            <p className="text-3xl font-extrabold text-[#FF7F24] sm:text-4xl">
                                {value}
                            </p>
                            <p className="mt-2 text-sm leading-6 text-gray-600">
                                {label}
                            </p>
                        </div>
                    ))}
                </div>
            </section>

            {/* Founding story */}
            <StorySection
                number="01"
                eyebrow="The Founding Story"
                title="Four people. Four kinds of pain. The same root."
            >
                <div className="grid gap-8 lg:grid-cols-2">
                    <div className="space-y-5 text-gray-600">
                        <p className="text-lg font-semibold leading-8 text-[#111111]">
                            "The people around me weren't broken. They were struggling,
                            often without the support they needed."
                        </p>

                        <p className="leading-8">
                            A close friend grew up without a healthy example of what
                            relationships could look like. As she grew older, she found
                            herself repeating familiar patterns without understanding
                            why.
                        </p>

                        <p className="leading-8">
                            A family member went through an extremely difficult period
                            after the end of a long relationship. Rebuilding a sense of
                            identity and direction became an important part of moving
                            forward.
                        </p>

                        <p className="leading-8">
                            Another family member experienced significant mental health
                            difficulties that affected everyday life and family
                            connections. It showed how important timely professional
                            support can be.
                        </p>

                        <p className="leading-8">
                            And then there was the founder's own experience: bullying
                            that contributed to insecurity, people-pleasing, and
                            gradually losing sight of personal needs while trying to
                            keep everyone else comfortable.
                        </p>

                        <p className="font-semibold leading-8 text-[#111111]">
                            Different people. Different experiences. One shared
                            realisation: unresolved emotional experiences can affect
                            how we see ourselves and relate to the people around us.
                            That realisation became UNFAZED.
                        </p>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        {[
                            [
                                "💔",
                                "The friend",
                                "Learning to recognise repeated relationship patterns.",
                            ],
                            [
                                "🧠",
                                "The family member",
                                "Finding a sense of self after a difficult relationship transition.",
                            ],
                            [
                                "🌱",
                                "The loved one",
                                "Understanding the importance of timely mental health support.",
                            ],
                            [
                                "🛡️",
                                "The founder",
                                "Learning to recognise people-pleasing and the importance of self-understanding.",
                            ],
                        ].map(([icon, title, description]) => (
                            <div key={title} className="rounded-2xl bg-[#FEF2E8] p-6">
                                <span className="text-4xl">{icon}</span>

                                <h3 className="mt-4 text-lg font-bold">{title}</h3>

                                <p className="mt-2 text-sm leading-7 text-gray-600">
                                    {description}
                                </p>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="mt-10 rounded-2xl bg-[#111111] p-8 text-white sm:p-10">
                    <p className="text-xl font-semibold leading-relaxed sm:text-2xl">
                        You do not have to understand every part of your experience
                        before reaching out for support.
                    </p>

                    <Link
                        to={findTherapistsPath}
                        onClick={goToFindTherapists}
                        className="mt-6 inline-flex rounded-xl bg-[#FF7F24] px-6 py-4 font-bold text-[#111111] transition hover:bg-[#e96912]"
                    >
                        Explore a First Session →
                    </Link>
                </div>
            </StorySection>

            {/* Positioning */}
            <section className="bg-[#111111] py-20 text-center text-white">
                <div className="mx-auto max-w-4xl px-5 sm:px-8">
                    <p className="text-sm font-bold uppercase tracking-[0.2em] text-[#FF7F24]">
                        02 / Our Positioning
                    </p>

                    <p className="mt-8 text-3xl font-extrabold leading-tight sm:text-5xl">
                        "UNFAZED is where people come when their pain starts affecting
                        the people and relationships they care about."
                    </p>

                    <p className="mt-6 text-sm font-semibold text-gray-400">
                        — The UNFAZED Positioning Statement
                    </p>

                    <div className="mt-9 flex flex-col justify-center gap-4 sm:flex-row">
                        <Link
                            to="/register"
                            onClick={goToRegister}
                            className="rounded-xl bg-[#FF7F24] px-7 py-4 font-bold text-[#111111] transition hover:bg-[#e96912]"
                        >
                            Start Here →
                        </Link>

                        <Link
                            to={findTherapistsPath}
                            onClick={goToFindTherapists}
                            className="rounded-xl border border-white/40 px-7 py-4 font-bold text-white transition hover:bg-white/10"
                        >
                            Explore Therapists
                        </Link>
                    </div>
                </div>
            </section>

            {/* Name */}
            <StorySection
                number="03"
                eyebrow="The Name"
                title={'Why "Unfazed"? It comes from the battlefield of Kurukshetra.'}
            >
                <div className="grid items-center gap-10 lg:grid-cols-2">
                    <div className="rounded-[28px] bg-[#FEF2E8] p-8 sm:p-12">
                        <p className="text-sm font-bold uppercase tracking-widest text-[#FF7F24]">
                            Bhagavad Gita · Kurukshetra
                        </p>

                        <p className="mt-6 text-3xl font-extrabold leading-tight">
                            Stand in the storm without losing your sense of self.
                        </p>

                        <p className="mt-5 leading-8 text-gray-600">
                            The name draws inspiration from the philosophical
                            conversation between Lord Krishna and Arjuna in the
                            Bhagavad Gita.
                        </p>
                    </div>

                    <div className="space-y-5 leading-8 text-gray-600">
                        <p>
                            The name isn't just marketing. It reflects a philosophy:
                            clarity does not come from avoiding every difficult
                            experience. It can come from learning how to respond to
                            life's challenges with awareness and purpose.
                        </p>

                        <p>
                            Being unfazed does not mean being numb, ignoring emotions,
                            or pretending that nothing hurts. It means developing a
                            steadier understanding of yourself so that difficult
                            moments do not have to define every decision you make.
                        </p>

                        <p>
                            That is what we hope to support: not an escape from
                            difficult experiences, but the opportunity to work through
                            them with appropriate professional guidance.
                        </p>

                        <p className="rounded-xl border-l-4 border-[#FF7F24] bg-[#FFFAF6] p-5 font-semibold text-[#111111]">
                            You cannot change everything that has happened. You can
                            explore how you respond, what you need, and what you want
                            to work towards next.
                        </p>
                    </div>
                </div>
            </StorySection>

            {/* Pillars */}
            <section className="bg-[#FEF2E8] py-16 sm:py-20">
                <div className="mx-auto max-w-7xl px-5 sm:px-8">
                    <p className="text-sm font-bold uppercase tracking-[0.18em] text-[#FF7F24]">
                        04 / What We Stand For
                    </p>

                    <h2 className="mt-3 text-3xl font-extrabold sm:text-4xl">
                        Four pillars. One philosophy.
                    </h2>

                    <p className="mt-4 max-w-2xl leading-8 text-gray-600">
                        These ideas shape the kind of support we want people to find
                        through UNFAZED.
                    </p>

                    <div className="mt-10 grid gap-6 md:grid-cols-2">
                        {pillars.map((pillar) => (
                            <article
                                key={pillar.number}
                                className="rounded-2xl bg-white p-8 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
                            >
                                <div className="flex items-center justify-between">
                                    <span className="text-4xl">{pillar.icon}</span>

                                    <span className="text-2xl font-extrabold text-[#FF7F24]">
                                        {pillar.number}
                                    </span>
                                </div>

                                <h3 className="mt-6 text-2xl font-bold">
                                    {pillar.title}
                                </h3>

                                <p className="mt-4 leading-8 text-gray-600">
                                    {pillar.description}
                                </p>
                            </article>
                        ))}
                    </div>
                </div>
            </section>

            {/* Tagline */}
            <section className="bg-white py-20 text-center">
                <div className="mx-auto max-w-4xl px-5 sm:px-8">
                    <p className="text-sm font-bold uppercase tracking-[0.2em] text-[#FF7F24]">
                        05 / Our Tagline
                    </p>

                    <h2 className="mt-7 text-5xl font-extrabold leading-tight sm:text-7xl">
                        Don't just heal.
                        <span className="block text-[#FF7F24]">Break the cycle.</span>
                    </h2>

                    <p className="mx-auto mt-7 max-w-2xl text-lg leading-8 text-gray-600">
                        It speaks to understanding patterns, building awareness, and
                        taking meaningful steps forward.
                    </p>

                    <div className="mt-10 space-y-4 text-lg font-semibold text-gray-700">
                        <p>"Your pain has a pattern. We help you understand it."</p>
                        <p>"The love you want starts with understanding yourself."</p>
                        <p>"Stop surviving your relationships. Start understanding them."</p>
                        <p>"Grounded in wisdom. Built for the challenges you face at home."</p>
                    </div>

                    <Link
                        to={findTherapistsPath}
                        onClick={goToFindTherapists}
                        className="mt-10 inline-flex rounded-xl bg-[#FF7F24] px-7 py-4 font-bold text-[#111111] transition hover:bg-[#e96912]"
                    >
                        Explore a Session →
                    </Link>
                </div>
            </section>

            {/* Numbers */}
            <section className="bg-[#FEF2E8] py-16 sm:py-20">
                <div className="mx-auto max-w-7xl px-5 sm:px-8">
                    <p className="text-sm font-bold uppercase tracking-[0.18em] text-[#FF7F24]">
                        06 / The Numbers
                    </p>

                    <h2 className="mt-3 max-w-3xl text-3xl font-extrabold sm:text-4xl">
                        Trust is earned one honest conversation at a time.
                    </h2>

                    <div className="mt-10 grid grid-cols-2 gap-5 lg:grid-cols-4">
                        {[
                            ["60%", "Client retention beyond 6 months"],
                            ["8,000+", "People helped so far"],
                            ["4.9★", "Average therapist rating"],
                            ["100%", "Therapists certified"],
                        ].map(([value, label]) => (
                            <div
                                key={label}
                                className="rounded-2xl bg-white p-6 text-center"
                            >
                                <p className="text-4xl font-extrabold text-[#FF7F24]">
                                    {value}
                                </p>

                                <p className="mt-3 text-sm leading-6 text-gray-600">
                                    {label}
                                </p>
                            </div>
                        ))}
                    </div>

                    <div className="mt-8 rounded-2xl bg-white p-8">
                        <h3 className="text-xl font-bold">
                            Why therapist workload matters
                        </h3>

                        <p className="mt-4 leading-8 text-gray-600">
                            Quality support requires time, attention, and professional
                            capacity. We believe therapist wellbeing and reasonable
                            workloads are important parts of building a responsible
                            service. A therapist should have the capacity to give each
                            session appropriate attention.
                        </p>
                    </div>
                </div>
            </section>

            {/* What we stand against */}
            <StorySection
                number="07"
                eyebrow="What We Stand Against"
                title="Professional support should never rely on empty promises."
            >
                <p className="max-w-3xl leading-8 text-gray-600">
                    People seeking mental health support deserve honesty, appropriate
                    qualifications, clear boundaries, and realistic expectations.
                    We believe the difference between professional therapy and
                    unqualified advice matters.
                </p>

                <div className="mt-8 grid gap-6 md:grid-cols-2">
                    <div className="rounded-2xl border border-red-100 bg-red-50 p-8">
                        <h3 className="text-2xl font-bold text-[#9B3434]">
                            Unqualified advice
                        </h3>

                        <ul className="mt-6 space-y-4 text-gray-700">
                            {[
                                "No relevant formal training or qualifications",
                                "Promises of instant or guaranteed transformation",
                                "Unclear professional boundaries",
                                "No meaningful accountability",
                                "Advice presented as a substitute for therapy",
                            ].map((item) => (
                                <li key={item} className="flex gap-3">
                                    <span className="font-bold text-red-600">✕</span>
                                    <span>{item}</span>
                                </li>
                            ))}
                        </ul>
                    </div>

                    <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-8">
                        <h3 className="text-2xl font-bold text-emerald-900">
                            Professional therapy
                        </h3>

                        <ul className="mt-6 space-y-4 text-gray-700">
                            {[
                                "Relevant qualifications and credentials",
                                "Honest expectations about the therapeutic process",
                                "Professional and ethical responsibilities",
                                "Respect for privacy and boundaries",
                                "Approaches suited to the client's needs",
                            ].map((item) => (
                                <li key={item} className="flex gap-3">
                                    <span className="font-bold text-emerald-700">✓</span>
                                    <span>{item}</span>
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>
            </StorySection>

            {/* Vetting */}
            <section className="bg-[#111111] py-16 text-white sm:py-20">
                <div className="mx-auto max-w-7xl px-5 sm:px-8">
                    <p className="text-sm font-bold uppercase tracking-[0.18em] text-[#FF7F24]">
                        08 / How We Vet Therapists
                    </p>

                    <h2 className="mt-3 max-w-3xl text-3xl font-extrabold sm:text-4xl">
                        Professional trust starts with careful selection.
                    </h2>

                    <p className="mt-5 max-w-2xl leading-8 text-gray-300">
                        People share personal experiences when they seek support.
                        We believe that the professionals they meet should be
                        appropriately qualified and held to clear standards.
                    </p>

                    <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                        {vettingSteps.map((step) => (
                            <div
                                key={step.number}
                                className="rounded-2xl border border-white/10 bg-white/5 p-7"
                            >
                                <span className="text-4xl font-extrabold text-[#FF7F24]">
                                    {step.number}
                                </span>

                                <h3 className="mt-5 text-xl font-bold">
                                    {step.title}
                                </h3>

                                <p className="mt-3 leading-7 text-gray-300">
                                    {step.description}
                                </p>
                            </div>
                        ))}
                    </div>

                    <Link
                        to={findTherapistsPath}
                        onClick={goToFindTherapists}
                        className="mt-10 inline-flex rounded-xl bg-[#FF7F24] px-7 py-4 font-bold text-[#111111] transition hover:bg-[#e96912]"
                    >
                        Browse Therapists →
                    </Link>
                </div>
            </section>

            {/* Services */}
            <StorySection
                number="09"
                eyebrow="Explore Our Therapy Services"
                title="Different people need different kinds of support."
            >
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {services.map(([icon, title]) => (
                        <Link
                            key={title}
                            to={findTherapistsPath}
                            onClick={goToFindTherapists}
                            className="flex items-center gap-4 rounded-2xl border border-orange-100 bg-[#FFFAF6] p-6 transition hover:-translate-y-1 hover:border-[#FF7F24] hover:shadow-md"
                        >
                            <span className="text-3xl">{icon}</span>
                            <span className="font-bold">{title}</span>
                            <span className="ml-auto text-[#FF7F24]">→</span>
                        </Link>
                    ))}
                </div>

                <Link
                    to={findTherapistsPath}
                    onClick={goToFindTherapists}
                    className="mt-8 inline-flex font-bold text-[#FF7F24] hover:underline"
                >
                    Explore all therapists →
                </Link>
            </StorySection>

            {/* Mission */}
            <section className="bg-[#FEF2E8] py-16 sm:py-20">
                <div className="mx-auto max-w-7xl px-5 sm:px-8">
                    <p className="text-sm font-bold uppercase tracking-[0.18em] text-[#FF7F24]">
                        10 / Our Mission
                    </p>

                    <h2 className="mt-3 max-w-4xl text-3xl font-extrabold leading-tight sm:text-4xl">
                        To make it easier for people in India to understand their
                        patterns and build healthier relationships.
                    </h2>

                    <p className="mt-6 max-w-3xl text-lg leading-8 text-gray-600">
                        Not with quick fixes or unrealistic promises, but by connecting
                        people with mental health professionals who have the relevant
                        training, ethics, and experience to support them.
                    </p>

                    <div className="mt-10 grid gap-5 md:grid-cols-3">
                        {[
                            [
                                "🔬",
                                "Evidence Over Hype",
                                "We value approaches informed by research and appropriate professional practice.",
                            ],
                            [
                                "🛡️",
                                "Safety Above Revenue",
                                "We believe privacy, ethical practice, and therapist wellbeing must matter.",
                            ],
                            [
                                "🌱",
                                "Depth Over Surface",
                                "We want people to have space to understand their experiences, not just seek quick answers.",
                            ],
                        ].map(([icon, title, description]) => (
                            <div key={title} className="rounded-2xl bg-white p-7">
                                <span className="text-4xl">{icon}</span>

                                <h3 className="mt-5 text-xl font-bold">{title}</h3>

                                <p className="mt-3 leading-7 text-gray-600">
                                    {description}
                                </p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Final CTA */}
            <section className="bg-[#FF7F24] py-20 text-center text-[#111111]">
                <div className="mx-auto max-w-4xl px-5 sm:px-8">
                    <p className="text-sm font-bold uppercase tracking-[0.2em] text-[#111111]/70">
                        11 / Ready to Begin?
                    </p>

                    <h2 className="mt-5 text-4xl font-extrabold leading-tight sm:text-6xl">
                        Ready to understand your patterns?
                    </h2>

                    <p className="mx-auto mt-6 max-w-2xl text-lg leading-8 text-[#111111]/80">
                        Explore professional support and find a therapist whose
                        experience may be relevant to what you are going through.
                    </p>

                    <div className="mt-9 flex flex-col justify-center gap-4 sm:flex-row">
                        <Link
                            to={findTherapistsPath}
                            onClick={goToFindTherapists}
                            className="rounded-xl border-2 border-[#111111] bg-[#111111] px-8 py-4 font-bold !text-white shadow-lg transition-all duration-300 hover:-translate-y-1 hover:border-white hover:bg-white hover:!text-[#111111]"
                        >
                        Explore a Discovery Call →
                        </Link>

                        <Link
                            to={findTherapistsPath}
                            onClick={goToFindTherapists}
                            className="rounded-xl border-2 border-[#111111] px-8 py-4 font-bold text-[#111111] transition hover:bg-white"
                        >
                            Browse Therapists
                        </Link>
                    </div>

                    <div className="mt-8 flex flex-wrap justify-center gap-x-6 gap-y-3 text-sm font-semibold">
                        <span>✓ Privacy-conscious support</span>
                        <span>✓ Professional therapists</span>
                        <span>✓ Online sessions</span>
                    </div>
                </div>
            </section>
        </main>
    );
}

export default OurStory;