
import { useState } from "react";
import brandLogo from "./assets/lux-logo.svg";
import {
  Eye,
  EyeOff,
  Mail,
  LockKeyhole,
  ShieldCheck,
} from "lucide-react";

const API = `${import.meta.env.VITE_API_URL}/platform-admin`;

function PlatformAdminLogin({ onLogin, onShowBusinessLogin }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch(`${API}/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Platform administrator login failed."
        );
      }

      if (!data.token || !data.admin) {
        throw new Error("Invalid login response from server.");
      }

      onLogin(data);
    } catch (requestError) {
      setError(
        requestError.message || "Unable to connect to the server."
      );
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    "w-full rounded-xl border border-slate-200 bg-slate-50 py-3.5 pl-11 pr-4 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-green-600 focus:bg-white focus:ring-4 focus:ring-green-100";

  const labelClass =
    "mb-2 block text-sm font-semibold text-slate-700";

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-br from-green-50 via-white to-emerald-50 px-4 py-10">
      <div className="pointer-events-none absolute -left-32 -top-32 size-80 rounded-full bg-green-200/30 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 -right-24 size-96 rounded-full bg-emerald-200/30 blur-3xl" />

      <div className="relative w-full max-w-md">
        <div className="rounded-3xl border border-white bg-white/95 p-7 shadow-2xl shadow-green-900/10 sm:p-10">
          {/* Lux branding */}
          <div className="mb-8 flex flex-col items-center">
            <div className="mb-3 flex size-16 items-center justify-center rounded-2xl bg-green-50 p-2 shadow-sm ring-1 ring-green-100">
              <img
                src={brandLogo}
                alt="LUX logo"
                className="size-full object-contain"
              />
            </div>

            <h1 className="text-3xl font-extrabold tracking-tight text-green-800">
              LUX
            </h1>

            <p className="mt-1 text-[10px] font-bold tracking-[0.25em] text-green-700/70">
              PLATFORM MANAGEMENT
            </p>
          </div>

          {/* Login heading */}
          <div className="mb-7 text-center">
            <div className="mb-3 flex justify-center">
              <div className="flex size-12 items-center justify-center rounded-xl bg-green-50 text-green-700">
                <ShieldCheck size={25} />
              </div>
            </div>

            <p className="mb-2 text-xs font-bold tracking-[0.2em] text-green-700">
              RESTRICTED ACCESS
            </p>

            <h2 className="text-2xl font-bold tracking-tight text-slate-800 sm:text-3xl">
              Platform Admin
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              Sign in to manage the Lux platform.
            </p>
          </div>

          {/* Error message */}
          {error && (
            <div
              role="alert"
              className="mb-5 rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          {/* Login form */}
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label htmlFor="admin-email" className={labelClass}>
                Administrator Email
              </label>

              <div className="relative">
                <Mail
                  size={18}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  id="admin-email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                  autoComplete="username"
                  className={inputClass}
                  placeholder="Enter administrator email"
                />
              </div>
            </div>

            <div>
              <label htmlFor="admin-password" className={labelClass}>
                Password
              </label>

              <div className="relative">
                <LockKeyhole
                  size={18}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  id="admin-password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                  autoComplete="current-password"
                  className={`${inputClass} pr-12`}
                  placeholder="Enter your password"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword((previous) => !previous)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-green-700"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <EyeOff size={19} />
                  ) : (
                    <Eye size={19} />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-green-700 py-3.5 text-sm font-bold text-white shadow-lg shadow-green-700/20 transition duration-200 hover:-translate-y-0.5 hover:bg-green-800 hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Signing in..." : "Access Admin Portal"}
            </button>
          </form>

          <div className="mt-7 border-t border-slate-100 pt-6 text-center">
            <p className="text-sm text-slate-500">
              Business account instead?{" "}
              <button
                type="button"
                onClick={onShowBusinessLogin}
                className="font-bold text-green-700 transition hover:text-green-900"
              >
                Business Login
              </button>
            </p>
          </div>
        </div>

        <p className="mt-6 text-center text-xs font-medium tracking-wide text-slate-400">
          Secure platform administration · Powered by Lux
        </p>
      </div>
    </div>
  );
}

export default PlatformAdminLogin;
