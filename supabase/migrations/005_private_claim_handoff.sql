-- Private in-app requests: visible only to the requester and report owner.
alter table public.claims
  add column if not exists updated_at timestamptz not null default now();

-- Index lookup without deleting or rewriting existing claim records.
create index if not exists claims_report_requester_idx
  on public.claims (report_id, requester_id);

drop policy if exists "Claims are viewable by everyone" on public.claims;
drop policy if exists "Anyone can create a claim" on public.claims;
drop policy if exists "Requesters and report owners can view claims" on public.claims;
create policy "Requesters and report owners can view claims"
  on public.claims for select
  to authenticated
  using (
    requester_id = (select auth.uid())
    or exists (
      select 1 from public.reports r
      where r.id = report_id and r.user_id = (select auth.uid())
    )
  );

-- Restrict access even if the project has another permissive SELECT policy.
drop policy if exists "Claims requester owner access boundary" on public.claims;
create policy "Claims requester owner access boundary"
  on public.claims as restrictive for select to public
  using (
    (select auth.uid()) is not null
    and (
      requester_id = (select auth.uid())
      or exists (
        select 1 from public.reports r
        where r.id = report_id and r.user_id = (select auth.uid())
      )
    )
  );

-- API writes and status changes use the service-role key after checking the caller.
revoke insert, update, delete on public.claims from anon, authenticated;
