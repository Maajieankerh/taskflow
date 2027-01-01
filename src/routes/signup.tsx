import { useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertCircle, CheckCircle2, Eye, EyeOff, UserPlus } from "lucide-react";
import AuthShell from "@/components/AuthShell";
import Spinner from "@/components/Spinner";
import { useAuth } from "@/context/AuthContext";
import { validateEmail, validatePassword } from "@/lib/validation";
import { inputClass } from "@/lib/input-class";
import { PublicOnlyRoute } from "@/components/RouteGuards";

export const Route = createFileRoute("/signup")({
  head: () => ({
    meta: [
      { title: "Create an account | TaskFlow" },
      { name: "description", content: "Sign up for TaskFlow and start organising your tasks." },
      { property: "og:title", content: "Create an account | TaskFlow" },
      {
        property: "og:description",
        content: "Sign up for TaskFlow and start organising your tasks.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => (
    <PublicOnlyRoute>
      <SignUpPage />
    </PublicOnlyRoute>
  ),
});

function SignUpPage() {
  const { signUp } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{
    email?: string | undefined;
    password?: string | undefined;
    confirm?: string | undefined;
  }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmationSent, setConfirmationSent] = useState(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting) return;
    const errors = {
      email: validateEmail(email) ?? undefined,
      password: validatePassword(password) ?? undefined,
      confirm: !confirm
        ? "Please confirm your password."
        : confirm !== password
          ? "Passwords do not match."
          : undefined,
    };
    setFieldErrors(errors);
    setFormError(null);
    if (errors.email || errors.password || errors.confirm) return;

    setSubmitting(true);
    const result = await signUp(email, password);
    setSubmitting(false);
    if (result.error) {
      setFormError(result.error);
      return;
    }
    // If email confirmation is disabled, the auth listener signs the user in and PublicOnlyRoute redirects.
    if (result.needsConfirmation) setConfirmationSent(true);
  };

  if (confirmationSent) {
    return (
      <AuthShell
        title="Check your email"
        subtitle="One more step to activate your account"
        footer={
          <Link to="/login" className="font-semibold text-indigo-600 hover:underline">
            Back to log in
          </Link>
        }
      >
        <div role="status" className="flex flex-col items-center gap-3 text-center">
          <CheckCircle2 className="h-12 w-12 text-emerald-500" aria-hidden="true" />
          <p className="text-sm text-slate-600">
            We sent a confirmation link to <strong className="text-slate-900">{email}</strong>. Open
            it, then log in to TaskFlow.
          </p>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Create your account"
      subtitle="Start organising your work in seconds"
      footer={
        <>
          Already have an account?{" "}
          <Link
            to="/login"
            className="font-semibold text-indigo-600 hover:text-indigo-700 hover:underline"
          >
            Log in
          </Link>
        </>
      }
    >
      {formError && (
        <div
          role="alert"
          className="mb-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>{formError}</p>
        </div>
      )}

      <form onSubmit={(e) => void handleSubmit(e)} noValidate className="space-y-5">
        <div>
          <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-slate-700">
            Email address
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={fieldErrors.email ? "email-error" : undefined}
            className={inputClass(Boolean(fieldErrors.email))}
            placeholder="you@example.com"
          />
          {fieldErrors.email && (
            <p id="email-error" className="mt-1.5 text-sm text-red-600">
              {fieldErrors.email}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-slate-700">
            Password
          </label>
          <div className="relative">
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-invalid={Boolean(fieldErrors.password)}
              aria-describedby={`password-hint${fieldErrors.password ? " password-error" : ""}`}
              className={`${inputClass(Boolean(fieldErrors.password))} pr-12`}
              placeholder="At least 8 characters"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-slate-400 transition hover:text-slate-600 focus:outline-none focus-visible:text-indigo-600"
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
            >
              {showPassword ? (
                <EyeOff className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Eye className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>
          <p id="password-hint" className="mt-1.5 text-xs text-slate-500">
            Use at least 8 characters, with a letter and a number.
          </p>
          {fieldErrors.password && (
            <p id="password-error" className="mt-1 text-sm text-red-600">
              {fieldErrors.password}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="confirm" className="mb-1.5 block text-sm font-medium text-slate-700">
            Confirm password
          </label>
          <input
            id="confirm"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            aria-invalid={Boolean(fieldErrors.confirm)}
            aria-describedby={fieldErrors.confirm ? "confirm-error" : undefined}
            className={inputClass(Boolean(fieldErrors.confirm))}
            placeholder="Repeat your password"
          />
          {fieldErrors.confirm && (
            <p id="confirm-error" className="mt-1.5 text-sm text-red-600">
              {fieldErrors.confirm}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? <Spinner /> : <UserPlus className="h-4 w-4" aria-hidden="true" />}
          {submitting ? "Creating account…" : "Create account"}
        </button>
      </form>
    </AuthShell>
  );
}
