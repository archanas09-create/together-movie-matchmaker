// How a movie arriving from TMDB gets its "who" and "mood" tags: from its TMDB genres.

/** TMDB language code -> the language choice used in the questions. */
export const TMDB_LANGUAGES: Record<string, string> = {
  hi: "hindi",
  en: "english",
  ta: "tamil",
  te: "telugu",
  ml: "malayalam",
};

// TMDB genre ids: 28 Action, 12 Adventure, 16 Animation, 35 Comedy, 80 Crime, 99 Documentary,
// 18 Drama, 10751 Family, 14 Fantasy, 36 History, 27 Horror, 10402 Music, 9648 Mystery,
// 10749 Romance, 878 Science Fiction, 53 Thriller, 10752 War.
const WHO_BY_GENRE: Record<number, string[]> = {
  28: ["friends"],
  12: ["friends", "family"],
  16: ["family"],
  35: ["friends"],
  80: ["solo", "partner"],
  99: ["solo"],
  18: ["solo", "partner"],
  10751: ["family"],
  14: ["family", "friends"],
  36: ["solo"],
  27: ["friends"],
  10402: ["partner", "family"],
  9648: ["solo", "partner"],
  10749: ["partner"],
  878: ["solo", "friends"],
  53: ["solo", "partner", "friends"],
  10752: ["solo"],
};

const MOOD_BY_GENRE: Record<number, string[]> = {
  28: ["thrill"],
  12: ["feelgood"],
  16: ["feelgood"],
  35: ["laugh", "feelgood"],
  80: ["thrill"],
  99: ["think"],
  18: ["emotional"],
  10751: ["feelgood"],
  14: ["feelgood"],
  36: ["think"],
  27: ["thrill"],
  10402: ["feelgood"],
  9648: ["thrill", "think"],
  10749: ["emotional", "feelgood"],
  878: ["think"],
  53: ["thrill"],
  10752: ["think", "emotional"],
};

export function tagsForGenres(genreIds: number[]): { who: string[]; moods: string[] } {
  const who = new Set<string>();
  const moods = new Set<string>();
  for (const id of genreIds) {
    for (const w of WHO_BY_GENRE[id] ?? []) who.add(w);
    for (const m of MOOD_BY_GENRE[id] ?? []) moods.add(m);
  }
  // A horror or war film is never offered for family night, whatever else it is.
  if (genreIds.includes(27) || genreIds.includes(10752)) who.delete("family");
  return { who: [...who], moods: [...moods] };
}

/** First sentence of a TMDB overview, kept short enough for a card. */
export function shortBlurb(overview: string, max = 150): string {
  const text = overview.trim().replace(/\s+/g, " ");
  const first = text.match(/^.+?[.!?](?=\s|$)/)?.[0] ?? text;
  if (first.length <= max) return first;
  return `${first.slice(0, max - 1).replace(/\s+\S*$/, "")}…`;
}
