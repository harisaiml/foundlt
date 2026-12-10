# FoundIt

A focused lost-and-found platform that helps people reconnect lost items with the people who found them.

## What it does

- **Report an item** — mark it `Lost` or `Found`, add title, category, description, location, date, and an optional photo.
- **Browse reports** — filter by type/category, search title/description/location, with empty/loading/error states.
- **Item detail** — view a report and its photo; contact details are never exposed publicly.
- **AI possible-match suggestions** — for a lost report, compare against found reports (and vice versa) using NVIDIA Nemotron, returning top candidates with a confidence band and cautious explanation, labeled "Possible match — verify with the reporter."
- **Safe contact/claim handoff** — request contact via email/SMS without revealing private details.

## Tech stack

- React + Vite + TypeScript
- Tailwind CSS + Framer Motion (Motion UI)
- Lucide icons
- Supabase Postgres + Supabase Storage (report images)
- NVIDIA Nemotron (server-side matching; never called from the browser)
- Deploy: Vercel

## Supabase features used (2+)

1. **Postgres Database** — `reports` table (+ optional `match_suggestions`, `claims`) with Row Level Security.
2. **Storage** — `report-images` bucket for uploads (5 MB max, images only).

## Local development

1. Copy `.env.example` to `.env` and fill in your Supabase URL and anon key:
   ```
   cp .env.example .env
   ```
2. Run the migrations in order in the Supabase SQL Editor: `001_initial_schema.sql`, then `002_auth_ownership.sql`.
3. Create a Storage bucket named `report-images` (images only, 5 MB max).
4. Install and run:
   ```
   npm install
   npm run dev
   ```

The app runs on `http://localhost:5173`.

Email/password registration, sign-in, sign-out, and password reset use Supabase Auth. Email sign-up is enabled in the connected project and email confirmation is required. Add your local and production app URLs to Supabase Auth's allowed redirect URLs. Password reset redirects to `/reset-password`. New reports require a signed-in user; existing rows with no `user_id` remain public and read-only after migration `002_auth_ownership.sql` is applied.

## Matching (Nemotron)

Set the server-side `NVIDIA_API_KEY` in your Vercel project environment to enable Nemotron matching. For local API development, use `vercel dev` and provide the key through Vercel's local environment configuration. Never use a `VITE_` prefix for this secret. Without a key, the app uses a clearly labeled heuristic fallback (not AI) so the demo still works. The default model is `nvidia/nemotron-3.5-bolt-e4b`; override it with `NVIDIA_NEMOTRON_MODEL` when needed.

For Vercel, configure `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and the server-only `NVIDIA_API_KEY` in Project Settings → Environment Variables. Mark `NVIDIA_API_KEY` as a Secret. Client-side routes are rewritten to `index.html` so report detail links work when opened directly.

## Project notes

Built for a 90-minute hackathon. Git history shows feature-by-feature commits per `AGENTS.md`, which is the source of truth for scope, architecture, security, and workflow.

See `AGENTS.md` for the full product definition, MVP scope, security rules, and Git workflow.
