import { describe, expect, it } from "vitest";

import { shortBlurb, tagsForGenres } from "@/lib/tmdb-tags";

describe("tags for movies arriving from TMDB", () => {
  it("tags a comedy for friends and for laughing", () => {
    const tags = tagsForGenres([35]);
    expect(tags.who).toContain("friends");
    expect(tags.moods).toContain("laugh");
  });

  it("never offers a horror film for family night", () => {
    expect(tagsForGenres([27, 10751]).who).not.toContain("family");
  });

  it("gives no tags to a movie with no recognised genre, so it is not added", () => {
    expect(tagsForGenres([10770])).toEqual({ who: [], moods: [] });
  });

  it("keeps only the first sentence of the description", () => {
    expect(shortBlurb("A cop hunts a gangster. Then things get odd.")).toBe("A cop hunts a gangster.");
  });
});
