-- Persist server-generated suggestions and let each report owner review their side.
alter table public.match_suggestions
  add column if not exists source text not null default 'heuristic'
    check (source in ('ai', 'heuristic')),
  add column if not exists lost_owner_review text not null default 'pending'
    check (lost_owner_review in ('pending', 'confirmed', 'rejected')),
  add column if not exists found_owner_review text not null default 'pending'
    check (found_owner_review in ('pending', 'confirmed', 'rejected'));

-- Keep legacy rows intact; the server reuses the newest row for a pair.
create index if not exists match_suggestions_report_pair_idx
  on public.match_suggestions (lost_report_id, found_report_id);

drop policy if exists "Match suggestions are viewable by everyone" on public.match_suggestions;
drop policy if exists "Anyone can create match suggestions" on public.match_suggestions;
drop policy if exists "Report owners can view related match suggestions" on public.match_suggestions;
create policy "Report owners can view related match suggestions"
  on public.match_suggestions for select
  to authenticated
  using (
    exists (
      select 1 from public.reports r
      where r.user_id = (select auth.uid())
        and r.id in (lost_report_id, found_report_id)
    )
  );

-- A restrictive boundary also constrains any additional permissive SELECT policies
-- that may have been created manually in the connected project.
drop policy if exists "Match suggestions owner access boundary" on public.match_suggestions;
create policy "Match suggestions owner access boundary"
  on public.match_suggestions as restrictive for select to public
  using (
    (select auth.uid()) is not null
    and exists (
      select 1 from public.reports r
      where r.user_id = (select auth.uid())
        and r.id in (lost_report_id, found_report_id)
    )
  );

-- Writes and review updates are performed only by the authenticated server function
-- using the service-role key after checking the user's report ownership.
revoke insert, update, delete on public.match_suggestions from anon, authenticated;
