import { BrowserRouter, Routes, Route } from "react-router-dom";

import Home from "./pages/Home";

import TherapistDashboard from "./pages/therapist/TherapistDashboard";
import TherapistLogin from "./pages/therapist/TherapistLogin";
import ClientProfile from "./pages/therapist/ClientProfile";
import SessionNotes from "./pages/therapist/SessionNotes";
import TherapistRegister from "./pages/therapist/TherapistRegister";
import VerifyTherapistEmail from "./pages/therapist/VerifyTherapistEmail";

import VerifyEmail from "./pages/client/VerifyEmail";
import PublicBooking from "./pages/client/PublicBooking";
import Login from "./pages/client/Login";
import Register from "./pages/client/Register";
import BookingConfirmation from "./pages/client/BookingConfirmation";
import ClientDashboard from "./pages/client/ClientDashboard";
import ClientIntake from "./pages/client/ClientIntake";
import PackageSessionBooking from "./pages/client/PackageSessionBooking";

import FindTherapists from "./pages/client/FindTherapists";
import PackageCheckout from "./pages/client/PackageCheckout";

import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";

import TherapistChat from "./pages/therapist/TherapistChat";
import ClientChat from "./pages/client/ClientChat";
import OurStory from "./pages/OurStory";

import Navbar from "./components/Navbar";
import Footer from "./components/Footer";

function App() {
    return (
        <BrowserRouter>
            {/* Public Website Navbar */}
            <Navbar />

            <Routes>
                {/* Public Website */}
                <Route path="/" element={<Home />} />
                <Route path="/our-story" element={<OurStory />} />

                {/* Therapist */}
                <Route path="/therapist-login" element={<TherapistLogin />} />

                <Route
                    path="/therapist-register"
                    element={<TherapistRegister />}
                />

                <Route
                    path="/verify-therapist-email"
                    element={<VerifyTherapistEmail />}
                />

                <Route
                    path="/therapist/dashboard"
                    element={<TherapistDashboard />}
                />

                <Route
                    path="/therapist/clients/:id"
                    element={<ClientProfile />}
                />

                <Route
                    path="/therapist/sessions/:sessionId/notes"
                    element={<SessionNotes />}
                />

                {/* Client Authentication */}
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/verify-email" element={<VerifyEmail />} />

                {/* Password Recovery */}
                <Route
                    path="/forgot-password"
                    element={<ForgotPassword />}
                />

                <Route
                    path="/reset-password"
                    element={<ResetPassword />}
                />

                {/* Client Dashboard */}
                <Route
                    path="/client-dashboard"
                    element={<ClientDashboard />}
                />

                {/* Client Intake */}
                <Route
                    path="/client-intake/:therapistId"
                    element={<ClientIntake />}
                />

                {/* Booking */}
                <Route path="/book/:slug" element={<PublicBooking />} />

                <Route
                    path="/booking/confirm"
                    element={<BookingConfirmation />}
                />

                <Route
                    path="/package-booking"
                    element={<PackageSessionBooking />}
                />

                {/* Therapist Directory */}
                <Route
                    path="/find-therapists"
                    element={<FindTherapists />}
                />

                {/* Package Checkout */}
                <Route
                    path="/package/checkout"
                    element={<PackageCheckout />}
                />

                {/* Chat */}
                <Route
                    path="/therapist/chat/:therapistId/:clientId"
                    element={<TherapistChat />}
                />

                <Route
                    path="/client/chat/:therapistId/:clientId"
                    element={<ClientChat />}
                />
            </Routes>

            {/* Global Footer */}
            <Footer />
        </BrowserRouter>
    );
}

export default App;
