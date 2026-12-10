-- Move new reports to authenticated ownership. Existing anonymous reports
-- keep their rows and public visibility, but remain read-only.

drop policy if exists "Anyone can create a report" on public.reports;
drop policy if exists "Only the reporter can update their own report" on public.reports;
-- Make this migration safe to retry when a previous run created some policies
-- before stopping on an error.
drop policy if exists "Authenticated users create reports for themselves" on public.reports;
drop policy if exists "Report owners update their own reports" on public.reports;
drop policy if exists "Report owners delete their own reports" on public.reports;

create policy "Authenticated users create reports for themselves"
  on public.reports for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Report owners update their own reports"
  on public.reports for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Report owners delete their own reports"
  on public.reports for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- Claims are not yet exposed by the UI. Remove unsafe public policies until
-- a private, owner-aware recovery flow is added.
drop policy if exists "Claims are viewable by everyone" on public.claims;
drop policy if exists "Anyone can create a claim" on public.claims;

-- Store image objects under the authenticated user's UUID so Storage RLS can
-- prevent cross-account writes and deletion.
drop policy if exists "Authenticated users upload own report images" on storage.objects;
create policy "Authenticated users upload own report images"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'report-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Authenticated users delete own report images" on storage.objects;
create policy "Authenticated users delete own report images"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'report-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
