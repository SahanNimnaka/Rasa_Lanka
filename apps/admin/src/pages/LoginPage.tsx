import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { CheckCircle2, Lock, Shield } from "lucide-react";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { Card } from "../components/ui/Card";
import { useAuth } from "../context/authContext";
import { authService } from "../services";
import { toApiError } from "../services/api";
import type { MfaEnrolment } from "../types/auth";

/**
 * Admin sign-in. By default the API signs admins in with email and password.
 * If the API is configured to require MFA (ADMIN_MFA_REQUIRED=true), sign-in
 * continues with a 6-digit authenticator code. On an admin's first sign-in the
 * API reports "MFA not enrolled" and the page walks them through adding the
 * account to an authenticator app, then shows one-time recovery codes.
 */
type Step =
  | { name: "credentials" }
  | { name: "code" }
  | { name: "enrol"; enrolment: MfaEnrolment }
  | { name: "recovery-codes"; codes: string[] }
  | { name: "recover" };

function errorMessage(error: unknown, fallback: string): string {
  const apiError = toApiError(error);
  const firstDetail = apiError.details
    ? Object.values(apiError.details)[0]?.[0]
    : undefined;
  return firstDetail || apiError.message || fallback;
}

function isNotEnrolled(error: unknown): boolean {
  return /not enrolled/i.test(toApiError(error).message);
}

export function LoginPage() {
  const [step, setStep] = useState<Step>({ name: "credentials" });
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [recoveryCode, setRecoveryCode] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const { completeLogin } = useAuth();
  const navigate = useNavigate();

  async function run(action: () => Promise<void>, fallback: string) {
    setError("");
    setIsLoading(true);
    try {
      await action();
    } catch (err) {
      setError(errorMessage(err, fallback));
    } finally {
      setIsLoading(false);
    }
  }

  async function finish() {
    await completeLogin();
    navigate("/dashboard", { replace: true });
  }

  function handleCredentials(e: FormEvent) {
    e.preventDefault();
    void run(async () => {
      const result = await authService.login({ email, password });
      if (!result.mfa_required) {
        await finish();
        return;
      }
      setCode("");
      setStep({ name: "code" });
    }, "Login failed. Please check your credentials.");
  }

  function handleCode(e: FormEvent) {
    e.preventDefault();
    setError("");
    setIsLoading(true);
    authService
      .verifyMfa(code)
      .then(finish)
      .catch(async (err: unknown) => {
        if (!isNotEnrolled(err)) {
          setError(errorMessage(err, "That code did not work. Try again."));
          return;
        }
        try {
          const enrolment = await authService.startMfaEnrolment();
          setCode("");
          setStep({ name: "enrol", enrolment });
        } catch (enrolError) {
          setError(
            errorMessage(enrolError, "Could not start authenticator setup."),
          );
        }
      })
      .finally(() => setIsLoading(false));
  }

  function startEnrolment() {
    void run(async () => {
      const enrolment = await authService.startMfaEnrolment();
      setCode("");
      setStep({ name: "enrol", enrolment });
    }, "Could not start authenticator setup.");
  }

  function handleConfirmEnrolment(e: FormEvent) {
    e.preventDefault();
    void run(async () => {
      const result = await authService.confirmMfaEnrolment(code, password);
      setStep({ name: "recovery-codes", codes: result.recovery_codes });
    }, "That code did not work. Check the time on your phone and try again.");
  }

  function handleRecover(e: FormEvent) {
    e.preventDefault();
    void run(async () => {
      await authService.recoverMfa(recoveryCode.trim());
      await finish();
    }, "That recovery code did not work.");
  }

  const title =
    step.name === "credentials"
      ? "Admin sign-in"
      : step.name === "enrol"
        ? "Set up your authenticator"
        : step.name === "recovery-codes"
          ? "Save your recovery codes"
          : "Verify it’s you";

  return (
    <div className="grid min-h-screen bg-canvas lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <aside className="relative hidden overflow-hidden bg-sidebar p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div
          aria-hidden="true"
          className="absolute -top-24 -right-24 h-72 w-72 rounded-full bg-white/5"
        />
        <div
          aria-hidden="true"
          className="absolute -bottom-32 -left-16 h-80 w-80 rounded-full bg-amber/10"
        />
        <div className="relative inline-flex w-fit rounded-control bg-white px-4 py-3">
          <img
            alt="RasaLanka"
            className="h-auto w-[200px]"
            height={53}
            src="/rasalanka-lockup.svg"
            width={200}
          />
        </div>
        <div className="relative max-w-md">
          <p className="text-xs font-semibold tracking-widest text-amber uppercase">
            Admin console
          </p>
          <p className="mt-3 text-3xl leading-tight font-semibold tracking-tight">
            Manage the recipes, ingredients and people behind RasaLanka.
          </p>
          <ul className="mt-8 space-y-3 text-sm text-white/75">
            {[
              "Publish and edit recipes with their photos and steps",
              "Keep ingredients and nutrition data accurate",
              "Manage customer and staff accounts and roles",
            ].map((point) => (
              <li className="flex items-start gap-3" key={point}>
                <CheckCircle2
                  aria-hidden="true"
                  className="mt-0.5 h-4 w-4 shrink-0 text-amber"
                />
                {point}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative flex items-center gap-2 text-xs text-white/50">
          <Lock aria-hidden="true" className="h-3.5 w-3.5" />
          Restricted area. Sign-ins and changes are recorded in the activity
          log.
        </p>
      </aside>

      <main className="flex items-center justify-center p-6">
        <Card className="w-full max-w-md p-8 lg:border-0 lg:bg-transparent lg:shadow-none">
          <img
            alt="RasaLanka"
            className="mx-auto mb-6 h-auto w-full max-w-[220px] lg:hidden"
            height={58}
            src="/rasalanka-lockup.svg"
            width={220}
          />
          <div className="mb-8">
            <span className="mb-4 flex h-10 w-10 items-center justify-center rounded-control bg-forest-green/10">
              <Shield
                aria-hidden="true"
                className="h-5 w-5 text-forest-green"
              />
            </span>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              {title}
            </h1>
            {step.name === "credentials" && (
              <p className="mt-1 text-sm text-muted">
                Use your RasaLanka staff account.
              </p>
            )}
          </div>

          {error && (
            <div
              className="mb-6 p-3 rounded-control bg-destructive/10 border border-destructive/20 text-destructive text-sm"
              role="alert"
            >
              {error}
            </div>
          )}

          {step.name === "credentials" && (
            <form onSubmit={handleCredentials} className="space-y-4">
              <Input
                label="Email"
                type="email"
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              <Input
                label="Password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <Button
                type="submit"
                variant="primary"
                size="lg"
                disabled={isLoading}
                className="w-full"
              >
                {isLoading ? "Signing in..." : "Sign in"}
              </Button>
            </form>
          )}

          {step.name === "code" && (
            <form onSubmit={handleCode} className="space-y-4">
              <p className="text-sm text-muted">
                Enter the 6-digit code from your authenticator app for {email}.
              </p>
              <Input
                label="Authentication code"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6}"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                required
              />
              <Button
                type="submit"
                variant="primary"
                size="lg"
                disabled={isLoading}
                className="w-full"
              >
                {isLoading ? "Checking..." : "Verify"}
              </Button>
              <div className="flex justify-between text-sm">
                <button
                  type="button"
                  className="underline"
                  onClick={startEnrolment}
                  disabled={isLoading}
                >
                  First time? Set up authenticator
                </button>
                <button
                  type="button"
                  className="underline"
                  onClick={() => {
                    setError("");
                    setStep({ name: "recover" });
                  }}
                >
                  Use a recovery code
                </button>
              </div>
            </form>
          )}

          {step.name === "enrol" && (
            <form onSubmit={handleConfirmEnrolment} className="space-y-4">
              <p className="text-sm text-muted">
                Add this account to an authenticator app (Google Authenticator,
                Microsoft Authenticator, 1Password…) using the setup key below,
                then enter the 6-digit code it shows.
              </p>
              <div className="rounded-control border p-3">
                <p className="text-xs text-muted">Setup key</p>
                <code
                  className="block break-all text-sm font-semibold"
                  data-testid="mfa-secret"
                >
                  {step.enrolment.secret}
                </code>
                <a
                  className="mt-2 inline-block text-xs underline"
                  href={step.enrolment.provisioning_uri}
                >
                  Open in authenticator app
                </a>
              </div>
              <Input
                label="Authentication code"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6}"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                required
              />
              <Button
                type="submit"
                variant="primary"
                size="lg"
                disabled={isLoading}
                className="w-full"
              >
                {isLoading ? "Confirming..." : "Confirm and continue"}
              </Button>
            </form>
          )}

          {step.name === "recovery-codes" && (
            <div className="space-y-4">
              <p className="text-sm text-muted">
                Each code works once if you lose your phone. They will not be
                shown again, so store them somewhere safe now.
              </p>
              <ul
                aria-label="Recovery codes"
                className="grid grid-cols-2 gap-2 font-mono text-sm"
              >
                {step.codes.map((recovery) => (
                  <li
                    className="rounded-control border px-2 py-1"
                    key={recovery}
                  >
                    {recovery}
                  </li>
                ))}
              </ul>
              <Button
                variant="primary"
                size="lg"
                disabled={isLoading}
                className="w-full"
                onClick={() => void run(finish, "Could not load your account.")}
              >
                I have saved them, continue
              </Button>
            </div>
          )}

          {step.name === "recover" && (
            <form onSubmit={handleRecover} className="space-y-4">
              <Input
                label="Recovery code"
                autoComplete="off"
                value={recoveryCode}
                onChange={(e) => setRecoveryCode(e.target.value)}
                required
              />
              <Button
                type="submit"
                variant="primary"
                size="lg"
                disabled={isLoading}
                className="w-full"
              >
                {isLoading ? "Checking..." : "Sign in with recovery code"}
              </Button>
              <button
                type="button"
                className="text-sm underline"
                onClick={() => {
                  setError("");
                  setStep({ name: "code" });
                }}
              >
                Back to authenticator code
              </button>
            </form>
          )}
        </Card>
      </main>
    </div>
  );
}
