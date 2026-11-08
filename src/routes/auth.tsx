import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { AlertTriangle, ArrowLeft, Eye, EyeOff, Loader2, MailCheck } from "lucide-react";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";

import { useAuth } from "@/components/auth/AuthProvider";
import { Panel } from "@/components/common/Panel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { safeRedirect } from "@/lib/account";

type Mode = "signin" | "signup";

export const Route = createFileRoute("/auth")({
  validateSearch: (search: Record<string, unknown>): { mode?: Mode | undefined; redirect?: string | undefined } => ({
    mode: search["mode"] === "signup" ? "signup" : search["mode"] === "signin" ? "signin" : undefined,
    redirect: typeof search["redirect"] === "string" ? search["redirect"] : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Sign in — REXCAPTION" },
      { name: "description", content: "Sign in or create your REXCAPTION account to caption videos and audio." },
      { property: "og:title", content: "Sign in — REXCAPTION" },
      { property: "og:description", content: "Create a free REXCAPTION account with 15 free video captions." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AuthPage,
});

const REDIRECT_KEY = "rexcaption-after-sign-in";
/**
 * The standard sign-up email contains a secure verification link only. Branded sign-up
 * emails (which need the site's own email domain) can also show a 6-digit code; turn this
 * on once that email includes the code.
 */
const VERIFICATION_CODE_IN_EMAIL = false;
const CODE_LENGTH = 6;
/** Where the verification link returns to. The site's main address is always allowed. */
const EMAIL_REDIRECT = () => window.location.origin;
const RESEND_SECONDS = 60;

function friendlyError(err: { code?: string | undefined; message?: string | undefined } | null | undefined): string {
  switch (err?.code) {
    case "invalid_credentials":
      return "That email and password don't match. Check them and try again.";
    case "user_already_exists":
    case "email_exists":
      return "An account with this email already exists. Sign in instead.";
    case "weak_password":
      return err.message || "Please choose a stronger password.";
    case "over_email_send_rate_limit":
    case "over_request_rate_limit":
      return "Too many attempts. Please wait a few minutes and try again.";
    case "otp_expired":
      return "That code is wrong or has expired. Check the latest email, or send a new code.";
    case "validation_failed":
      return "Please enter a valid email address.";
    default:
      return err?.message || "Something went wrong. Please try again.";
  }
}

function AuthPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const { user, ready } = useAuth();
  const [mode, setMode] = useState<Mode>(search.mode ?? "signin");
  const [verifyEmail, setVerifyEmail] = useState<{ email: string; justSent: boolean } | null>(null);
  const [lastEmail, setLastEmail] = useState("");

  // Remember where to go after sign-in (also survives the Google redirect).
  useEffect(() => {
    if (search.redirect) sessionStorage.setItem(REDIRECT_KEY, safeRedirect(search.redirect));
  }, [search.redirect]);

  // Once signed in and verified, continue to the intended page.
  useEffect(() => {
    if (!ready || !user || verifyEmail) return;
    if (!user.email_confirmed_at) return;
    const target = safeRedirect(search.redirect ?? sessionStorage.getItem(REDIRECT_KEY));
    sessionStorage.removeItem(REDIRECT_KEY);
    void navigate({ to: target, replace: true });
  }, [ready, user, verifyEmail, search.redirect, navigate]);

  return (
    <div className="mx-auto flex max-w-md flex-col gap-6 px-4 py-12 sm:py-16">
      <div className="space-y-2 text-center">
        <h1 className="font-display text-4xl text-foreground sm:text-5xl">
          {verifyEmail ? "Check your email" : mode === "signup" ? "Create your account" : "Welcome back"}
        </h1>
        <p className="text-sm text-muted-foreground">
          {verifyEmail
            ? VERIFICATION_CODE_IN_EMAIL
              ? "Enter the code we sent to finish verifying your account."
              : "Click the link we emailed you to verify your account."
            : "Verified accounts get 15 free video captions."}
        </p>
      </div>

      <Panel>
        {verifyEmail ? (
          <VerifyStep
            email={verifyEmail.email}
            justSent={verifyEmail.justSent}
            onBack={() => setVerifyEmail(null)}
            onVerified={() => {
              setLastEmail(verifyEmail.email);
              setMode("signin");
              setVerifyEmail(null);
            }}
          />
        ) : (
          <div className="space-y-6">
            <Tabs value={mode} onValueChange={(v) => setMode(v as Mode)}>
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="signin">Sign in</TabsTrigger>
                <TabsTrigger value="signup">Create account</TabsTrigger>
              </TabsList>
            </Tabs>
            <GoogleButton />
            <div className="flex items-center gap-3 text-xs uppercase tracking-wider text-muted-foreground">
              <span className="h-px flex-1 bg-border" />
              or with email
              <span className="h-px flex-1 bg-border" />
            </div>
            {mode === "signin" ? (
              <SignInForm key={lastEmail} initialEmail={lastEmail} onNeedsVerification={(email) => setVerifyEmail({ email, justSent: false })} />
            ) : (
              <SignUpForm onCodeSent={(email) => setVerifyEmail({ email, justSent: true })} onSwitchToSignIn={() => setMode("signin")} />
            )}
          </div>
        )}
      </Panel>

      <p className="text-center text-xs text-muted-foreground">
        <Link to="/" className="inline-flex items-center gap-1 hover:text-gold">
          <ArrowLeft className="size-3" /> Back to home
        </Link>
      </p>
    </div>
  );
}

function ErrorNote({ children }: { children: ReactNode }) {
  return (
    <div role="alert" className="flex items-start gap-2 rounded-lg border border-destructive/50 bg-destructive/10 px-3 py-2 text-sm text-foreground">
      <AlertTriangle className="mt-0.5 size-4 shrink-0 text-destructive" />
      <p>{children}</p>
    </div>
  );
}

function GoogleButton() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const signIn = async () => {
    setBusy(true);
    setError(null);
    const result = await lovable.auth.signInWithOAuth("google", { redirect_uri: `${window.location.origin}/auth` });
    if (result.error) {
      setError("Google sign-in didn't finish. Please try again.");
      setBusy(false);
      return;
    }
    if (result.redirected) return;
    setBusy(false);
  };

  return (
    <div className="space-y-2">
      <Button type="button" variant="subtle" size="lg" className="w-full" onClick={signIn} disabled={busy}>
        {busy ? <Loader2 className="animate-spin" /> : <GoogleMark />}
        Continue with Google
      </Button>
      {error && <ErrorNote>{error}</ErrorNote>}
    </div>
  );
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" aria-hidden="true">
      <path fill="currentColor" d="M21.35 11.1H12v2.98h5.35c-.23 1.4-1.67 4.1-5.35 4.1-3.22 0-5.85-2.67-5.85-5.96S8.78 6.26 12 6.26c1.83 0 3.06.78 3.76 1.45l2.57-2.47C16.7 3.72 14.56 2.8 12 2.8 6.93 2.8 2.8 6.93 2.8 12s4.13 9.2 9.2 9.2c5.31 0 8.83-3.73 8.83-8.99 0-.6-.07-1.06-.15-1.51z" />
    </svg>
  );
}

function PasswordField({
  id,
  value,
  onChange,
  autoComplete,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  autoComplete: string;
}) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Input
        id={id}
        type={show ? "text" : "password"}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete={autoComplete}
        required
        minLength={8}
        className="pr-10"
      />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        className="absolute inset-y-0 right-0 grid w-10 place-items-center text-muted-foreground hover:text-foreground"
        aria-label={show ? "Hide password" : "Show password"}
      >
        {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </div>
  );
}

function SignInForm({ initialEmail, onNeedsVerification }: { initialEmail: string; onNeedsVerification: (email: string) => void }) {
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error: err } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (err) {
      if (err.code === "email_not_confirmed") {
        onNeedsVerification(email.trim());
        return;
      }
      setError(friendlyError(err));
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="signin-email">Email</Label>
        <Input id="signin-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
      </div>
      <div className="space-y-2">
        <Label htmlFor="signin-password">Password</Label>
        <PasswordField id="signin-password" value={password} onChange={setPassword} autoComplete="current-password" />
      </div>
      {error && <ErrorNote>{error}</ErrorNote>}
      <Button type="submit" variant="gold" size="lg" className="w-full" disabled={busy}>
        {busy && <Loader2 className="animate-spin" />}
        Sign in
      </Button>
    </form>
  );
}

function SignUpForm({ onCodeSent, onSwitchToSignIn }: { onCodeSent: (email: string) => void; onSwitchToSignIn: () => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [exists, setExists] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setExists(false);
    if (password.length < 8) return setError("Use at least 8 characters for your password.");
    if (password !== confirm) return setError("The two passwords don't match.");
    setBusy(true);
    const { data, error: err } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { emailRedirectTo: EMAIL_REDIRECT() },
    });
    setBusy(false);
    if (err) {
      if (err.code === "user_already_exists" || err.code === "email_exists") setExists(true);
      return setError(friendlyError(err));
    }
    // An already-registered, verified email comes back with no identities and no email is sent.
    if (data.user && (data.user.identities?.length ?? 0) === 0) {
      setExists(true);
      return setError("An account with this email already exists. Sign in instead.");
    }
    onCodeSent(email.trim());
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="signup-email">Email</Label>
        <Input id="signup-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
      </div>
      <div className="space-y-2">
        <Label htmlFor="signup-password">Password</Label>
        <PasswordField id="signup-password" value={password} onChange={setPassword} autoComplete="new-password" />
        <p className="text-xs text-muted-foreground">At least 8 characters.</p>
      </div>
      <div className="space-y-2">
        <Label htmlFor="signup-confirm">Confirm password</Label>
        <PasswordField id="signup-confirm" value={confirm} onChange={setConfirm} autoComplete="new-password" />
      </div>
      {error && <ErrorNote>{error}</ErrorNote>}
      {exists && (
        <Button type="button" variant="goldOutline" className="w-full" onClick={onSwitchToSignIn}>
          Go to sign in
        </Button>
      )}
      <Button type="submit" variant="gold" size="lg" className="w-full" disabled={busy}>
        {busy && <Loader2 className="animate-spin" />}
        Create account
      </Button>
    </form>
  );
}

function VerifyStep({
  email,
  justSent,
  onBack,
  onVerified,
}: {
  email: string;
  justSent: boolean;
  onBack: () => void;
  onVerified: () => void;
}) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(justSent ? RESEND_SECONDS : 0);
  const what = VERIFICATION_CODE_IN_EMAIL ? "code" : "link";

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const verify = async (token: string) => {
    if (token.length !== CODE_LENGTH) return;
    setBusy(true);
    setError(null);
    const { error: err } = await supabase.auth.verifyOtp({ email, token, type: "signup" });
    setBusy(false);
    if (err) {
      setCode("");
      return setError(friendlyError({ ...err, code: err.code === "otp_expired" || err.status === 403 ? "otp_expired" : err.code }));
    }
    onVerified();
  };

  const resend = async () => {
    setError(null);
    setNotice(null);
    const { error: err } = await supabase.auth.resend({
      type: "signup",
      email,
      options: { emailRedirectTo: EMAIL_REDIRECT() },
    });
    if (err) return setError(friendlyError(err));
    setCooldown(RESEND_SECONDS);
    setNotice(`A new verification ${what} is on its way. Use the newest email.`);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-3 rounded-xl border border-gold/25 bg-gold/5 px-4 py-3 text-sm text-muted-foreground">
        <MailCheck className="mt-0.5 size-4 shrink-0 text-gold" />
        <p>
          {VERIFICATION_CODE_IN_EMAIL ? (
            <>
              We sent a {CODE_LENGTH}-digit code to <span className="font-medium text-foreground">{email}</span>.
            </>
          ) : (
            <>
              We sent a verification link to <span className="font-medium text-foreground">{email}</span>. Open the email
              titled "Confirm your signup" and click the link to verify your account. The link works once.
            </>
          )}{" "}
          It can take a minute to arrive. Check your spam folder too.
        </p>
      </div>

      {VERIFICATION_CODE_IN_EMAIL && (
        <div className="space-y-3">
          <Label htmlFor="verify-code" className="text-xs uppercase tracking-wider text-muted-foreground">
            Verification code
          </Label>
          <InputOTP
            id="verify-code"
            maxLength={CODE_LENGTH}
            value={code}
            onChange={(v) => {
              const digits = v.replace(/\D/g, "");
              setCode(digits);
              if (digits.length === CODE_LENGTH) void verify(digits);
            }}
            inputMode="numeric"
            autoComplete="one-time-code"
            disabled={busy}
            aria-label="6-digit verification code"
            containerClassName="justify-center"
          >
            <InputOTPGroup>
              {Array.from({ length: CODE_LENGTH }, (_, i) => (
                <InputOTPSlot key={i} index={i} className="h-12 w-11 text-lg" />
              ))}
            </InputOTPGroup>
          </InputOTP>
        </div>
      )}

      {error && <ErrorNote>{error}</ErrorNote>}
      {notice && (
        <p role="status" className="text-sm text-success">
          {notice}
        </p>
      )}

      {VERIFICATION_CODE_IN_EMAIL ? (
        <Button variant="gold" size="lg" className="w-full" disabled={busy || code.length !== CODE_LENGTH} onClick={() => void verify(code)}>
          {busy && <Loader2 className="animate-spin" />}
          Verify email
        </Button>
      ) : (
        <Button variant="gold" size="lg" className="w-full" onClick={onVerified}>
          I've verified — sign in
        </Button>
      )}

      <div className="flex items-center justify-between text-sm">
        <button type="button" onClick={onBack} className="text-muted-foreground hover:text-foreground">
          Use a different email
        </button>
        <button
          type="button"
          onClick={resend}
          disabled={cooldown > 0}
          className="text-gold hover:underline disabled:cursor-not-allowed disabled:text-muted-foreground disabled:no-underline"
        >
          {cooldown > 0 ? `Send a new ${what} in ${cooldown}s` : `Send a new ${what}`}
        </button>
      </div>
    </div>
  );
}
