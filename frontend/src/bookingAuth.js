export function authPath(page, destination) {
  return `/${page}?${new URLSearchParams({ redirect: destination })}`;
}

export function returnPath(value, fallback = "/") {
  if (!value?.startsWith("/")) return fallback;
  try {
    const target = new URL(value, window.location.origin);
    if (target.origin === window.location.origin) {
      return target.pathname + target.search + target.hash;
    }
  } catch {
    // An invalid return URL falls back to a normal landing page.
  }
  return fallback;
}
