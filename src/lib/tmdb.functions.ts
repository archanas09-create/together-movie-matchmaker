import { createServerFn } from "@tanstack/react-start";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

import { fetchTrending, syncNewMovies, type TrendingMovie } from "./tmdb.server";

/** This week's trending movies on TMDB. An empty list when TMDB can't be reached. */
export const getTrending = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async (): Promise<TrendingMovie[]> => {
    try {
      return await fetchTrending();
    } catch {
      return [];
    }
  });

/** Brings in new movies from TMDB; does nothing if that already happened in the last 24 hours. */
export const syncCatalogue = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async (): Promise<{ added: number }> => {
    try {
      return await syncNewMovies();
    } catch (error) {
      console.error("Catalogue sync failed", error);
      return { added: 0 };
    }
  });
