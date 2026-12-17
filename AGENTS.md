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

## Application rules
- Keep the printed quiz at `/` and public journeys in `/card/$id`; protect `/crm` with a PIN the database verifies (hash in private crm_access, set outside source) and an opaque expiring pass in crm_sessions held in sessionStorage. Every CRM read/export/update goes through a crm_* RPC that verifies the pass; never rely on host secrets or cookies for CRM access, and never place the PIN in source. Why: the CRM must open on every address serving this app, including embedded previews.
- Keep quiz unlocks in the database (card_unlocks for printed batches; private bloom_return_passes after successful home CRM signup). Verify a returning visitor's opaque receipt against the matching database row before opening AR; browser storage holds only unfinished answers and receipt IDs, never contacts or completed answers. Why: visitors return without accounts while private signup data stays inaccessible.
- Load the image tracking and Three.js viewer only after the user requests camera access; browser-only libraries must stay outside SSR imports.
- Keep business-card proportions and print dimensions in the global design system so all previews and exports use the same physical format.
- Render the bloom from a copied image-anchor pose outside MindAR's auto-hidden anchor; briefly fade lost poses rather than pretending to world-track after image loss.
- Fit flower bases and petal footprints inside the card independently of stem height, so tall hero blooms create parallax without sideways spill.
- Share the selected flower as a preloaded clean transparent PNG with a white flower outline and rounded bilingual INGIDA label, not an AR video; use native file sharing with direct download fallback, and avoid async preparation during the tap so iOS retains user activation.

- AR pose is damped (slerp/lerp, dead-zone for small jitter) in the render loop for a fixed-base feel; raw MindAR poses tilt visibly.
- Combine compiled card/poster descriptors at camera startup with stable anchor indices (original card 0, poster 1, additional card pages 2 onward); additional targets must fail back to the established card/poster pair, and the welcome scene stays inside the existing quiz-unlocked viewer.
- Preserve the supplied procedural welcome scene in welcome-experience.ts; dispose its textures and geometry when the camera closes to avoid GPU leaks.

- Keep the supplied flower geometry helpers in flower-bloom.js with a typed host contract in flower-bloom.d.ts; use the shared factory for both AR and orbit to preserve the attachments without duplicating scenes.
- Keep answer-to-flower selection in flower-selection.ts and version unfinished quiz storage when question meanings change; this avoids interpreting old flower quiz answers as spending preferences.
- Capture Bloom signups with this app’s insert-only submit_internal_bloom RPC and issue matching return access in the same transaction; restore only answers through the opaque-receipt RPC, avoiding external CRM and privileged hosting credentials.
