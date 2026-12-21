# BorrowBoard

Campus borrowing and lending platform: students list items, others request them, owners approve, and returns and overdue dates are tracked automatically.

Built for TECHX AI 2026 – Vibe Coding Challenge.

## Stack

- Next.js (App Router) + TypeScript (strict)
- Tailwind CSS + shadcn/ui (Radix) + lucide-react
- Supabase Postgres (server-side client only)
- Zod validation, sonner toasts, date-fns
- Deployed on Vercel (region `syd1`, matching the Supabase database region)

## Features

- Marketplace with debounced search, category/availability filters and sorting (URL-driven)
- Item CRUD with ownership checks and confirm dialogs
- Full lending cycle: request → approve/decline → lent out → returned
- Double-booking prevented by a unique partial index and locking Postgres RPC functions
- Overdue calculated automatically (`approved` + `return_date < today`), never stored
- Due-soon reminders for lendings due within two days
- Borrower trust meter (dashboard) and trust % shown to lenders on requests
- Item photos: image URL or direct upload to Supabase Storage
- Dashboards, Requests Inbox, My Stuff, notifications bell, user switcher with "Add student"
- Responsive layout with loading, empty and error states

## Setup

1. `npm install`
2. Copy `.env.example` to `.env.local` and fill in your Supabase credentials.
3. Run `supabase/migrations/0001_init.sql` in the Supabase SQL editor (idempotent).
4. `npm run dev`

## Scripts

- `npm run dev` – development server
- `npm run build` – production build
- `npm run lint` – ESLint
