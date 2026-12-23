import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";

import { Poster } from "@/components/poster";
import { getTrending } from "@/lib/tmdb.functions";

export function TrendingRow() {
  const fetchTrending = useServerFn(getTrending);
  const { data } = useQuery({
    queryKey: ["trending"],
    queryFn: () => fetchTrending(),
    staleTime: 60 * 60 * 1000,
  });
  if (!data || data.length === 0) return null;

  return (
    <section aria-labelledby="trending-heading" className="mt-12">
      <h2 id="trending-heading" className="font-display text-2xl text-foreground">
        Trending this week
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">What everyone else is watching.</p>
      <ul className="-mx-5 mt-4 flex gap-3 overflow-x-auto px-5 pb-2">
        {data.map((movie) => (
          <li key={movie.tmdbId} className="w-28 shrink-0">
            <Poster path={movie.posterPath} title={movie.title} className="w-28" />
            <p className="mt-2 line-clamp-2 text-sm font-medium leading-snug text-foreground">{movie.title}</p>
            <p className="text-xs text-muted-foreground">{movie.year}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
