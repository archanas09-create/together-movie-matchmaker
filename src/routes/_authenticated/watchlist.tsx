import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, type ErrorComponentProps } from "@tanstack/react-router";
import { toast } from "sonner";

import { Poster } from "@/components/poster";
import { supabase } from "@/integrations/supabase/client";
import { watchlistQuery } from "@/lib/catalogue";
import { formatRuntime, labelFor, LANGUAGE_OPTIONS } from "@/lib/movies";

export const Route = createFileRoute("/_authenticated/watchlist")({
  loader: ({ context }) => context.queryClient.ensureQueryData(watchlistQuery),
  head: () => ({
    meta: [
      { title: "Your watchlist — PickFlick" },
      { name: "description", content: "Movies you saved to watch later." },
      { property: "og:title", content: "Your watchlist — PickFlick" },
      { property: "og:description", content: "Movies you saved to watch later." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  errorComponent: ({ error }: ErrorComponentProps) => (
    <p className="mx-auto max-w-md px-5 pt-10 text-sm text-muted-foreground">
      Your watchlist didn't load. {error instanceof Error ? error.message : ""}
    </p>
  ),
  notFoundComponent: () => (
    <p className="mx-auto max-w-md px-5 pt-10 text-sm text-muted-foreground">Not found.</p>
  ),
  component: Watchlist,
});

function Watchlist() {
  const { user } = Route.useRouteContext();
  const queryClient = useQueryClient();
  const { data: entries } = useSuspenseQuery(watchlistQuery);

  const update = useMutation({
    mutationFn: async (input: { movieId: string; watched?: boolean; remove?: boolean }) => {
      const query = input.remove
        ? supabase.from("watchlist").delete().eq("user_id", user.id).eq("movie_id", input.movieId)
        : supabase
            .from("watchlist")
            .update({ watched: input.watched ?? false })
            .eq("user_id", user.id)
            .eq("movie_id", input.movieId);
      const { error } = await query;
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: watchlistQuery.queryKey }),
    onError: () => toast.error("Couldn't update your watchlist. Please try again."),
  });

  return (
    <main className="mx-auto max-w-md px-5 pb-16 pt-8">
      <h1 className="font-display text-4xl leading-tight text-foreground">Your watchlist</h1>
      {entries.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-border bg-card p-6">
          <p className="font-display text-xl text-foreground">Nothing saved yet.</p>
          <p className="mt-2 text-sm text-muted-foreground">
            Save a movie from your picks and it will wait for you here.
          </p>
          <Link
            to="/tonight"
            className="mt-5 inline-flex min-h-11 items-center justify-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
          >
            Find a movie
          </Link>
        </div>
      ) : (
        <ul className="mt-8 space-y-4">
          {entries.map((entry) => (
            <li
              key={entry.movieId}
              className="grid grid-cols-[auto_minmax(0,1fr)] gap-4 rounded-2xl border border-border bg-card p-4"
            >
              <Poster
                path={entry.posterPath}
                title={entry.title}
                className="w-20 shrink-0 self-start"
              />
              <div className="min-w-0">
                <h2 className="font-display text-xl leading-snug text-foreground">{entry.title}</h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  {entry.year} · {formatRuntime(entry.runtime)} ·{" "}
                  {labelFor(LANGUAGE_OPTIONS, entry.language)}
                  {entry.watched ? " · Watched" : ""}
                </p>
                <p className="mt-2 text-sm text-muted-foreground">{entry.blurb}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={update.isPending}
                    onClick={() =>
                      update.mutate({ movieId: entry.movieId, watched: !entry.watched })
                    }
                    className="min-h-10 rounded-full border border-border bg-background px-3 text-xs font-medium text-foreground hover:bg-accent disabled:opacity-60"
                  >
                    {entry.watched ? "Mark as not watched" : "Mark as watched"}
                  </button>
                  <button
                    type="button"
                    disabled={update.isPending}
                    aria-label={`Remove ${entry.title}`}
                    onClick={() => update.mutate({ movieId: entry.movieId, remove: true })}
                    className="min-h-10 rounded-full border border-border bg-background px-3 text-xs font-medium text-muted-foreground hover:bg-accent disabled:opacity-60"
                  >
                    Remove
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
