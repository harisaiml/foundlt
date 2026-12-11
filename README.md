# FoundIt

A focused lost-and-found platform that helps people reconnect lost items with the people who found them.

## What it does

- **Report an item** — mark it `Lost` or `Found`, add title, category, description, location, date, and an optional photo.
- **Browse reports** — filter by type/category, search title/description/location, with empty/loading/error states.
- **Item detail** — view a report and its photo; contact details are never exposed publicly.
- **My reports** — sign in to view your lost/found reports, update profile name, edit, close, or delete your reports.
- **AI possible-match suggestions** — for a lost report, compare against found reports (and vice versa) using NVIDIA Nemotron, returning top candidates with a confidence band and cautious explanation, labeled "Possible match — verify with the reporter."
- **Owner reviewed matches** — review a possible match as confirmed or rejected without exposing private contact details.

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
2. For a new Supabase project, run `supabase/migrations/001_initial_schema.sql`. For an existing project, inspect its tables, policies, and migration history first; do not rerun the bootstrap SQL blindly.
3. Ensure the `report-images` bucket exists. After confirming the current policy state, apply `002_auth_ownership.sql` and `003_private_report_images.sql` in order. The third migration sets the bucket to private and enforces image MIME types and the 5 MB size limit.
4. Apply `004_secure_match_suggestions.sql` to enable private, persisted suggestions and owner review states, then `005_private_claim_handoff.sql` for requester/owner-only in-app claims.
5. Install and run:
   ```
   npm install
   npm run dev
   ```

The app runs on `http://localhost:5173`.

Email/password registration, sign-in, sign-out, and password reset use Supabase Auth. This demo signs users in immediately after registration; in Supabase Auth settings, disable email confirmation for that flow (or keep it enabled and adjust the UI to handle the no-session case). Add your local and production app URLs to Supabase Auth's allowed redirect URLs. Password reset redirects to `/reset-password`. New reports require a signed-in user; existing rows with no `user_id` remain public and read-only after migration `002_auth_ownership.sql` is applied.

## Matching (Nemotron)

Matching requires the server-only `SUPABASE_SERVICE_ROLE_KEY` so the Vercel function can load trusted candidates and persist results after verifying the user's access token. This key bypasses database RLS: keep it only in server environment settings and never expose or commit it. Set `NVIDIA_API_KEY` to enable Nemotron; without it, the endpoint uses a clearly labeled heuristic fallback. Matching runs only for a signed-in user's own open report. Suggestions are persisted, and each report owner reviews only their side. The default model is `nvidia/nemotron-3.5-bolt-e4b`; override it with `NVIDIA_NEMOTRON_MODEL` when needed.

Signed-in users can send an optional private request from an open report. Only the requester and report owner can read it. Owners can mark requests reviewed or closed in the Requests inbox. This is an in-app workflow; it does not send email or SMS notifications. The optional note is limited to 500 characters and should not contain contact details.

For Vercel, configure `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and optionally `NVIDIA_API_KEY` in Project Settings → Environment Variables. Mark the service-role and NVIDIA keys as secrets. Client-side routes are rewritten to `index.html` so report detail links work when opened directly.

## Project notes

Built for a 90-minute hackathon. Git history shows feature-by-feature commits per `AGENTS.md`, which is the source of truth for scope, architecture, security, and workflow.

See `AGENTS.md` for the full product definition, MVP scope, security rules, and Git workflow.
