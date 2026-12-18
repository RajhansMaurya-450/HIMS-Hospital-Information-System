import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import {
  FiMail,
  FiLock,
  FiEye,
  FiEyeOff,
  FiArrowRight,
  FiAlertCircle,
  FiShield,
  FiCalendar,
  FiUsers,
  FiFileText,
  FiCreditCard,
  FiHelpCircle,
  FiX,
} from "react-icons/fi";
import toast from "react-hot-toast";
import { loginUser } from "../services/authService";
import { useAuth } from "../context/AuthContext";

const REMEMBERED_EMAIL_KEY = "hims_remembered_email";

const WORKSPACE_MODULES = [
  {
    icon: FiUsers,
    label: "Patients & Triage",
    detail: "Unified records & vitals",
  },
  {
    icon: FiCalendar,
    label: "Appointments",
    detail: "OPD scheduling & queue",
  },
  {
    icon: FiFileText,
    label: "Admissions & Beds",
    detail: "Ward allocation & rounds",
  },
  {
    icon: FiCreditCard,
    label: "Billing & Discharge",
    detail: "Invoices & clearance",
  },
];

function BrandMark({ className = "h-9 w-9" }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="36" height="36" rx="9" fill="currentColor" fillOpacity="0.14" />
      <rect
        x="0.5"
        y="0.5"
        width="35"
        height="35"
        rx="8.5"
        stroke="currentColor"
        strokeOpacity="0.28"
      />
      <path
        d="M18 9.5V26.5M9.5 18H26.5"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <circle cx="18" cy="18" r="2.2" fill="#38BDF8" />
    </svg>
  );
}

const getInitialEmail = () => {
  try {
    return localStorage.getItem(REMEMBERED_EMAIL_KEY) || "";
  } catch {
    return "";
  }
};

const Login = () => {
  const navigate = useNavigate();
  const { user, loading: authLoading, login } = useAuth();

  const initialRemembered = getInitialEmail();

  const [formData, setFormData] = useState({
    email: initialRemembered,
    password: "",
  });
  const [rememberEmail, setRememberEmail] = useState(Boolean(initialRemembered));
  const [showPassword, setShowPassword] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [showHelpDesk, setShowHelpDesk] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    if (errorMessage) setErrorMessage("");
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const handlePasswordKeyState = (e) => {
    if (typeof e.getModifierState === "function") {
      setCapsLockOn(e.getModifierState("CapsLock"));
    }
  };

  const persistRememberedEmail = (email) => {
    try {
      if (rememberEmail && email.trim()) {
        localStorage.setItem(REMEMBERED_EMAIL_KEY, email.trim());
      } else {
        localStorage.removeItem(REMEMBERED_EMAIL_KEY);
      }
    } catch {
      // Ignore storage access errors in restricted environments
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage("");

    const trimmedEmail = formData.email.trim();
    if (!trimmedEmail || !formData.password) {
      setErrorMessage("Please enter both your hospital email and password.");
      return;
    }

    setLoading(true);

    try {
      const response = await loginUser({
        email: trimmedEmail,
        password: formData.password,
      });
      const result = response.data || response;

      const token = result.token || response.token;
      const user = result.user || response.user || result;

      if (!token) {
        throw new Error("Authentication token was not returned by the server.");
      }

      persistRememberedEmail(trimmedEmail);
      login(token, user);
      toast.success(
        user?.name ? `Welcome back, ${user.name.split(" ")[0]}` : "Welcome back!"
      );
      navigate("/", { replace: true });
    } catch (error) {
      const message =
        error.response?.data?.message ||
        error.message ||
        "Unable to sign in. Please check your credentials.";
      setErrorMessage(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  if (authLoading) {
    return null;
  }

  if (user) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 lg:grid lg:grid-cols-12">
      {/* Left Brand & Clinical Context Panel */}
      <aside className="relative hidden overflow-hidden bg-[#0B1F3A] text-white lg:col-span-5 lg:flex lg:flex-col lg:justify-between xl:px-14 xl:py-12 lg:px-10 lg:py-10">
        {/* Subtle clinical grid texture */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              "linear-gradient(to right, #94a3b8 1px, transparent 1px), linear-gradient(to bottom, #94a3b8 1px, transparent 1px)",
            backgroundSize: "36px 36px",
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-sky-500/10 via-transparent to-slate-950/60"
        />

        {/* Top Brand */}
        <div className="relative z-10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <BrandMark className="h-10 w-10 text-sky-400" />
            <div>
              <span className="font-display block text-lg font-bold tracking-tight text-white">
                HIMS
              </span>
              <span className="block text-xs text-slate-300/80">
                Hospital Information System
              </span>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-2.5 py-1 text-[11px] font-medium text-emerald-300">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            Portal Online
          </span>
        </div>

        {/* Middle Editorial Copy & Modules */}
        <div className="relative z-10 my-auto py-12">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-sky-300/90">
            Clinical Operations Suite
          </p>
          <h1 className="font-display mt-3 text-3xl font-bold leading-[1.2] tracking-tight text-white xl:text-[2.15rem]">
            Care coordination, built for busy hospital teams.
          </h1>
          <p className="mt-4 max-w-md text-sm leading-6 text-slate-300">
            Sign in with your assigned staff credentials to manage daily OPD queues,
            ward admissions, clinical notes, and patient billing from one desk.
          </p>

          <div className="mt-8 grid grid-cols-2 gap-3">
            {WORKSPACE_MODULES.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  className="rounded-xl border border-white/10 bg-white/[0.04] p-3.5 backdrop-blur-xs"
                >
                  <Icon className="h-4 w-4 text-sky-300" aria-hidden="true" />
                  <p className="mt-2.5 text-xs font-semibold text-white">
                    {item.label}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-400">
                    {item.detail}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Bottom Security Note */}
        <div className="relative z-10 flex items-center justify-between border-t border-white/10 pt-5 text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <FiShield className="h-4 w-4 text-sky-300/90" aria-hidden="true" />
            <span>Role-based access • Encrypted session</span>
          </div>
          <span>v2.0</span>
        </div>
      </aside>

      {/* Right Sign-In Workspace */}
      <main className="flex min-h-screen flex-col justify-between px-5 py-8 sm:px-10 lg:col-span-7 lg:px-16 lg:py-12">
        {/* Mobile Brand Header */}
        <div className="flex items-center justify-between lg:hidden">
          <div className="flex items-center gap-2.5">
            <BrandMark className="h-9 w-9 text-[#0B4F8A]" />
            <div>
              <span className="font-display block text-base font-bold tracking-tight text-slate-900">
                HIMS
              </span>
              <span className="block text-[11px] text-slate-500">
                Staff Portal
              </span>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-700">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            Secure
          </span>
        </div>

        {/* Centered Form Card */}
        <div className="mx-auto my-auto w-full max-w-[420px] py-8 lg:py-0">
          <div className="mb-7">
            <span className="inline-block rounded-md bg-sky-50 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#0B4F8A] ring-1 ring-inset ring-sky-200/80">
              Staff Sign In
            </span>
            <h2 className="font-display mt-3.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-[1.75rem]">
              Welcome back
            </h2>
            <p className="mt-1.5 text-sm text-slate-500">
              Enter your hospital email and password to continue.
            </p>
          </div>

          {/* Inline Error Banner */}
          {errorMessage && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-800"
            >
              <FiAlertCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-rose-600"
                aria-hidden="true"
              />
              <p className="flex-1 leading-5">{errorMessage}</p>
              <button
                type="button"
                onClick={() => setErrorMessage("")}
                aria-label="Dismiss error"
                className="rounded p-0.5 text-rose-500 transition hover:bg-rose-100 hover:text-rose-700"
              >
                <FiX className="h-4 w-4" />
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            {/* Email Field */}
            <div>
              <label
                htmlFor="login-email"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Work Email
              </label>
              <div className="relative">
                <FiMail
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="login-email"
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  autoComplete="email"
                  inputMode="email"
                  placeholder="name@hospital.com"
                  required
                  aria-invalid={Boolean(errorMessage)}
                  className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 shadow-2xs outline-none transition focus:border-[#0B4F8A] focus:ring-4 focus:ring-sky-500/15"
                />
              </div>
            </div>

            {/* Password Field */}
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label
                  htmlFor="login-password"
                  className="block text-sm font-medium text-slate-700"
                >
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => setShowHelpDesk((prev) => !prev)}
                  className="text-xs font-medium text-[#0B4F8A] transition hover:text-[#083B68] hover:underline"
                >
                  Forgot password?
                </button>
              </div>

              <div className="relative">
                <FiLock
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  onKeyDown={handlePasswordKeyState}
                  onKeyUp={handlePasswordKeyState}
                  onFocus={handlePasswordKeyState}
                  onBlur={() => setCapsLockOn(false)}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  required
                  aria-invalid={Boolean(errorMessage)}
                  className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-11 text-sm text-slate-900 placeholder:text-slate-400 shadow-2xs outline-none transition focus:border-[#0B4F8A] focus:ring-4 focus:ring-sky-500/15"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 focus:outline-none focus:ring-2 focus:ring-sky-500/30"
                >
                  {showPassword ? (
                    <FiEyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <FiEye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>

              {capsLockOn && (
                <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-amber-700">
                  <FiAlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  Caps Lock is on
                </p>
              )}
            </div>

            {/* Remember Email */}
            <div className="flex items-center justify-between pt-0.5">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-slate-600 select-none">
                <input
                  type="checkbox"
                  checked={rememberEmail}
                  onChange={(e) => setRememberEmail(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-[#0B4F8A] focus:ring-sky-500/30"
                />
                Remember my email on this terminal
              </label>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#0B4F8A] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#093F6E] focus:outline-none focus:ring-4 focus:ring-sky-500/25 disabled:cursor-not-allowed disabled:opacity-65"
            >
              {loading ? (
                <>
                  <svg
                    className="h-4 w-4 animate-spin text-white"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                    />
                  </svg>
                  <span>Signing in...</span>
                </>
              ) : (
                <>
                  <span>Sign in to workspace</span>
                  <FiArrowRight className="h-4 w-4" aria-hidden="true" />
                </>
              )}
            </button>
          </form>

          {/* IT Helpdesk Guidance Panel */}
          {showHelpDesk && (
            <div className="mt-5 rounded-xl border border-slate-200 bg-white p-4 text-xs text-slate-600 shadow-2xs">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 font-semibold text-slate-800">
                  <FiHelpCircle className="h-4 w-4 text-[#0B4F8A]" aria-hidden="true" />
                  <span>Account & Password Assistance</span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowHelpDesk(false)}
                  aria-label="Close help notice"
                  className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                >
                  <FiX className="h-3.5 w-3.5" />
                </button>
              </div>
              <p className="mt-2 leading-5 text-slate-600">
                Staff accounts are provisioned by Hospital Administration. To reset a
                forgotten password or activate access, please contact the{" "}
                <span className="font-medium text-slate-800">IT Support Desk</span>{" "}
                or your department administrator.
              </p>
            </div>
          )}

          <div className="mt-7 border-t border-slate-200/80 pt-5 text-center">
            <button
              type="button"
              onClick={() => setShowHelpDesk((prev) => !prev)}
              className="inline-flex items-center gap-1.5 text-xs text-slate-500 transition hover:text-slate-700"
            >
              <FiHelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Need help accessing your staff account?</span>
            </button>
          </div>
        </div>

        {/* Footer */}
        <footer className="text-center text-xs text-slate-400">
          © 2026 HIMS • Authorized hospital personnel only
        </footer>
      </main>
    </div>
  );
};

export default Login;
