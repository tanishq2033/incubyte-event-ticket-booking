import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { authPath, returnPath } from "../bookingAuth.js";
import { useGather } from "../context/GatherContext.jsx";

export default function RegisterPage() {
  const { register } = useGather();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirect = returnPath(searchParams.get("redirect"), "/explore");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [city, setCity] = useState("San Francisco");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");

  const passwordValid = password.length >= 8 && /\d/.test(password);

  const [busy, setBusy] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    if (name.trim().length < 2) {
      setError("Please enter your full name.");
      return;
    }
    if (!email.trim() || !email.includes("@")) {
      setError("Please enter a valid email address.");
      return;
    }
    if (!passwordValid) {
      setError("Password must be at least 8 characters and include at least one number.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setBusy(true);
    try {
      await register({ name, email, city, password });
      navigate(redirect, { replace: true });
    } catch (failure) {
      setError(failure.message || "Unable to create the account.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-[calc(100vh-14rem)] max-w-md items-center px-4 py-12 sm:px-6">
      <div className="w-full rounded-md border border-[#E8E5DF] bg-white p-6 sm:p-8">
        <p className="text-xs font-medium uppercase tracking-[0.14em] text-[#A65D43]">
          Join gather.
        </p>
        <h1 className="mt-1.5 text-2xl font-medium tracking-tight text-[#191919]">
          Create your account
        </h1>
        <p className="mt-1.5 text-sm text-[#77736E]">
          Reserve tickets, track upcoming plans, and join local gatherings.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-[#191919]">Full name</span>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Clara Sato"
              required
              className="w-full rounded-md border border-[#E8E5DF] bg-[#FAF9F6] px-3 py-2.5 text-sm text-[#191919] placeholder:text-[#9B968F] focus:border-[#A65D43] focus:outline-none"
            />
          </label>

          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-[#191919]">Email address</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="clara@studio.org"
              required
              className="w-full rounded-md border border-[#E8E5DF] bg-[#FAF9F6] px-3 py-2.5 text-sm text-[#191919] placeholder:text-[#9B968F] focus:border-[#A65D43] focus:outline-none"
            />
          </label>

          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-[#191919]">Home city</span>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="San Francisco"
              className="w-full rounded-md border border-[#E8E5DF] bg-[#FAF9F6] px-3 py-2.5 text-sm text-[#191919] placeholder:text-[#9B968F] focus:border-[#A65D43] focus:outline-none"
            />
          </label>

          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-[#191919]">Password</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters & 1 number"
              required
              className="w-full rounded-md border border-[#E8E5DF] bg-[#FAF9F6] px-3 py-2.5 text-sm text-[#191919] placeholder:text-[#9B968F] focus:border-[#A65D43] focus:outline-none"
            />
            <span
              className={`mt-1 block text-[11px] ${
                password.length === 0
                  ? "text-[#77736E]"
                  : passwordValid
                    ? "text-[#3D6348]"
                    : "text-[#9E3F2B]"
              }`}
            >
              Minimum 8 characters, including at least 1 digit.
            </span>
          </label>

          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-[#191919]">
              Confirm password
            </span>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Repeat password"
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
            className="w-full rounded-md bg-[#A65D43] py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#8E4D36]"
          >
            Create Account
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-[#77736E]">
          Already have an account?{" "}
          <Link
            to={authPath("login", redirect)}
            className="font-medium text-[#191919] underline underline-offset-4 hover:text-[#A65D43]"
          >
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
