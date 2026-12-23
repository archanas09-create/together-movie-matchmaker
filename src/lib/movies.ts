// Sample catalogue and the matching rule. The catalogue moves to the database once it is connected.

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
};

export const SAMPLE_MOVIES: Movie[] = [
  { id: "queen", title: "Queen", year: 2014, runtime: 146, language: "hindi", who: ["solo", "friends"], moods: ["feelgood", "laugh"], blurb: "A jilted bride takes her honeymoon alone and finds herself." },
  { id: "znmd", title: "Zindagi Na Milegi Dobara", year: 2011, runtime: 155, language: "hindi", who: ["friends"], moods: ["feelgood"], blurb: "Three friends, one road trip across Spain, a few overdue truths." },
  { id: "andhadhun", title: "Andhadhun", year: 2018, runtime: 139, language: "hindi", who: ["friends", "partner", "solo"], moods: ["thrill"], blurb: "A blind pianist witnesses something he should not have." },
  { id: "tzp", title: "Taare Zameen Par", year: 2007, runtime: 165, language: "hindi", who: ["family"], moods: ["emotional"], blurb: "A teacher sees what everyone else missed in a struggling child." },
  { id: "lunchbox", title: "The Lunchbox", year: 2013, runtime: 104, language: "hindi", who: ["partner", "solo"], moods: ["emotional", "think"], blurb: "A wrongly delivered lunch starts a quiet exchange of letters." },
  { id: "kahaani", title: "Kahaani", year: 2012, runtime: 122, language: "hindi", who: ["solo", "partner"], moods: ["thrill"], blurb: "A pregnant woman searches Kolkata for her missing husband." },
  { id: "paddington2", title: "Paddington 2", year: 2017, runtime: 103, language: "english", who: ["family"], moods: ["feelgood", "laugh"], blurb: "A very polite bear is framed for a theft he did not commit." },
  { id: "knivesout", title: "Knives Out", year: 2019, runtime: 130, language: "english", who: ["friends", "family", "partner"], moods: ["thrill", "laugh"], blurb: "A wealthy novelist dies and every relative has a motive." },
  { id: "beforesunrise", title: "Before Sunrise", year: 1995, runtime: 101, language: "english", who: ["partner", "solo"], moods: ["think", "emotional"], blurb: "Two strangers spend one night walking and talking in Vienna." },
  { id: "budapest", title: "The Grand Budapest Hotel", year: 2014, runtime: 99, language: "english", who: ["friends", "partner"], moods: ["laugh"], blurb: "A legendary concierge and his lobby boy in a stolen-painting caper." },
  { id: "arrival", title: "Arrival", year: 2016, runtime: 116, language: "english", who: ["solo", "partner"], moods: ["think"], blurb: "A linguist is asked to speak with visitors from elsewhere." },
  { id: "coco", title: "Coco", year: 2017, runtime: 105, language: "english", who: ["family"], moods: ["emotional", "feelgood"], blurb: "A boy who loves music crosses into the Land of the Dead." },
  { id: "drishyam", title: "Drishyam", year: 2013, runtime: 160, language: "malayalam", who: ["family", "friends"], moods: ["thrill"], blurb: "An ordinary man goes to extraordinary lengths to protect his family." },
  { id: "kumbalangi", title: "Kumbalangi Nights", year: 2019, runtime: 135, language: "malayalam", who: ["friends", "solo"], moods: ["emotional", "feelgood"], blurb: "Four bickering brothers slowly learn to become a family." },
  { id: "96", title: "96", year: 2018, runtime: 158, language: "tamil", who: ["partner", "solo"], moods: ["emotional"], blurb: "School sweethearts meet again at a reunion, twenty-two years on." },
  { id: "soorarai", title: "Soorarai Pottru", year: 2020, runtime: 153, language: "tamil", who: ["family", "solo"], moods: ["feelgood", "emotional"], blurb: "A village man dreams of an airline anyone can afford." },
  { id: "vikramvedha", title: "Vikram Vedha", year: 2017, runtime: 147, language: "tamil", who: ["friends"], moods: ["thrill", "think"], blurb: "A cop hunts a gangster who keeps answering with stories." },
  { id: "jersey", title: "Jersey", year: 2019, runtime: 157, language: "telugu", who: ["family", "partner"], moods: ["emotional"], blurb: "A failed cricketer returns to the game in his late thirties for his son." },
  { id: "enE", title: "Ee Nagaraniki Emaindi", year: 2018, runtime: 140, language: "telugu", who: ["friends"], moods: ["laugh"], blurb: "Four friends, one drunken plan, and a trip to Goa." },
  { id: "athreya", title: "Agent Sai Srinivasa Athreya", year: 2019, runtime: 148, language: "telugu", who: ["friends", "solo"], moods: ["thrill", "laugh"], blurb: "A small-town detective stumbles onto a case far bigger than him." },
];

export type Answers = { who: string; mood: string; time: string; lang: string };

export type Pick = { movie: Movie; score: number };

/**
 * Time and language are hard limits: a movie longer than the time allowed, or in
 * another language, is never suggested. Company and mood decide the order.
 */
export function recommend(answers: Answers, movies: Movie[] = SAMPLE_MOVIES): Pick[] {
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
