-- Persist server-generated suggestions and let each report owner review their side.
alter table public.match_suggestions
  add column if not exists source text not null default 'heuristic'
    check (source in ('ai', 'heuristic')),
  add column if not exists lost_owner_review text not null default 'pending'
    check (lost_owner_review in ('pending', 'confirmed', 'rejected')),
  add column if not exists found_owner_review text not null default 'pending'
    check (found_owner_review in ('pending', 'confirmed', 'rejected'));

-- Remove duplicate legacy pairs before adding the unique key used by server upserts.
with ranked as (
  select id, row_number() over (
    partition by lost_report_id, found_report_id
    order by created_at desc, id desc
  ) as position
  from public.match_suggestions
  where lost_report_id is not null and found_report_id is not null
)
delete from public.match_suggestions m
using ranked r
where m.id = r.id and r.position > 1;

create unique index if not exists match_suggestions_report_pair_uidx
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

-- Writes and review updates are performed only by the authenticated server function
-- using the service-role key after checking the user's report ownership.
revoke insert, update, delete on public.match_suggestions from anon, authenticated;
