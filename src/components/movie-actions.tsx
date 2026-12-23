import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bookmark, BookmarkCheck, ThumbsDown, ThumbsUp } from "lucide-react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { votesQuery, watchlistQuery } from "@/lib/catalogue";
import { cn } from "@/lib/utils";

const base =
  "inline-flex min-h-10 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring disabled:opacity-60";
const on = "border-primary bg-primary text-primary-foreground";
const off = "border-border bg-background text-foreground hover:bg-accent";

export function MovieActions({ movieId, title, userId }: { movieId: string; title: string; userId: string }) {
  const queryClient = useQueryClient();
  const votes = useQuery(votesQuery);
  const watchlist = useQuery(watchlistQuery);
  const vote = votes.data?.[movieId] ?? 0;
  const saved = watchlist.data?.some((w) => w.movieId === movieId) ?? false;

  const setVote = useMutation({
    mutationFn: async (value: 1 | -1) => {
      const result =
        vote === value
          ? await supabase.from("votes").delete().eq("user_id", userId).eq("movie_id", movieId)
          : await supabase.from("votes").upsert({ user_id: userId, movie_id: movieId, value });
      if (result.error) throw result.error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: votesQuery.queryKey }),
    onError: () => toast.error("Couldn't save your vote. Please try again."),
  });

  const toggleSaved = useMutation({
    mutationFn: async () => {
      const result = saved
        ? await supabase.from("watchlist").delete().eq("user_id", userId).eq("movie_id", movieId)
        : await supabase.from("watchlist").insert({ user_id: userId, movie_id: movieId });
      if (result.error) throw result.error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: watchlistQuery.queryKey }),
    onError: () => toast.error("Couldn't update your watchlist. Please try again."),
  });

  return (
    <div className="mt-3 flex flex-wrap gap-2">
      <button
        type="button"
        aria-pressed={saved}
        aria-label={saved ? `Remove ${title} from watchlist` : `Save ${title} to watchlist`}
        disabled={toggleSaved.isPending}
        onClick={() => toggleSaved.mutate()}
        className={cn(base, saved ? on : off)}
      >
        {saved ? <BookmarkCheck className="size-4" /> : <Bookmark className="size-4" />}
        {saved ? "Saved" : "Save"}
      </button>
      <button
        type="button"
        aria-pressed={vote === 1}
        aria-label={`Like ${title}`}
        disabled={setVote.isPending}
        onClick={() => setVote.mutate(1)}
        className={cn(base, vote === 1 ? on : off)}
      >
        <ThumbsUp className="size-4" />
      </button>
      <button
        type="button"
        aria-pressed={vote === -1}
        aria-label={`Dislike ${title}`}
        disabled={setVote.isPending}
        onClick={() => setVote.mutate(-1)}
        className={cn(base, vote === -1 ? on : off)}
      >
        <ThumbsDown className="size-4" />
      </button>
    </div>
  );
}
