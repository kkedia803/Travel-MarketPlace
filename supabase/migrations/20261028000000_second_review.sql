-- Fixes from the second independent review.

-- A query string or fragment on a site path breaks image rendering, so it is not allowed.
alter table public.trip_images drop constraint trip_images_url_check;
alter table public.trip_images add constraint trip_images_url_check
  check (url ~ '^https://res\.cloudinary\.com/' or url ~ '^/[^/\\?#][^?#\\]*$');

-- Authors keep sight of their own review even after it is hidden.
create policy read_own on public.reviews for select to authenticated
  using (exists (select 1 from public.bookings b where b.id = booking_id and b.traveller_id = auth.uid()));

-- The request limit also holds for calls made straight to the database API.
create function public.guard_booking_rate() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is not null and (
    select count(*) from public.bookings
     where traveller_id = new.traveller_id and created_at > now() - interval '1 hour') >= 10 then
    raise exception 'rate_limited';
  end if;
  return new;
end $$;
create trigger rate before insert on public.bookings for each row execute function public.guard_booking_rate();
revoke execute on function public.guard_booking_rate() from public, anon, authenticated;
