-- Keep item photos in a private bucket. Signed URLs are issued only for images
-- currently referenced by a public report; write/delete access is owner-scoped
-- by migration 002.
do $$
begin
  if not exists (select 1 from storage.buckets where id = 'report-images') then
    raise exception 'Expected Supabase Storage bucket report-images to exist';
  end if;
end;
$$;

update storage.buckets
set public = false,
    file_size_limit = 5242880,
    allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/gif']::text[]
where id = 'report-images';

drop policy if exists "Report images are readable for public reports" on storage.objects;
create policy "Report images are readable for public reports"
  on storage.objects for select
  to anon, authenticated
  using (
    bucket_id = 'report-images'
    and exists (
      select 1
      from public.reports
      where reports.image_path = storage.objects.name
    )
  );
