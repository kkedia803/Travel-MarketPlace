-- Admin and operator accounts are working accounts: only travellers request seats.
create function public.guard_booking_role() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is not null and (select role from public.profiles where id = new.traveller_id) <> 'traveller' then
    raise exception 'traveller_only';
  end if;
  return new;
end $$;
create trigger role_check before insert on public.bookings for each row execute function public.guard_booking_role();
revoke execute on function public.guard_booking_role() from public, anon, authenticated;
