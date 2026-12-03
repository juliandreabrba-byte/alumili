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
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.

<!-- LOVABLE:END -->

## Application architecture

- Keep public authentication pages at the top level and all warehouse content under the client-only authenticated layout; database authorization remains the security boundary.
- Use atomic database RPCs for material balances, immutable movements and receiving replenishments; direct browser balance edits are forbidden to prevent concurrent-write inconsistencies.
- Keep warehouse domain rules, queries, forms and views in `src/features/warehouse`, with shared navigation in the root shell, so every screen uses the same data and design system.
- Use a protected singleton manager role independent of editable profiles and disable public signup; only the explicitly authorized identity may access warehouse data.
- Export Excel and PDF in the browser with dynamically imported libraries to keep export dependencies out of the server runtime.
- Use private, data-free per-manager broadcast doorbells and debounce query invalidation; this updates deleted calendar events without exposing row changes or subscribing to every table.
