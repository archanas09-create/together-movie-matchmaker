import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "PickFlick — find something to watch tonight" },
      { name: "description", content: "Answer four quick questions and get movie picks that fit your company, mood, time and language." },
      { property: "og:title", content: "PickFlick — find something to watch tonight" },
      { property: "og:description", content: "Answer four quick questions and get movie picks that fit your company, mood, time and language." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <div className="min-h-screen bg-background bg-glow">
      <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-5 py-12">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-primary">PickFlick</p>
        <h1 className="mt-4 font-display text-5xl leading-tight text-foreground">Stop scrolling. Start watching.</h1>
        <p className="mt-4 text-base text-muted-foreground">
          Tell us who you're with, your mood, how long you have and which language. We'll hand you a short list that
          fits, and keep your watchlist for later.
        </p>
        <Link
          to="/tonight"
          className="mt-8 flex min-h-12 w-full items-center justify-center rounded-full bg-primary text-base font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring"
        >
          Find tonight's movie
        </Link>
        <p className="mt-3 text-center text-sm text-muted-foreground">You'll be asked to sign in with your email first.</p>
      </main>
    </div>
  );
}
