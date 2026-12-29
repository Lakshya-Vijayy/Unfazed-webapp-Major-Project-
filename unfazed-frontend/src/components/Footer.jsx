import { Link } from "react-router-dom";

const therapistPath = "/find-therapists";

const goToTop = () => {
    window.scrollTo({
        top: 0,
        left: 0,
        behavior: "instant",
    });
};

function Footer() {
    return (
        <footer className="bg-[#111111] text-white">
            <div className="page-container py-16">
                <div className="grid gap-12 sm:grid-cols-2 lg:grid-cols-4">
                    <div>
                        <Link
                            to="/"
                            onClick={goToTop}
                            className="text-3xl font-extrabold tracking-tight text-unfazed-orange"
                        >
                            UNFAZED
                        </Link>

                        <p className="mt-5 max-w-xs leading-7 text-gray-400">
                            Built for people who want to understand themselves and
                            build healthier relationships. Real conversations.
                            Professional support.
                        </p>

                        <div className="mt-6 flex gap-4">
                            <a
                                href="https://www.instagram.com/unfazedtherapist/"
                                target="_blank"
                                rel="noreferrer"
                                aria-label="UNFAZED on Instagram"
                                className="social-link"
                            >
                                IG
                            </a>

                            <a
                                href="https://www.youtube.com/@unfazedtherapy"
                                target="_blank"
                                rel="noreferrer"
                                aria-label="UNFAZED on YouTube"
                                className="social-link"
                            >
                                YT
                            </a>

                            <a
                                href="https://www.linkedin.com/company/unfazedtherapy"
                                target="_blank"
                                rel="noreferrer"
                                aria-label="UNFAZED on LinkedIn"
                                className="social-link"
                            >
                                in
                            </a>
                        </div>
                    </div>

                    <div>
                        <h3 className="text-lg font-bold">Services</h3>

                        <ul className="mt-5 space-y-3 text-gray-400">
                            <li>
                                <Link to={therapistPath} onClick={goToTop} className="footer-link">
                                    Individual Therapy
                                </Link>
                            </li>
                            <li>
                                <Link to={therapistPath} onClick={goToTop} className="footer-link">
                                    Teen Therapy
                                </Link>
                            </li>
                            <li>
                                <Link to={therapistPath} onClick={goToTop} className="footer-link">
                                    Couple Therapy
                                </Link>
                            </li>
                            <li>
                                <Link to={therapistPath} onClick={goToTop} className="footer-link">
                                    Explore Therapists
                                </Link>
                            </li>
                        </ul>
                    </div>

                    <div>
                        <h3 className="text-lg font-bold">Explore</h3>

                        <ul className="mt-5 space-y-3 text-gray-400">
                            <li>
                                <Link to="/our-story" onClick={goToTop} className="footer-link">
                                    About Us
                                </Link>
                            </li>
                            <li>
                                <a href="/#faq" className="footer-link">
                                    FAQs
                                </a>
                            </li>
                            <li>
                                <Link to="/therapist-login" onClick={goToTop} className="footer-link">
                                    For Therapists
                                </Link>
                            </li>
                            <li>
                                <Link to="/login" onClick={goToTop} className="footer-link">
                                    Client Sign In
                                </Link>
                            </li>
                        </ul>
                    </div>

                    <div>
                        <h3 className="text-lg font-bold">Contact Us</h3>

                        <ul className="mt-5 space-y-4 text-gray-400">
                            <li>
                                <a href="tel:+919194075097" className="footer-link">
                                    +91 91940 75097
                                </a>
                            </li>

                            <li>
                                <a href="mailto:contact@unfazed.in" className="footer-link">
                                    contact@unfazed.in
                                </a>
                            </li>

                            <li className="leading-7">
                                HQ: 206, Shiv Ratan Estate, Beside Rave 3,
                                Kanpur, Uttar Pradesh, India - 208002
                            </li>
                        </ul>
                    </div>
                </div>

                <div className="mt-14 border-t border-white/10 pt-7">
                    <div className="flex flex-col justify-between gap-4 text-sm text-gray-500 sm:flex-row">
                        <p>
                            © {new Date().getFullYear()} UNFAZED. All rights reserved.
                        </p>
                        <p>A space to understand yourself.</p>
                    </div>
                </div>
            </div>
        </footer>
    );
}

export default Footer;