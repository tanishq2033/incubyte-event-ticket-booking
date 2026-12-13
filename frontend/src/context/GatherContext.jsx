import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useBookingData } from "./useBookingData.js";
import { readAuthSession, requestAuthSession, storeAuthSession } from "../authSession.js";

const GatherContext = createContext(null);

export function GatherProvider({ children }) {
  const [session, setSession] = useState(readAuthSession);
  const currentUser = session?.user ?? null;
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, tone = "default") => {
    const id = Date.now();
    setToast({ id, message, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3600);
  }, []);

  const dismissToast = useCallback(() => setToast(null), []);

  useEffect(() => {
    storeAuthSession(session);
    if (!session) return;
    const timer = window.setTimeout(() => setSession(null), Math.max(0, session.expiresAt - Date.now()));
    return () => window.clearTimeout(timer);
  }, [session]);

  const authenticate = useCallback(async (action, credentials) => {
    const nextSession = await requestAuthSession(action, credentials);
    setSession(nextSession);
    showToast(action === "register" ? "Account created." : "Signed in.");
    return nextSession.user;
  }, [showToast]);

  const login = useCallback(credentials => authenticate("login", credentials), [authenticate]);
  const register = useCallback(credentials => authenticate("register", credentials), [authenticate]);

  const logout = useCallback(() => {
    setSession(null);
    showToast("You have been signed out.");
  }, [showToast]);

  const updateProfile = useCallback((updates) => {
    setSession(previous => previous && { ...previous, user: { ...previous.user, ...updates } });
    showToast("Profile preferences saved.");
  }, [showToast]);

  const expireSession = useCallback(token => {
    setSession(previous => previous?.accessToken === token ? null : previous);
  }, []);
  const data = useBookingData(session, showToast, expireSession);
  const value = {
    ...data,
    userBookings: data.bookings,
    currentUser,
    toast,
    showToast,
    dismissToast,
    login,
    register,
    logout,
    updateProfile,
  };

  return <GatherContext.Provider value={value}>{children}</GatherContext.Provider>;
}

export function useGather() {
  const ctx = useContext(GatherContext);
  if (!ctx) throw new Error("useGather must be used within GatherProvider");
  return ctx;
}
