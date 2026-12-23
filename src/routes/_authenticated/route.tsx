import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, Outlet, redirect, useNavigate } from "@tanstack/react-router";

import { useServerFn } from "@tanstack/react-start";
import { useEffect } from "react";

import { supabase } from "@/integrations/supabase/client";
import { moviesQuery } from "@/lib/catalogue";
import { syncCatalogue } from "@/lib/tmdb.functions";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
    return { user: { id: data.user.id, email: data.user.email ?? "" } };
  },
  component: AuthenticatedLayout,
});

function AuthenticatedLayout() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const sync = useServerFn(syncCatalogue);

  // Once per visit: let the server check TMDB for new movies (it only does so once a day).
  useEffect(() => {
    void sync()
      .then(({ added }) => {
        if (added > 0) void queryClient.invalidateQueries({ queryKey: moviesQuery.queryKey });
      })
      .catch(() => {});
  }, [sync, queryClient]);

  async function handleSignOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  return (
    <div className="min-h-screen bg-background bg-glow">
      <header className="mx-auto grid max-w-md grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-5 pt-5">
        <Link
          to="/tonight"
          className="truncate text-sm font-semibold uppercase tracking-[0.2em] text-primary"
        >
          PickFlick
        </Link>
        <nav className="flex shrink-0 items-center gap-4 text-sm font-medium">
          <Link
            to="/watchlist"
            className="text-foreground hover:text-primary"
            activeProps={{ className: "text-primary" }}
          >
            Watchlist
          </Link>
          <button
            type="button"
            onClick={handleSignOut}
            className="text-muted-foreground hover:text-foreground"
          >
            Sign out
          </button>
        </nav>
      </header>
      <Outlet />
      <footer className="mx-auto max-w-md px-5 pb-28 text-xs text-muted-foreground">
        Posters and movie details come from TMDB. PickFlick is not endorsed or certified by TMDB.
      </footer>
    </div>
  );
}
