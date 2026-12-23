import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, Outlet, redirect, useNavigate } from "@tanstack/react-router";

import { supabase } from "@/integrations/supabase/client";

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

  async function handleSignOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  return (
    <div className="min-h-screen bg-background bg-glow">
      <header className="mx-auto grid max-w-md grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-5 pt-5">
        <Link to="/tonight" className="truncate text-sm font-semibold uppercase tracking-[0.2em] text-primary">
          PickFlick
        </Link>
        <nav className="flex shrink-0 items-center gap-4 text-sm font-medium">
          <Link to="/watchlist" className="text-foreground hover:text-primary" activeProps={{ className: "text-primary" }}>
            Watchlist
          </Link>
          <button type="button" onClick={handleSignOut} className="text-muted-foreground hover:text-foreground">
            Sign out
          </button>
        </nav>
      </header>
      <Outlet />
    </div>
  );
}
