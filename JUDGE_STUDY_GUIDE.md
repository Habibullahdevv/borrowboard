# Judge Study Guide — Concepts Behind BorrowBoard

The judge is testing what *you* understand, not what the app does. Answer in three beats:
**plain definition → why it is used here → trade-off or alternative.**
If you truly don't know: say so, say what you *do* know, and say how you'd find out. That scores far better than bluffing.

---

## 1. Architecture in one breath

Browser → React Server Component renders HTML on the server → Server Action handles a mutation → Supabase (PostgREST / RPC) → Postgres constraints enforce the rule → `revalidatePath`/`refresh` → new HTML streams back.

**Trace one borrowing end to end:**
1. User B submits the request form.
2. `createRequestAction` validates with Zod on the server.
3. It reads the current user from the httpOnly cookie (never from the form).
4. It calls the `create_request` RPC.
5. The function locks the item row (`FOR UPDATE`), checks available / not self / no duplicate pending, inserts the request and a notification.
6. The action revalidates affected routes.
7. The owner's Requests Inbox now shows a pending request.

---

## 2. Concept cards

### React Server Components (RSC)
- **One-liner:** components that run only on the server and stream their result as HTML/RSC payload; they never ship JS to the browser.
- **Here:** every page fetches data in RSC. `"use client"` is only on forms, dropdowns, search, toggle.
- **Follow-up:** *Why not make everything a client component?* → bigger JS bundle, client-side waterfalls, data fetching in effects.

### Server Actions
- **One-liner:** async server functions callable directly from forms/client code; Next creates the RPC endpoint for you.
- **Here:** all mutations (create/update/delete item, request, approve, return, profile, reminders).
- **Follow-up:** *How are they different from API routes?* → co-located, typed, no manual fetch/serialization, still run on the server; API routes are better for external consumers/webhooks.

### Streaming and Suspense / Cache Components
- **One-liner:** the server can send the shell first and stream slow parts later; `Suspense` marks those boundaries.
- **Here:** Cache Components is enabled; the root layout opts into blocking rendering (`instant = false`) because every page is personalized by the cookie.
- **Follow-up:** *What is a static shell?* → the part that can be prerendered before request data; dynamic data fills in after.

### Revalidation and caching
- **One-liner:** Next caches rendered server output; after a mutation you invalidate the affected paths so the next render is fresh.
- **Here:** `revalidatePath` after mutations, plus `refresh()` when the client router must re-render immediately (the acknowledge bug).
- **Follow-up:** *Why not disable caching?* → you lose performance; you invalidate precisely instead.

### TypeScript strict
- **One-liner:** type checker with `noImplicitAny`, null checks etc.; errors surface at build time.
- **Here:** no `any`; row shapes are declared in `types/` and applied to Supabase queries with `.returns<T>()`.
- **Follow-up:** *What is structural typing?* → compatibility by shape, not by nominal class.

### Postgres schema and normalization
- **One-liner:** data split into related tables with keys, avoiding duplication.
- **Here:** users / items / requests / notifications. A request references one item and one borrower; a notification references one user.
- **Follow-up:** *Why not one big table?* → update anomalies, duplicated names, no integrity guarantees.

### Foreign keys and cascades
- **One-liner:** a column that must match a row in another table; cascade decides what happens on delete.
- **Here:** delete an item → its requests go; delete a user → their items/requests go; `ON DELETE SET NULL` for a notification's item.
- **Follow-up:** *Why block deleting a lent item?* → it would erase an active lending; a trigger raises an error instead.

### Partial unique index (the anti-double-booking guarantee)
- **One-liner:** a unique index over a subset of rows.
- **Here:** `unique (item_id) where status = 'approved'` → at most one approved request per item, enforced by Postgres itself.
- **Follow-up:** *Why not a `SELECT` then `INSERT` check?* → classic race condition: two requests check at once and both pass. The index is atomic.

### Transactions and row locking
- **One-liner:** a transaction is all-or-nothing; `FOR UPDATE` locks selected rows until commit.
- **Here:** the approve RPC locks the request and item, then updates both. A second approve waits, then sees the new state and fails.
- **Follow-up:** *What is a deadlock?* → two transactions each waiting on a lock the other holds; the DB aborts one.

### SQL functions and SECURITY DEFINER
- **One-liner:** stored logic executed inside the database; definer rights run it with the owner's privileges.
- **Here:** `approve_request`, `decline_request`, `mark_returned`, `create_request` — ownership checked inside the function.
- **Follow-up:** *Why not SECURITY INVOKER?* → then callers need table privileges; definer lets us expose only the safe operation.

### Triggers
- **One-liner:** code that runs automatically before/after an insert/update/delete.
- **Here:** block self-requests, block deleting a lent item.
- **Follow-up:** *Invariant enforced where?* → at the data layer, so every client gets it.

### Views and computed overdue
- **One-liner:** a saved query that behaves like a table.
- **Here:** `request_overview` joins item/owner/borrower and computes `is_overdue` and `days_overdue` with `current_date`.
- **Follow-up:** *Why not store an overdue flag?* → it goes stale immediately; a computed value is always correct.

### Row Level Security (RLS)
- **One-liner:** Postgres policies deciding which rows a role may read/write.
- **Here:** enabled with permissive policies because the demo has no real auth; the server uses the secret key, which bypasses RLS.
- **Follow-up:** *How would you do it with auth?* → policies on `auth.uid()`, e.g. owners can update their items; borrowers see their requests.

### Supabase
- **One-liner:** hosted Postgres + auto REST (PostgREST) + Storage + optional auth.
- **Here:** database, `item-images` and `avatars` storage buckets, no Supabase Auth (deliberate).
- **Follow-up:** *What is PostgREST?* → turns the schema into a REST API; filters become SQL.

### Zod and validation layers
- **One-liner:** runtime schema validation with typed output.
- **Here:** every server action parses its input; the DB also has `CHECK` constraints, so invalid data is rejected twice.
- **Follow-up:** *Why validate on the server if the form already does?* → the client is untrusted.

### Cookies and the auth-less identity
- **One-liner:** small key-value data the browser sends with every request; `httpOnly` hides it from JS.
- **Here:** current user id in an httpOnly cookie set by a server action; falls back to the first user.
- **Follow-up:** *What is CSRF?* → a third-party site triggering a request with your cookie; SameSite=Lax mitigates it, and Next checks the Origin header for actions.

### Race conditions
- **One-liner:** outcome depends on timing of concurrent operations.
- **Here:** double approve, double request, two borrowers at once.
- **Follow-up:** *Name three defences.* → unique constraint, row lock, idempotent state checks.

### Dates and timezones
- **One-liner:** `date` has no time; `timestamptz` stores an instant.
- **Here:** `return_date` is a date, `returned_at` is a timestamp; overdue compares dates in SQL (`current_date`).
- **Follow-up:** *What is UTC?* → the reference clock; the DB stores instants, the UI formats locally.

### Tailwind and shadcn/ui
- **One-liner:** utility classes for styling; shadcn gives accessible Radix-based components you own as source.
- **Here:** DESIGN.md tokens as CSS variables; one status-badge component everywhere.
- **Follow-up:** *Why not a component library?* → consistency and control, with accessible primitives.

### Deployment: Vercel, env vars, regions
- **One-liner:** serverless functions plus a CDN.
- **Here:** `syd1` region because Supabase is in Sydney; the secret key lives only in server env vars.
- **Follow-up:** *What is a serverless cold start?* → first request spins up an instance, adding latency.

---

## 3. Fundamentals rapid-fire (general CS they may probe)

- **SQL vs NoSQL:** relational = schema, joins, strong consistency (ACID); document stores = flexible shape, scale-out. Lending data is relational (many links), so Postgres fits.
- **ACID:** Atomicity, Consistency, Isolation, Durability.
- **Index:** a sorted structure (usually B-tree) enabling fast lookup instead of a full scan. O(log n).
- **Primary vs foreign key:** identity vs reference.
- **Normalization:** remove redundancy by separating entities; 3NF roughly = every non-key attribute depends on the key.
- **HTTP:** GET reads, POST creates, PATCH updates, DELETE removes; 200/201/400/401/403/404/409/500.
- **CSR vs SSR vs SSG:** client renders in the browser; server renders per request; static renders once at build.
- **Hydration:** React attaches handlers to server-rendered HTML.
- **XSS:** injected script runs in your page; React escapes by default, `dangerouslySetInnerHTML` is the risk.
- **SQL injection:** user input becomes SQL; prevented by parameterized queries (PostgREST does this).
- **Caching layers:** browser → CDN → Next data cache → client router cache → DB. Invalidation must target the right layer.
- **Optimistic UI:** update the screen before the server confirms; needs rollback on failure.
- **Idempotency:** repeating an operation has the same effect; approving twice is safe because the second call fails on state.

---

## 4. Compare and contrast

| Choice | Alternative | Why we chose it | Trade-off |
|---|---|---|---|
| Next App Router | React SPA + separate API | one codebase, server rendering, actions | framework complexity |
| Server Actions | REST/GraphQL endpoints | typed, co-located, no manual client | less reusable externally |
| RPC for state changes | app-side checks only | atomic + locked + authority checks | logic lives in SQL |
| Postgres (Supabase) | Mongoose/MongoDB | relations, constraints, transactions | schema migrations needed |
| Unique index | SELECT-then-INSERT | race-proof | error handling needed |
| Computed overdue | stored flag | always correct | computed on every query |
| Cookie identity | full auth | judges can create/switch users instantly | not production-secure |

---

## 5. Weak points to own honestly

- No real authentication; RLS is permissive because there is no identity in Postgres.
- Trust formula is a heuristic, not statistically tuned.
- Photos may be external URLs; no moderation.
- Verification is scripted/manual, not a unit-test suite.
- Marketplace caps at 24 items; no pagination UI yet.

**How to answer:** "That is a deliberate demo trade-off. In production I'd add Supabase Auth with JWT and per-user RLS policies, pagination, and moderation." Then stop. Owning limits reads as understanding.

---

## 6. "What did you learn?" (the likely personal question)

- Concurrency is solved in the database, not the UI: constraints and locks beat careful button states.
- Computed state (overdue) cannot drift; stored state can.
- A framework version newer than my training data means reading its bundled docs instead of trusting memory.
- AI-generated code still has to be tested: two real bugs only appeared in the browser (a form field mismatch and a missing client refresh).

---

## 7. Schema on a whiteboard

```
users (id, name, avatar_url, avatar_color)
items (id, owner_id → users, name, category, description, image_url,
       pickup_location, status: available|lent_out)
requests (id, item_id → items, borrower_id → users, return_date,
          status: pending|approved|declined|returned,
          approved_at, returned_at, owner_acknowledged_state)
notifications (id, user_id → users, item_id → items(nullable), message, read)
```

Rules: one approved request per item; no duplicate pending per borrower+item; no self-request; item deletion cascades but is blocked while lent.

## Quick numbers

- 4 tables, 1 view, 4 RPC functions, 2 triggers, 2 partial unique indexes, 3 migrations.
- Overdue = approved and `return_date < today`; due soon = 0–2 days left.
- Trust: 100 base, late return −15 −5/day (max −40), active overdue −10 −5/day (max −40).
