# BorrowBoard — Judge Prep

## 30-second pitch

BorrowBoard solves a real campus problem: students own useful things they rarely use, and other students need them for a day. We built a borrowing board where a student lists an item, another requests it with a return date, the owner approves, the item is tracked as lent out, and the owner marks it returned. Overdue is never a button someone forgets to press: it is computed automatically from the return date, and it feeds a live trust score and reminders. Everything runs on real data in Supabase, deployed on Vercel.

## 2-minute demo script

1. **Dashboard** (10s): "This is Ahmed's board: items, available, active lendings, overdue, plus his trust meter."
2. **Marketplace** (15s): search "calc", filter Electronics, show the card: photo, owner, pickup spot, borrower + due date when lent.
3. **Open an item** (10s): show owner, pickup, availability, request form.
4. **Request** (15s): switch to Ayesha via the user menu, request with a future date, show Pending.
5. **Approve** (15s): switch back to the owner; Requests Inbox shows the borrower's trust %; approve; item becomes Lent Out; other pending requests are auto-declined.
6. **Blocked third user** (10s): switch to another user; the request form is gone and the server rejects it too.
7. **Overdue** (15s): show the item lent with a past date; red Overdue badge with days late on both owner and borrower pages; dashboard Attention Needed shows it with Send reminder / Acknowledge.
8. **Return** (10s): Mark as Returned -> item Available again, disappears from the borrower's active list.
9. **Persistence** (5s): refresh. Done.

## Core questions and answers

**What problem does it solve?**
Campus students need short-term access to items (calculators, lab coats, books) and owners lose track of who has what. BorrowBoard makes the whole lending cycle observable: who owns it, who has it, where to pick it up, when it is due, and whether it is overdue.

**What are the main features?**
Marketplace with search/filters/sort; item CRUD with ownership; request/approve/decline; lent-out + return tracking; automatic overdue; My Stuff (listings, lent, borrowed, pending, history); requests inbox; notifications; trust meter; reminders; profile photos; dark mode.

**How do you prevent double booking?** (a critical failure point)
Three layers: (1) a Postgres unique partial index on `requests(item_id) where status='approved'` makes two approved requests impossible; (2) the approve RPC locks the request and item rows with `FOR UPDATE` inside one transaction; (3) the item must be `available` and ownership is checked inside the function. Two quick clicks: the second one sees the request is no longer pending and fails cleanly.

**How is overdue detected?**
It is computed, never stored: `status = 'approved' AND return_date < current_date`, in the `request_overview` SQL view, and the same rule in one UI helper. So it is always correct after refresh, with no cron and no manual marking. Past return dates are allowed on purpose so judges can create an overdue case.

**Walk me through the database.**
Four tables: users, items, requests, notifications. Foreign keys with cascade (deleting an item removes its requests; deleting a lent item is blocked by a trigger). Indexes on every foreign key and status/category. Two partial unique indexes. Guard triggers for self-requests and delete-while-lent. Four RPC functions: create_request, approve_request, decline_request, mark_returned. A view computes overdue and joins names/avatars.

**Why RPC functions instead of doing it in the app?**
Business rules must hold even with two simultaneous clicks or a malicious client. The function runs in one transaction with row locks; the server action only calls it.

**How is the current user handled without auth?**
An httpOnly cookie stores the user id, set by a server action. Every page and action reads it on the server; a user id from the client is never trusted. Ownership is checked in the server action and again in the database function. This is a deliberate demo trade-off: no passwords, so judges can create and switch users in seconds.

**How does the trust score work?**
Starts at 100. A late return costs 15 plus 5 per extra day (max 40). A currently overdue lending costs 10 plus 5 per extra day (max 40). Clamped 0–100. Tiers: 80+ trustworthy (green), 50+ caution (amber), below 50 low trust (red). Owners see a borrower's % on each request.

**What about reminders?**
The owner can send a reminder from a due-soon/overdue warning; it creates a notification for the borrower. The owner can acknowledge a warning: it is stored per request, and the warning comes back if a due-soon escalates to overdue.

**Why Next.js and Supabase?**
One codebase, server components for fast data reads, server actions for mutations (no separate API server), and Postgres with real constraints. Zod validates every input on the server.

**Why is the Vercel region syd1?**
The Supabase project is hosted in Sydney (AWS ap-southeast-2). Vercel functions run in the same city, so every DB round trip stays low-latency.

**What about performance?**
Server components by default, parallel queries with Promise.all, explicit column lists (no `select('*')` on lists), indexes on every filtered column, small client bundles (client components only for forms, dropdowns, search), URL-driven filters so state survives refresh.

**How did you use AI?** (worth 10 marks)
- Directed it in stages: requirements/design intake, scaffold + theme, database first, then P1 features, then verification, deployment and polish.
- Reviewed generated code instead of accepting it: I read the Next 16 docs bundled with the project because APIs changed, and I corrected real issues found by testing:
  - "Add student" silently failed because the action validated a field the dialog never submitted -> removed the field and verified by creating a user in the UI.
  - Acknowledging a warning wrote to the DB but the dashboard didn't update -> added `refresh()` from next/cache.
- Verified behaviour with an integrity script against the REST API (self-request, non-owner approve, double approve, request on lent item, delete while lent, non-owner return) and a browser walkthrough of the official 10-step judge script.

**What was hardest?**
Making the database the source of truth for state transitions: keeping item status, request status and the one-approved-per-item rule consistent under concurrent clicks, which is why the state changes live in locking RPCs.

**What would you improve with more time?**
Real authentication with per-user RLS; waitlists; scheduled email/push reminders; borrower-owner chat; item condition photos; ratings after returns; admin moderation; pagination; image moderation.

**Known limitations (be honest):**
No real auth (by design for the demo); permissive RLS because there is no auth; item photos may be external URLs; trust formula is simple and not statistically tuned.

## Trap questions

- *"Is this just a catalogue?"* No: the full cycle is stateful, with approvals, returns, overdue and trust history.
- *"What if two people request at once?"* Unique index + row locks; only one approval can exist.
- *"What happens if I refresh?"* Everything is in Postgres; nothing is session state.
- *"Did AI write everything?"* AI wrote the code with me, but I directed the stages, reviewed it against the framework docs, and fixed the bugs I found by testing.
- *"Show me it works with a brand-new user."* User menu -> Add student; then list an item and request one.
- *"Where is the overdue logic?"* One SQL view expression, one UI helper; never stored.

## Facts to memorise

- Stack: Next.js 16 App Router, TypeScript strict, Tailwind + shadcn/ui, Supabase Postgres, Zod, date-fns, sonner.
- 4 tables, 1 view, 4 RPC functions, 2 guard triggers, 2 partial unique indexes, 3 migration files.
- Overdue = approved + return_date before today. Due soon = approved + 0–2 days left.
- Trust: 100 base, late return −15 −5/day (max −40), active overdue −10 −5/day (max −40).
- Live: https://borrowboard-seven.vercel.app  Code: https://github.com/Habibullahdevv/borrowboard
