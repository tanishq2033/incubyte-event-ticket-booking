import { matchPath, Navigate, useLocation } from "react-router-dom";
import { useGather } from "../context/GatherContext.jsx";
import { authPath } from "../bookingAuth.js";

export default function BookingSessionGate({ children }) {
  const { currentUser } = useGather();
  const { pathname, search, hash } = useLocation();
  const isBooking = ["/book/:id", "/events/:id/seats", "/bookings/:bookingId/confirmation"]
    .some(pattern => matchPath(pattern, pathname));

  if (!currentUser && isBooking) {
    return <Navigate to={authPath("login", pathname + search + hash)} replace />;
  }
  return children;
}
