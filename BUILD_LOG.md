# BorrowBoard — Build Log & AI Use Notes

This log records the stages, decisions and corrections made while building with AI.

## Stage 1 — Requirements and design intake

- Read the master build rules and DESIGN.md fully before writing code.
- Decision: follow Next.js 16 conventions from the bundled docs (async params/searchParams/cookies, `proxy` instead of middleware, Cache Components enabled by default). Every page is personalized, so the root layout intentionally blocks rendering (`instant = false`).
- Decision: native forms + server actions + `useActionState` for all forms (one consistent approach), no react-hook-form.

## Stage 2 — Scaffold and theme

- `create-next-app` (TypeScript, Tailwind v4, App Router), shadcn/ui (Radix preset) and lucide icons.
- Mapped DESIGN.md tokens onto shadcn's CSS variables in `app/globals.css` so every component shares one palette, radius and type scale.
- Inter via `next/font`.

## Stage 3 — Database first

- Wrote `supabase/migrations/0001_init.sql`: 4 tables, FKs with cascades, indexes, a unique partial index for one approved request per item, a unique partial index for one pending request per borrower/item, guard triggers (self-request, delete-while-lent), and `create_request` / `approve_request` / `decline_request` / `mark_returned` as `SECURITY DEFINER` functions using `FOR UPDATE` row locks.
- Overdue is a computed column in the `request_overview` view (`current_date`), never stored.
- Seed data demonstrates every state: available, lent out, overdue, pending, declined, returned.

## Stage 4 — App shell and P1 features

- Server-only Supabase client with the secret key; the current user comes from an httpOnly cookie (never from the client).
- Built: sidebar/header/mobile nav, user switcher, notifications bell, StatusBadge, marketplace, item detail/create/edit/delete, request flow, requests inbox, My Stuff, dashboard, settings.

## Stage 5 — Verification (AI-generated code reviewed and corrected)

Automated database tests (throwaway item through the REST API) confirmed:

- self-request blocked; non-owner approve/return blocked
- approve moves item to `lent_out` and auto-declines other pending requests
- second approve blocked; request on a lent item blocked; delete while lent blocked
- return makes the item available again

Browser walkthrough of the official judge script found and fixed one real bug:

- **Bug:** "Add student" silently failed because the server action validated a `redirectTo` field the dialog never submitted. **Fix:** removed the unused field from the action schema. Verified afterwards by creating "Fatima Khan" from the UI.

## Stage 6 — Optional feature (P3)

- **Due-soon reminders:** approved lendings due within two days get an amber "Due soon" badge on the dashboard, My Stuff, marketplace listings and request rows. It is fully computed from the return date (no extra schema), so it can never get out of sync. Verified with a real request due the next day, visible to both owner and borrower.

## Stage 7 — Trust, real demo photos and photo upload

- **Trust meter:** computed from borrowing history (late returns and active overdue items lower it, on-time returns keep it green). One `trustScoreFor` helper feeds the dashboard meter (green → amber → red continuum with a marker) and a `TrustChip` shown to owners on every request row. Verified: a new student shows 100%, a student with an 11-day overdue item plus a 5-day-late return shows 25% (red), and owners see the borrower's % in the Requests inbox.
- **Real demo pictures:** sourced via the Openverse API (CC-licensed Flickr photos) for six seed items; every URL was checked to return `200 image/jpeg` before seeding. Laptop intentionally keeps the category icon.
- **Photo upload:** public `item-images` Supabase Storage bucket, server-side upload in the item action (JPG/PNG/WebP/GIF, max 3 MB, validated), `experimental.serverActions.bodySizeLimit` raised to 4 MB. Verified end to end: uploaded a photo in the browser and the stored public URL renders on the item page.
- Seed migration updated with the photos and extra returned requests (one late, one on time) so a fresh database demonstrates the full trust range; the same rows were applied to the live database.

## Stage 8 — Deploy

- GitHub repo pushed; Vercel project linked; environment variables set for production/preview; Vercel Authentication protection disabled so judges can open the URL.
- Production URL: https://borrowboard-seven.vercel.app

## Known trade-offs

- No real authentication (by design): a user switcher backed by an httpOnly cookie, with ownership enforced on the server and in the database.
- Item images are URLs rendered directly (`<img>`), since users can supply any host.
