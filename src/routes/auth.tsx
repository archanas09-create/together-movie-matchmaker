import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { z } from "zod";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in — PickFlick" },
      { name: "description", content: "Sign in or create a PickFlick account with your email." },
      { property: "og:title", content: "Sign in — PickFlick" },
      { property: "og:description", content: "Sign in or create a PickFlick account with your email." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuthPage,
});

type Mode = "signin" | "signup" | "forgot";

const emailSchema = z.string().trim().email("Enter a valid email address").max(255);
const passwordSchema = z.string().min(8, "Use at least 8 characters").max(72, "Use at most 72 characters");
const nameSchema = z.string().trim().min(1, "Tell us your name").max(80, "Keep your name under 80 characters");

const COPY: Record<Mode, { title: string; submit: string }> = {
  signin: { title: "Welcome back", submit: "Sign in" },
  signup: { title: "Create your account", submit: "Create account" },
  forgot: { title: "Reset your password", submit: "Send reset link" },
};

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Someone already signed in has no use for this page.
  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      if (data.session) void navigate({ to: "/tonight", replace: true });
    });
  }, [navigate]);

  function switchMode(next: Mode) {
    setMode(next);
    setError(null);
    setNotice(null);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setNotice(null);

    const parsedEmail = emailSchema.safeParse(email);
    if (!parsedEmail.success) return setError(parsedEmail.error.issues[0]?.message ?? "Check your email");
    if (mode !== "forgot") {
      const parsedPassword = passwordSchema.safeParse(password);
      if (!parsedPassword.success) return setError(parsedPassword.error.issues[0]?.message ?? "Check your password");
    }
    let displayName = "";
    if (mode === "signup") {
      const parsedName = nameSchema.safeParse(name);
      if (!parsedName.success) return setError(parsedName.error.issues[0]?.message ?? "Check your name");
      displayName = parsedName.data;
    }

    setBusy(true);
    try {
      if (mode === "signin") {
        const { error: signInError } = await supabase.auth.signInWithPassword({ email: parsedEmail.data, password });
        if (signInError) {
          return setError(
            /confirm/i.test(signInError.message)
              ? "Please confirm your email first. Check your inbox for the link."
              : "That email and password don't match. Please try again.",
          );
        }
        await navigate({ to: "/tonight" });
      } else if (mode === "signup") {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: parsedEmail.data,
          password,
          options: { emailRedirectTo: window.location.origin, data: { display_name: displayName } },
        });
        if (signUpError) return setError(signUpError.message);
        if (data.session) await navigate({ to: "/tonight" });
        else setNotice("Check your email and open the confirmation link, then sign in here.");
      } else {
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(parsedEmail.data, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (resetError) return setError(resetError.message);
        setNotice("If that email has an account, a reset link is on its way.");
      }
    } finally {
      setBusy(false);
    }
  }

  const copy = COPY[mode];

  return (
    <div className="min-h-screen bg-background bg-glow">
      <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-5 py-12">
        <Link to="/" className="text-sm font-semibold uppercase tracking-[0.2em] text-primary">
          PickFlick
        </Link>
        <h1 className="mt-4 font-display text-4xl leading-tight text-foreground">{copy.title}</h1>

        <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-5">
          {mode === "signup" ? (
            <div className="space-y-2">
              <Label htmlFor="name">Your name</Label>
              <Input id="name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className="h-12" />
            </div>
          ) : null}
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-12"
            />
          </div>
          {mode !== "forgot" ? (
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-12"
              />
            </div>
          ) : null}

          {error ? (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          ) : null}
          {notice ? (
            <p role="status" className="rounded-xl border border-border bg-card p-3 text-sm text-foreground">
              {notice}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={busy}
            className="flex min-h-12 w-full items-center justify-center rounded-full bg-primary text-base font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring disabled:opacity-60"
          >
            {busy ? "Please wait…" : copy.submit}
          </button>
        </form>

        <div className="mt-6 flex flex-col items-start gap-3 text-sm">
          {mode === "signin" ? (
            <>
              <button type="button" onClick={() => switchMode("signup")} className="font-medium text-primary hover:underline">
                New here? Create an account
              </button>
              <button type="button" onClick={() => switchMode("forgot")} className="text-muted-foreground hover:text-foreground">
                Forgot your password?
              </button>
            </>
          ) : (
            <button type="button" onClick={() => switchMode("signin")} className="font-medium text-primary hover:underline">
              Back to sign in
            </button>
          )}
        </div>
      </main>
    </div>
  );
}
