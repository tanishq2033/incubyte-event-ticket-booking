import { useEffect } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { GatherProvider } from "./context/GatherContext.jsx";
import Navbar from "./components/Navbar.jsx";
import Footer from "./components/Footer.jsx";
import Toast from "./components/Toast.jsx";
import BookingSessionGate from "./components/BookingSessionGate.jsx";
import HomePage from "./pages/HomePage.jsx";
import ExplorePage from "./pages/ExplorePage.jsx";
import EventDetailsPage from "./pages/EventDetailsPage.jsx";
import VenueBookingPage from "./pages/VenueBookingPage.jsx";
import BookingFlowPage from "./pages/BookingFlowPage.jsx";
import BookingConfirmationPage from "./pages/BookingConfirmationPage.jsx";
import MyTicketsPage from "./pages/MyTicketsPage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import RegisterPage from "./pages/RegisterPage.jsx";
import ProfilePage from "./pages/ProfilePage.jsx";
import AdminDashboardPage from "./pages/AdminDashboardPage.jsx";
import EventFormPage from "./pages/EventFormPage.jsx";

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export function AppRoutes() {
  return (
    <div className="flex min-h-screen flex-col bg-[#FAF9F6] text-[#191919]">
      <ScrollToTop />
      <Navbar />
      <main className="flex-1">
        <BookingSessionGate>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/explore" element={<ExplorePage />} />
          <Route path="/events/:id" element={<EventDetailsPage />} />
          <Route path="/events/:id/seats" element={<VenueBookingPage />} />
          <Route path="/book/:id" element={<BookingFlowPage />} />
          <Route path="/bookings/:bookingId/confirmation" element={<BookingConfirmationPage />} />
          <Route path="/my-tickets" element={<MyTicketsPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/admin" element={<AdminDashboardPage />} />
          <Route path="/admin/events/new" element={<EventFormPage />} />
          <Route path="/admin/events/:id/edit" element={<EventFormPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        </BookingSessionGate>
      </main>
      <Footer />
      <Toast />
    </div>
  );
}

export default function App() {
  return (
    <GatherProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </GatherProvider>
  );
}
