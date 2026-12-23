<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Backend

- The backend is the user's own Supabase project, connected through the editor's External Supabase setting; never enable Lovable Cloud here. Why: the user chose their existing project for sign-in and data.
- Movies, tags, votes, watchlist and suggestions are read and written from the browser with the Supabase client under row-level security; the matching rule stays a pure function in `src/lib/movies.ts`. Why: per-user rules are enforced by the database, and the rule stays testable.
- TMDB is reached only from server code (`src/lib/tmdb.server.ts`) through the connector gateway; new movies are written with the admin client after a once-a-day claim in `catalogue_sync`, and poster images load straight from TMDB's image host. Why: the TMDB credential stays off the browser and movies stay read-only for signed-in users.
