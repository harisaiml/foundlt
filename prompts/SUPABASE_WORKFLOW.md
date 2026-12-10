# Supabase Architecture, Integration & Development Protocol

## Objective
Use Supabase as the actual backend infrastructure for FoundIt. Demonstrate at least two working Supabase features (Postgres Database + Storage preferred).

## Database — reports table
- id (uuid PK), report_type (lost|found), title, category, description, location_text, incident_date (date), image_path (nullable text), status (open|matched|closed), created_at, updated_at, user_id (nullable).
- Optional: match_suggestions, claims tables with FKs and constraints.

## Migrations
- Store in `supabase/migrations/` with descriptive filenames.
- Never make undocumented schema changes. Test SQL before completing.

## Row Level Security
- Enable RLS on all client-accessed tables.
- Public read for reports; restricted insert/update for anonymous demo.
- Never use `USING (true)` update/delete shortcuts. Never expose service-role key in frontend.

## Storage — report-images bucket
- Images only (jpeg/png/webp/gif), max 5 MB, unique generated filenames.
- Save path in `reports.image_path`. Handle failed uploads with loading/fallback states.

## Integration
- Single configured client in `src/lib/supabase.ts`.
- Services in `src/services/` (reports, matching). Typed responses, explicit error handling.
- Secrets in env vars only (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`).

## Verification
- Connection succeeds; reports insert/retrieve; invalid records rejected; RLS behaves.
- Valid images upload; paths correct; images display; invalid files rejected.

## Git
- Each Supabase feature = its own commit (e.g. `feat: integrate Supabase database`, `feat: add secure report image storage`).
- Follow GITHUB_WORKFLOW.md. Never combine unrelated features into one commit.
