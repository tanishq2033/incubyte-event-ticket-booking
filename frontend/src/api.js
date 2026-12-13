const viteEnv = import.meta.env ?? {};
const API_URL =
  viteEnv.VITE_API_URL ?? (viteEnv.DEV ? "http://localhost:8000" : "");

export async function apiRequest(path, { token, ...options } = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  if (response.status === 204) return null;
  let body;
  try {
    body = await response.json();
  } catch {
    throw new Error("The API returned an invalid response.");
  }
  if (!response.ok) {
    const detail = body.detail;
    const message = Array.isArray(detail)
      ? detail.map((issue) => issue.msg).filter(Boolean).join("; ")
      : detail;
    const error = new Error(message || "Something went wrong. Please try again.");
    error.status = response.status;
    throw error;
  }
  return body;
}
