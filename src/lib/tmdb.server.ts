import { supabaseAdmin } from "@/integrations/supabase/client.server";

import { shortBlurb, tagsForGenres, TMDB_LANGUAGES } from "./tmdb-tags";

const GATEWAY_URL = "https://connector-gateway.lovable.dev/udc_tmdb";
const NEW_PER_LANGUAGE = 3;
const DAY_MS = 24 * 60 * 60 * 1000;

async function tmdb<T>(path: string, params: Record<string, string> = {}): Promise<T> {
  const lovableKey = process.env["LOVABLE_API_KEY"];
  const tmdbKey = process.env["UDC_TMDB_API_KEY"];
  if (!lovableKey || !tmdbKey) throw new Error("TMDB is not connected");
  const query = new URLSearchParams(params).toString();
  const response = await fetch(`${GATEWAY_URL}${path}${query ? `?${query}` : ""}`, {
    headers: { Authorization: `Bearer ${lovableKey}`, "X-Connection-Api-Key": tmdbKey, Accept: "application/json" },
  });
  if (!response.ok) {
    const body = await response.text();
    console.error(`TMDB request failed [${response.status}]: ${body}`);
    throw new Error(`TMDB request failed [${response.status}]: ${body}`);
  }
  return (await response.json()) as T;
}

type TmdbListMovie = {
  id: number;
  title: string;
  overview: string;
  poster_path: string | null;
  release_date?: string;
  original_language: string;
  genre_ids: number[];
  adult?: boolean;
};

export type TrendingMovie = { tmdbId: number; title: string; year: string; posterPath: string };

export async function fetchTrending(): Promise<TrendingMovie[]> {
  const data = await tmdb<{ results: TmdbListMovie[] }>("/3/trending/movie/week");
  return data.results
    .filter((m) => !m.adult)
    .flatMap((m) =>
      m.poster_path
        ? [{ tmdbId: m.id, title: m.title, year: (m.release_date ?? "").slice(0, 4), posterPath: m.poster_path }]
        : [],
    )
    .slice(0, 12);
}

/**
 * Adds a few recent, well-liked movies per language from TMDB. Runs at most once a day:
 * the first caller after 24 hours claims the run in the database, everyone else returns at once.
 */
export async function syncNewMovies(): Promise<{ added: number }> {
  const now = new Date();
  const claim = await supabaseAdmin
    .from("catalogue_sync")
    .update({ last_synced_at: now.toISOString() })
    .lt("last_synced_at", new Date(now.getTime() - DAY_MS).toISOString())
    .select("id");
  if (claim.error) throw new Error(claim.error.message);
  if (claim.data.length === 0) return { added: 0 };

  const today = now.toISOString().slice(0, 10);
  const since = new Date(now.getTime() - 180 * DAY_MS).toISOString().slice(0, 10);
  // Five requests at once, under the limit of six.
  const lists = await Promise.all(
    Object.keys(TMDB_LANGUAGES).map((code) =>
      tmdb<{ results: TmdbListMovie[] }>("/3/discover/movie", {
        with_original_language: code,
        sort_by: "popularity.desc",
        "primary_release_date.gte": since,
        "primary_release_date.lte": today,
        "vote_count.gte": "20",
        "vote_average.gte": "6",
        include_adult: "false",
      }),
    ),
  );

  const usable = lists.map((list) =>
    list.results.filter((m) => {
      const tags = tagsForGenres(m.genre_ids);
      return m.poster_path && m.overview && m.release_date && tags.who.length > 0 && tags.moods.length > 0;
    }),
  );
  const ids = usable.flat().map((m) => m.id);
  if (ids.length === 0) return { added: 0 };

  const existing = await supabaseAdmin.from("movies").select("tmdb_id").in("tmdb_id", ids);
  if (existing.error) throw new Error(existing.error.message);
  const have = new Set(existing.data.map((r) => r.tmdb_id));
  const candidates = usable.flatMap((list) => list.filter((m) => !have.has(m.id)).slice(0, NEW_PER_LANGUAGE));

  const rows: {
    slug: string;
    tmdb_id: number;
    title: string;
    year: number;
    runtime_minutes: number;
    language: string;
    blurb: string;
    poster_path: string;
  }[] = [];
  const genresById = new Map<number, number[]>();
  for (let i = 0; i < candidates.length; i += 5) {
    const details = await Promise.all(
      candidates.slice(i, i + 5).map((m) => tmdb<{ runtime: number | null }>(`/3/movie/${m.id}`)),
    );
    candidates.slice(i, i + 5).forEach((m, index) => {
      const runtime = details[index]?.runtime ?? 0;
      const language = TMDB_LANGUAGES[m.original_language];
      // No running time yet means the time question could not be answered for it.
      if (!runtime || !language || !m.poster_path) return;
      genresById.set(m.id, m.genre_ids);
      rows.push({
        slug: `tmdb-${m.id}`,
        tmdb_id: m.id,
        title: m.title,
        year: Number((m.release_date ?? "").slice(0, 4)),
        runtime_minutes: runtime,
        language,
        blurb: shortBlurb(m.overview),
        poster_path: m.poster_path,
      });
    });
  }
  if (rows.length === 0) return { added: 0 };

  const inserted = await supabaseAdmin
    .from("movies")
    .upsert(rows, { onConflict: "tmdb_id", ignoreDuplicates: true })
    .select("id, tmdb_id");
  if (inserted.error) throw new Error(inserted.error.message);

  const tags = await supabaseAdmin.from("context_tags").select("id, kind, slug");
  if (tags.error) throw new Error(tags.error.message);
  const tagId = new Map(tags.data.map((t) => [`${t.kind}:${t.slug}`, t.id]));
  const links = inserted.data.flatMap((movie) => {
    const { who, moods } = tagsForGenres(genresById.get(movie.tmdb_id ?? 0) ?? []);
    return [...who.map((s) => `who:${s}`), ...moods.map((s) => `mood:${s}`)].flatMap((key) => {
      const id = tagId.get(key);
      return id ? [{ movie_id: movie.id, tag_id: id }] : [];
    });
  });
  if (links.length > 0) {
    const linked = await supabaseAdmin.from("movie_tags").upsert(links, { ignoreDuplicates: true });
    if (linked.error) throw new Error(linked.error.message);
  }
  return { added: inserted.data.length };
}
