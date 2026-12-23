import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, type ErrorComponentProps } from "@tanstack/react-router";
import { useEffect } from "react";

import { MovieActions } from "@/components/movie-actions";
import { Poster } from "@/components/poster";
import { TrendingRow } from "@/components/trending-row";
import { supabase } from "@/integrations/supabase/client";
import { moviesQuery } from "@/lib/catalogue";

import {
  formatRuntime,
  labelFor,
  LANGUAGE_OPTIONS,
  MOOD_OPTIONS,
  recommend,
  TIME_OPTIONS,
  WHO_OPTIONS,
  type Option,
} from "@/lib/movies";

type PickSearch = { who?: string; mood?: string; time?: string; lang?: string };

const KEYS = ["who", "mood", "time", "lang"] as const;

export const Route = createFileRoute("/_authenticated/picks")({
  validateSearch: (search: Record<string, unknown>): PickSearch => {
    const out: PickSearch = {};
    for (const key of KEYS) {
      const value = search[key];
      if (typeof value === "string" && value) out[key] = value;
    }
    return out;
  },
  head: () => ({
    meta: [
      { title: "Your picks — PickFlick" },
      { name: "description", content: "Movies that fit who you're with, your mood, your time and your language." },
      { property: "og:title", content: "Your picks — PickFlick" },
      { property: "og:description", content: "Movies that fit who you're with, your mood, your time and your language." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(moviesQuery),
  errorComponent: ({ error }: ErrorComponentProps) => (
    <p className="mx-auto max-w-md px-5 pt-10 text-sm text-muted-foreground">
      The movies didn't load. {error instanceof Error ? error.message : ""}
    </p>
  ),
  notFoundComponent: () => <p className="mx-auto max-w-md px-5 pt-10 text-sm text-muted-foreground">Not found.</p>,
  component: Picks,
});

function known(options: Option[], id: string | undefined): string | null {
  return id && options.some((o) => o.id === id) ? id : null;
}

function Picks() {
  const search = Route.useSearch();
  const { user } = Route.useRouteContext();
  const { data: movies } = useSuspenseQuery(moviesQuery);
  const who = known(WHO_OPTIONS, search.who);
  const mood = known(MOOD_OPTIONS, search.mood);
  const time = known(TIME_OPTIONS, search.time);
  const lang = known(LANGUAGE_OPTIONS, search.lang);

  const complete = who && mood && time && lang;
  const picks = complete ? recommend({ who, mood, time, lang }, movies).slice(0, 8) : [];

  // Keep a record of what was suggested for these answers; repeats are ignored by the database.
  const suggested = picks.map((p) => `${p.movie.id}:${p.score}`).join(",");
  useEffect(() => {
    if (!who || !mood || !time || !lang || !suggested) return;
    const rows = suggested.split(",").map((entry) => {
      const [movieId = "", score = "0"] = entry.split(":");
      return { user_id: user.id, movie_id: movieId, who, mood, time_choice: time, language: lang, score: Number(score) };
    });
    void supabase
      .from("suggestions")
      .upsert(rows, { onConflict: "user_id,movie_id,who,mood,time_choice,language", ignoreDuplicates: true })
      .then(({ error }) => {
        if (error) console.error("Could not record suggestions", error.message);
      });
  }, [suggested, user.id, who, mood, time, lang]);

  return (
    <>
      <main className="mx-auto max-w-md px-5 pb-16 pt-8">
        <Link to="/tonight" className="text-sm font-medium text-primary hover:underline">
          ← Change my answers
        </Link>
        <h1 className="mt-5 font-display text-4xl leading-tight text-foreground">Tonight's picks</h1>

        {complete ? (
          <ul className="mt-4 flex flex-wrap gap-2" aria-label="Your answers">
            {[
              labelFor(WHO_OPTIONS, who),
              labelFor(MOOD_OPTIONS, mood),
              labelFor(TIME_OPTIONS, time),
              labelFor(LANGUAGE_OPTIONS, lang),
            ].map((label) => (
              <li key={label} className="rounded-full bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground">
                {label}
              </li>
            ))}
          </ul>
        ) : null}

        {picks.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-border bg-card p-6">
            <p className="font-display text-xl text-foreground">
              {complete ? "Nothing fits all four tonight." : "Answer the four questions first."}
            </p>
            <p className="mt-2 text-sm text-muted-foreground">
              {complete
                ? "Try allowing more time or picking Any language."
                : "It only takes a few seconds."}
            </p>
            <Link
              to="/tonight"
              className="mt-5 inline-flex min-h-11 items-center justify-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
            >
              Back to the questions
            </Link>
          </div>
        ) : (
          <ol className="mt-8 space-y-4">
            {picks.map(({ movie, score }, index) => (
              <li key={movie.id} className="grid grid-cols-[auto_minmax(0,1fr)] gap-4 rounded-2xl border border-border bg-card p-4">
                <Poster
                  path={movie.posterPath}
                  title={movie.title}
                  hue={(index * 47 + 20) % 360}
                  eager={index === 0}
                  className="w-20 shrink-0 self-start"
                />
                <div className="min-w-0">
                  {score === 2 ? (
                    <p className="text-xs font-semibold uppercase tracking-wider text-primary">Great match</p>
                  ) : null}
                  <h2 className="font-display text-xl leading-snug text-foreground">{movie.title}</h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {movie.year} · {formatRuntime(movie.runtime)} · {labelFor(LANGUAGE_OPTIONS, movie.language)}
                  </p>
                  <p className="mt-2 text-sm text-muted-foreground">{movie.blurb}</p>
                  <MovieActions movieId={movie.id} title={movie.title} userId={user.id} />
                </div>
              </li>
            ))}
          </ol>
        )}

        <TrendingRow />
      </main>
    </>
  );
}
