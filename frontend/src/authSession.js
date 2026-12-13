import { apiRequest } from "./api.js";

const SESSION_KEY = "gather-auth";

export function readAuthSession() {
  try {
    const session = JSON.parse(window.sessionStorage.getItem(SESSION_KEY));
    return session?.expiresAt > Date.now() ? session : null;
  } catch {
    return null;
  }
}

export function storeAuthSession(session) {
  try {
    if (session) window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
    else window.sessionStorage.removeItem(SESSION_KEY);
  } catch {
    // Authentication still works in the current tab when storage is unavailable.
  }
}

export async function requestAuthSession(action, { email, password, name, city }) {
  const account = await apiRequest(`/api/auth/${action}`, {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  const payload = account.access_token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
  const expiresAt = JSON.parse(window.atob(payload)).exp * 1000;
  return {
    accessToken: account.access_token,
    expiresAt,
    user: {
      id: account.email,
      email: account.email,
      role: account.role === "admin" ? "admin" : "customer",
      name: name?.trim() || account.email.split("@")[0],
      city: city?.trim() || "",
      memberSince: "",
      bio: "",
      newsletter: false,
    },
  };
}
