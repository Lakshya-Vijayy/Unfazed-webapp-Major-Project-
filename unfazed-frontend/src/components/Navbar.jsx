
import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

function Navbar() {
    const [menuOpen, setMenuOpen] = useState(false);
    const location = useLocation();
    const navigate = useNavigate();

    const navLinks = [
        { name: "Therapists", path: "/find-therapists", number: "01" },
        { name: "Our Story", path: "/our-story", number: "02" },
    ];

    const getAuthenticatedRole = () => {
        const clientToken = localStorage.getItem("clientToken");
        const therapistToken = localStorage.getItem("token");

        const isTherapistRoute =
            location.pathname.startsWith("/therapist") ||
            location.pathname === "/therapist-login" ||
            location.pathname === "/therapist-register";

        if (isTherapistRoute && therapistToken) {
            return "therapist";
        }

        if (clientToken) {
            return "client";
        }

        if (therapistToken) {
            return "therapist";
        }

        return null;
    };

    const [loggedInRole, setLoggedInRole] = useState(
        () => getAuthenticatedRole()
    );

    useEffect(() => {
        setLoggedInRole(getAuthenticatedRole());
    }, [location.pathname]);

    const closeMenu = () => setMenuOpen(false);

    const isActive = (path) => location.pathname === path;

    const dashboardPath =
        loggedInRole === "therapist"
            ? "/therapist/dashboard"
            : "/client-dashboard";

    const handleLogout = () => {
        if (loggedInRole === "therapist") {
            localStorage.removeItem("token");
        } else if (loggedInRole === "client") {
            localStorage.removeItem("clientToken");
        }

        setLoggedInRole(null);
        closeMenu();
        navigate("/");
    };

    return (
        <header className="sticky top-0 z-50 w-full border-b border-[#F1E6DD] bg-white/90 backdrop-blur-xl">
            <nav className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 md:px-8">

                {/* Logo */}
                <Link
                    to="/"
                    onClick={closeMenu}
                    className="group flex items-center text-3xl font-black tracking-tight text-[#111111] transition-transform duration-300 hover:scale-105"
                >
                    unfazed
                    <span className="text-[#FF7F24] transition-transform duration-300 group-hover:rotate-12">
                        .
                    </span>
                </Link>

                {/* Desktop Navigation */}
                <div className="hidden items-center gap-1 rounded-full border border-[#F1E6DD] bg-[#FEF9F5] p-1.5 lg:flex">
                    {navLinks.map((link) => {
                        const active = isActive(link.path);

                        return (
                            <Link
                                key={link.name}
                                to={link.path}
                                className={`group relative flex items-center gap-2 overflow-hidden rounded-full px-4 py-2.5 text-sm font-semibold transition-all duration-300 ${
                                    active
                                        ? "bg-[#FF7F24] text-white shadow-md shadow-[#FF7F24]/20"
                                        : "text-[#555555] hover:bg-white hover:text-[#FF7F24] hover:shadow-sm"
                                }`}
                            >
                                <span
                                    className={`text-[10px] font-bold transition-colors ${
                                        active
                                            ? "text-white/70"
                                            : "text-[#C5A995] group-hover:text-[#FF7F24]"
                                    }`}
                                >
                                    {link.number}
                                </span>

                                <span>{link.name}</span>

                                {!active && (
                                    <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/60 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
                                )}
                            </Link>
                        );
                    })}
                </div>

                {/* Desktop Actions */}
                <div className="hidden items-center gap-3 lg:flex">
                    {loggedInRole ? (
                        <>
                            {/* Logout */}
                            <button
                                type="button"
                                onClick={handleLogout}
                                className="rounded-full bg-[#FF7F24] px-6 py-3 text-sm font-bold text-white shadow-md shadow-[#FF7F24]/20 transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#E96B13] hover:shadow-lg"
                            >
                                Logout
                            </button>

                            {/* Dashboard */}
                            <Link
                                to={dashboardPath}
                                className="group flex items-center gap-2 rounded-full border-2 border-[#111111] bg-[#111111] px-6 py-3 text-sm font-bold !text-white shadow-md transition-all duration-300 hover:-translate-y-0.5 hover:border-[#FF7F24] hover:bg-[#FF7F24] hover:shadow-lg"
                            >
                                Dashboard
                                <span className="transition-transform duration-300 group-hover:translate-x-1">
                                    →
                                </span>
                            </Link>
                        </>
                    ) : (
                        <>
                            {/* Client Login */}
                            <Link
                                to="/login"
                                className="group relative flex items-center gap-2 overflow-hidden rounded-full bg-[#FF7F24] px-6 py-3 text-sm font-bold text-white shadow-md shadow-[#FF7F24]/20 transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#E96B13] hover:shadow-lg"
                            >
                                <span className="relative z-10">Sign In</span>
                                <span className="relative z-10 transition-transform duration-300 group-hover:translate-x-1">
                                    →
                                </span>
                            </Link>

                            {/* Therapist Login */}
                            <Link
                                to="/therapist-login"
                                className="group flex items-center gap-2 rounded-full border border-[#E8DCD2] bg-white px-5 py-3 text-sm font-semibold text-[#222222] transition-all duration-300 hover:border-[#111111] hover:bg-[#111111] hover:text-white"
                            >
                                <span className="flex h-2 w-2 rounded-full bg-[#FF7F24]" />
                                For Team
                                <span className="transition-transform duration-300 group-hover:translate-x-1">
                                    →
                                </span>
                            </Link>
                        </>
                    )}
                </div>

                {/* Mobile Menu Button */}
                <button
                    type="button"
                    onClick={() => setMenuOpen(!menuOpen)}
                    className="flex h-11 w-11 items-center justify-center rounded-full border border-[#F1E6DD] bg-[#FEF9F5] text-[#111111] transition-all duration-300 hover:border-[#FF7F24] hover:bg-[#FEF2E8] hover:text-[#FF7F24] active:scale-90 lg:hidden"
                    aria-label={menuOpen ? "Close menu" : "Open menu"}
                    aria-expanded={menuOpen}
                >
                    {menuOpen ? (
                        <svg
                            width="23"
                            height="23"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                        >
                            <path d="M18 6 6 18M6 6l12 12" />
                        </svg>
                    ) : (
                        <svg
                            width="23"
                            height="23"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                        >
                            <path d="M4 7h16M4 12h16M4 17h16" />
                        </svg>
                    )}
                </button>
            </nav>

            {/* Mobile Navigation */}
            <div
                className={`grid transition-all duration-300 ease-in-out lg:hidden ${
                    menuOpen
                        ? "grid-rows-[1fr] opacity-100"
                        : "grid-rows-[0fr] opacity-0"
                }`}
            >
                <div className="overflow-hidden">
                    <div className="border-t border-[#F1E6DD] bg-white px-5 pb-6 pt-5">

                        {/* Mobile Links */}
                        <div className="grid grid-cols-2 gap-3">
                            {navLinks.map((link) => {
                                const active = isActive(link.path);

                                return (
                                    <Link
                                        key={link.name}
                                        to={link.path}
                                        onClick={closeMenu}
                                        className={`group flex flex-col gap-2 rounded-2xl border p-4 transition-all duration-300 active:scale-95 ${
                                            active
                                                ? "border-[#FF7F24] bg-[#FEF2E8] shadow-sm"
                                                : "border-[#F1E6DD] bg-[#FFFCF9] hover:border-[#FF7F24] hover:bg-[#FEF2E8]"
                                        }`}
                                    >
                                        <span
                                            className={`text-xs font-bold ${
                                                active
                                                    ? "text-[#FF7F24]"
                                                    : "text-[#C5A995]"
                                            }`}
                                        >
                                            {link.number}
                                        </span>

                                        <span
                                            className={`text-sm font-semibold ${
                                                active
                                                    ? "text-[#E96B13]"
                                                    : "text-[#333333]"
                                            }`}
                                        >
                                            {link.name}
                                        </span>
                                    </Link>
                                );
                            })}
                        </div>

                        {/* Mobile Actions */}
                        <div className="mt-5 flex flex-col gap-3 border-t border-[#F1E6DD] pt-5">
                            {loggedInRole ? (
                                <>
                                    {/* Logout */}
                                    <button
                                        type="button"
                                        onClick={handleLogout}
                                        className="flex items-center justify-center gap-2 rounded-full bg-[#FF7F24] px-5 py-3.5 text-sm font-bold text-white shadow-md transition-all duration-300 hover:bg-[#E96B13] active:scale-[0.98]"
                                    >
                                        Logout
                                    </button>

                                    {/* Dashboard */}
                                    <Link
                                        to={dashboardPath}
                                        onClick={closeMenu}
                                        className="group flex items-center justify-center gap-2 rounded-full border-2 border-[#111111] bg-[#111111] px-5 py-3.5 text-sm font-bold !text-white transition-all duration-300 hover:border-[#FF7F24] hover:bg-[#FF7F24]"
                                    >
                                        Dashboard
                                        <span className="transition-transform duration-300 group-hover:translate-x-1">
                                            →
                                        </span>
                                    </Link>
                                </>
                            ) : (
                                <>
                                    {/* Client Login */}
                                    <Link
                                        to="/login"
                                        onClick={closeMenu}
                                        className="flex items-center justify-center gap-2 rounded-full bg-[#FF7F24] px-5 py-3.5 text-sm font-bold text-white shadow-md shadow-[#FF7F24]/20 transition-all duration-300 hover:bg-[#E96B13] active:scale-[0.98]"
                                    >
                                        Sign In →
                                    </Link>

                                    {/* Therapist Login */}
                                    <Link
                                        to="/therapist-login"
                                        onClick={closeMenu}
                                        className="flex items-center justify-center gap-2 rounded-full border border-[#E8DCD2] px-5 py-3.5 text-sm font-semibold text-[#222222] transition-all duration-300 hover:border-[#111111] hover:bg-[#111111] hover:text-white"
                                    >
                                        <span className="h-2 w-2 rounded-full bg-[#FF7F24]" />
                                        For Team →
                                    </Link>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </header>
    );
}

export default Navbar;
