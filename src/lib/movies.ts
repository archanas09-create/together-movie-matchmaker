// The four questions and the matching rule. Movies themselves come from the database (src/lib/catalogue.ts).

export type Option = { id: string; label: string; hint?: string };

export const WHO_OPTIONS: Option[] = [
  { id: "solo", label: "Just me" },
  { id: "partner", label: "My partner" },
  { id: "friends", label: "Friends" },
  { id: "family", label: "Family" },
];

export const MOOD_OPTIONS: Option[] = [
  { id: "feelgood", label: "Feel-good" },
  { id: "laugh", label: "Make me laugh" },
  { id: "thrill", label: "Edge of my seat" },
  { id: "emotional", label: "A good cry" },
  { id: "think", label: "Something to think about" },
];

export const TIME_OPTIONS: Option[] = [
  { id: "short", label: "Under 2 hours" },
  { id: "medium", label: "Up to 2.5 hours" },
  { id: "long", label: "All evening" },
];

export const LANGUAGE_OPTIONS: Option[] = [
  { id: "any", label: "Any language" },
  { id: "hindi", label: "Hindi" },
  { id: "english", label: "English" },
  { id: "tamil", label: "Tamil" },
  { id: "telugu", label: "Telugu" },
  { id: "malayalam", label: "Malayalam" },
];

/** Longest runtime in minutes each time choice allows; null means no limit. */
export const TIME_LIMITS: Record<string, number | null> = {
  short: 120,
  medium: 150,
  long: null,
};

export type Movie = {
  id: string;
  title: string;
  year: number;
  runtime: number;
  language: string;
  who: string[];
  moods: string[];
  blurb: string;
  posterPath?: string | null;
};

export type Answers = { who: string; mood: string; time: string; lang: string };

export type Pick = { movie: Movie; score: number };

/**
 * Time and language are hard limits: a movie longer than the time allowed, or in
 * another language, is never suggested. Company and mood decide the order.
 */
export function recommend(answers: Answers, movies: Movie[]): Pick[] {
  const limit = TIME_LIMITS[answers.time] ?? null;
  return movies
    .filter((m) => limit === null || m.runtime <= limit)
    .filter((m) => answers.lang === "any" || m.language === answers.lang)
    .map((movie) => ({
      movie,
      score: (movie.who.includes(answers.who) ? 1 : 0) + (movie.moods.includes(answers.mood) ? 1 : 0),
    }))
    .filter((p) => p.score > 0)
    .sort((a, b) => b.score - a.score || a.movie.runtime - b.movie.runtime);
}

export function labelFor(options: Option[], id: string): string {
  return options.find((o) => o.id === id)?.label ?? id;
}

export function formatRuntime(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}
