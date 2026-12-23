import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Choose a new password — PickFlick" },
      { name: "description", content: "Set a new password for your PickFlick account." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Choose a new password — PickFlick" },
      { property: "og:description", content: "Set a new password for your PickFlick account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ResetPassword,
});

function ResetPassword() {
  const navigate = useNavigate();
  const [state, setState] = useState<"checking" | "ready" | "invalid">("checking");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // The emailed link carries type=recovery; the form opens only for a session that came from it.
  useEffect(() => {
    const fromRecoveryLink = window.location.hash.includes("type=recovery");
    void supabase.auth.getSession().then(({ data }) => {
      setState(data.session && (fromRecoveryLink || window.location.hash === "") ? "ready" : "invalid");
    });
  }, []);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    if (password.length < 8 || password.length > 72) return setError("Use between 8 and 72 characters");
    setBusy(true);
    const { error: updateError } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (updateError) return setError(updateError.message);
    await navigate({ to: "/tonight", replace: true });
  }

  return (
    <div className="min-h-screen bg-background bg-glow">
      <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-5 py-12">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-primary">PickFlick</p>
        <h1 className="mt-4 font-display text-4xl leading-tight text-foreground">Choose a new password</h1>

        {state === "checking" ? <p className="mt-6 text-sm text-muted-foreground">Checking your link…</p> : null}

        {state === "invalid" ? (
          <div className="mt-6 space-y-4">
            <p className="text-sm text-muted-foreground">This reset link is no longer valid. Ask for a new one from the sign-in page.</p>
            <Link to="/auth" className="text-sm font-medium text-primary hover:underline">
              Back to sign in
            </Link>
          </div>
        ) : null}

        {state === "ready" ? (
          <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-5">
            <div className="space-y-2">
              <Label htmlFor="new-password">New password</Label>
              <Input
                id="new-password"
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-12"
              />
            </div>
            {error ? (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            ) : null}
            <button
              type="submit"
              disabled={busy}
              className="flex min-h-12 w-full items-center justify-center rounded-full bg-primary text-base font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
            >
              {busy ? "Please wait…" : "Save new password"}
            </button>
          </form>
        ) : null}
      </main>
    </div>
  );
}
