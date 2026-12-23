import { describe, expect, it } from "vitest";

import { recommend, type Movie } from "@/lib/movies";

const movies: Movie[] = [
  { id: "a", title: "Short Hindi", year: 2020, runtime: 100, language: "hindi", who: ["family"], moods: ["laugh"], blurb: "" },
  { id: "b", title: "Long Hindi", year: 2020, runtime: 160, language: "hindi", who: ["family"], moods: ["laugh"], blurb: "" },
  { id: "c", title: "Short English", year: 2020, runtime: 95, language: "english", who: ["family"], moods: ["thrill"], blurb: "" },
  { id: "d", title: "Unrelated", year: 2020, runtime: 90, language: "hindi", who: ["solo"], moods: ["think"], blurb: "" },
];

const ids = (picks: ReturnType<typeof recommend>) => picks.map((p) => p.movie.id);

describe("recommend", () => {
  it("never suggests a movie longer than the time available", () => {
    expect(ids(recommend({ who: "family", mood: "laugh", time: "short", lang: "any" }, movies))).not.toContain("b");
    expect(ids(recommend({ who: "family", mood: "laugh", time: "long", lang: "any" }, movies))).toContain("b");
  });

  it("only suggests movies in the chosen language", () => {
    expect(ids(recommend({ who: "family", mood: "laugh", time: "long", lang: "english" }, movies))).toEqual(["c"]);
  });

  it("puts movies matching both company and mood first and drops ones matching neither", () => {
    expect(ids(recommend({ who: "family", mood: "laugh", time: "short", lang: "any" }, movies))).toEqual(["a", "c"]);
  });
});
