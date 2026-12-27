-- DESTRUCTIVE. Removes the OLD TracoIt tables and all their data from an existing project.
-- Run once, in the Supabase SQL editor, only after you have a backup, and before
-- applying the migrations in supabase/migrations/.
-- Login accounts in auth.users are not deleted.
begin;
do $$ begin
  if to_regclass('public.operators') is not null then
    raise exception 'The new schema is already installed. Running this now would delete it.';
  end if;
end $$;
drop view if exists public.packages_with_avg_rating_monthly_booking;
drop table if exists public.reviews, public.bookings, public.package_features,
  public.packages, public.contact_submissions, public.profiles cascade;
drop function if exists public.handle_new_user() cascade;
commit;
-- After the migrations, give accounts that already exist a profile:
--   insert into public.profiles (id) select id from auth.users on conflict do nothing;
-- Then make yourself admin:
--   update public.profiles set role = 'admin' where id = (select id from auth.users where email = 'YOUR EMAIL');
