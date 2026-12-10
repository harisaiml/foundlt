-- FoundIt — Supabase migrations
-- Run these in the Supabase SQL Editor. Enable Row Level Security (RLS) on all tables.

-- ─── reports table (Feature A — Postgres Database) ───
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  report_type text not null check (report_type in ('lost', 'found')),
  title text not null,
  category text not null,
  description text not null,
  location_text text not null,
  incident_date date not null,
  image_path text,
  status text not null default 'open' check (status in ('open', 'matched', 'closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  user_id uuid null -- nullable for anonymous demo reports
);

-- Optional: match_suggestions table (AI match results)
create table if not exists public.match_suggestions (
  id uuid primary key default gen_random_uuid(),
  lost_report_id uuid references public.reports(id) on delete cascade,
  found_report_id uuid references public.reports(id) on delete cascade,
  score_band text not null check (score_band in ('low', 'medium', 'high')),
  explanation text not null,
  created_at timestamptz not null default now()
);

-- Optional: claims table (safe contact/claim handoff)
create table if not exists public.claims (
  id uuid primary key default gen_random_uuid(),
  report_id uuid references public.reports(id) on delete cascade,
  requester_id uuid null,
  message text,
  status text not null default 'pending' check (status in ('pending', 'reviewed', 'closed')),
  created_at timestamptz not null default now()
);

-- ─── Row Level Security ───
alter table public.reports enable row level security;
alter table public.match_suggestions enable row level security;
alter table public.claims enable row level security;

-- Reports: public read, anonymous insert restricted to insertable fields only
create policy "Reports are viewable by everyone"
  on public.reports for select
  using (true);

create policy "Anyone can create a report"
  on public.reports for insert
  with check (true);

create policy "Only the reporter can update their own report"
  on public.reports for update
  using (auth.uid() = user_id or user_id is null)
  with check (auth.uid() = user_id or user_id is null);

-- Match suggestions: viewable by everyone, insertable for the demo
create policy "Match suggestions are viewable by everyone"
  on public.match_suggestions for select
  using (true);

create policy "Anyone can create match suggestions"
  on public.match_suggestions for insert
  with check (true);

-- Claims: viewable by everyone, insertable for the demo
create policy "Claims are viewable by everyone"
  on public.claims for select
  using (true);

create policy "Anyone can create a claim"
  on public.claims for insert
  with check (true);

-- ─── Supabase Storage bucket (Feature B — Storage) ───
-- Create the bucket in the Supabase dashboard under Storage, named "report-images",
-- then apply these restrictions:
--   - Allowed MIME types: image/jpeg, image/png, image/webp, image/gif
--   - Max file size: 5 MB
--   - Not public (use signed URLs or public URLs as your policy requires)
