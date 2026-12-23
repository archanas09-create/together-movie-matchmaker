import { queryOptions } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import type { Movie } from "@/lib/movies";

export const moviesQuery = queryOptions({
  queryKey: ["movies"],
  staleTime: 5 * 60 * 1000,
  queryFn: async (): Promise<Movie[]> => {
    const { data, error } = await supabase
      .from("movies")
      .select("id, title, year, runtime_minutes, language, blurb, poster_path, movie_tags(context_tags(kind, slug))")
      .order("title");
    if (error) throw error;
    return data.map((m) => {
      const tags = m.movie_tags.flatMap((mt) => (mt.context_tags ? [mt.context_tags] : []));
      return {
        id: m.id,
        title: m.title,
        year: m.year,
        runtime: m.runtime_minutes,
        language: m.language,
        blurb: m.blurb,
        posterPath: m.poster_path,
        who: tags.filter((t) => t.kind === "who").map((t) => t.slug),
        moods: tags.filter((t) => t.kind === "mood").map((t) => t.slug),
      };
    });
  },
});

/** The signed-in person's votes, as movie id -> 1 or -1. Row-level security limits rows to them. */
export const votesQuery = queryOptions({
  queryKey: ["votes"],
  queryFn: async (): Promise<Record<string, number>> => {
    const { data, error } = await supabase.from("votes").select("movie_id, value");
    if (error) throw error;
    return Object.fromEntries(data.map((v) => [v.movie_id, v.value]));
  },
});

export type WatchlistEntry = {
  movieId: string;
  watched: boolean;
  title: string;
  year: number;
  runtime: number;
  language: string;
  blurb: string;
  posterPath: string | null;
};

export const watchlistQuery = queryOptions({
  queryKey: ["watchlist"],
  queryFn: async (): Promise<WatchlistEntry[]> => {
    const { data, error } = await supabase
      .from("watchlist")
      .select("movie_id, watched, created_at, movies(title, year, runtime_minutes, language, blurb, poster_path)")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return data.flatMap((row) =>
      row.movies
        ? [
            {
              movieId: row.movie_id,
              watched: row.watched,
              title: row.movies.title,
              year: row.movies.year,
              runtime: row.movies.runtime_minutes,
              language: row.movies.language,
              blurb: row.movies.blurb,
              posterPath: row.movies.poster_path,
            },
          ]
        : [],
    );
  },
});
