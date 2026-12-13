import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { authPath, returnPath } from "../bookingAuth.js";
import { useGather } from "../context/GatherContext.jsx";

export default function LoginPage() {
  const { login } = useGather();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirect = returnPath(searchParams.get("redirect"));

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const [busy, setBusy] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    if (!email.trim() || !email.includes("@")) {
      setError("Please enter a valid email address.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    setBusy(true);
    try {
      const user = await login({ email, password });
      navigate(user.role === "admin" && redirect === "/" ? "/admin" : redirect, { replace: true });
    } catch (failure) {
      setError(failure.message || "Unable to sign in.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-[calc(100vh-14rem)] max-w-md items-center px-4 py-12 sm:px-6">
      <div className="w-full rounded-md border border-[#E8E5DF] bg-white p-6 sm:p-8">
        <p className="text-xs font-medium uppercase tracking-[0.14em] text-[#A65D43]">
          Welcome back
        </p>
        <h1 className="mt-1.5 text-2xl font-medium tracking-tight text-[#191919]">
          Sign in to gather<span className="text-[#A65D43]">.</span>
        </h1>
        <p className="mt-1.5 text-sm text-[#77736E]">
          Access your tickets, saved events, and preferences.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-[#191919]">Email</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="maya@gather.events"
              required
              className="w-full rounded-md border border-[#E8E5DF] bg-[#FAF9F6] px-3 py-2.5 text-sm text-[#191919] placeholder:text-[#9B968F] focus:border-[#A65D43] focus:outline-none"
            />
          </label>

          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-[#191919]">Password</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              className="w-full rounded-md border border-[#E8E5DF] bg-[#FAF9F6] px-3 py-2.5 text-sm text-[#191919] placeholder:text-[#9B968F] focus:border-[#A65D43] focus:outline-none"
            />
          </label>

          {error && (
            <p role="alert" className="text-xs font-medium text-[#9E3F2B]">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-md bg-[#191919] py-2.5 text-sm font-medium text-[#FAF9F6] transition-colors hover:bg-[#333333]"
          >
            Sign In
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-[#77736E]">
          New to gather.?{" "}
          <Link
            to={authPath("register", redirect)}
            className="font-medium text-[#A65D43] underline underline-offset-4 hover:text-[#8E4D36]"
          >
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
