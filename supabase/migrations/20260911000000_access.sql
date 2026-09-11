-- Who can see and change what. Table grants decide which columns are writable;
-- row level security decides which rows. State changes go through functions.

create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin') $$;

create function public.my_operator_id() returns uuid
language sql stable security definer set search_path = '' as
$$ select id from public.operators where owner_id = auth.uid() $$;

create function public.owns_trip(p_trip uuid) returns boolean
language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.trips t join public.operators o on o.id = t.operator_id
                  where t.id = p_trip and o.owner_id = auth.uid()) $$;

-- Content may be edited directly only while the trip is not live.
create function public.can_edit_trip(p_trip uuid) returns boolean
language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.trips t join public.operators o on o.id = t.operator_id
                  where t.id = p_trip and o.owner_id = auth.uid() and t.status in ('draft','rejected')) $$;

create function public.trip_is_public(p_trip uuid) returns boolean
language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.trips t join public.operators o on o.id = t.operator_id
                  where t.id = p_trip and t.status = 'approved' and o.status = 'verified') $$;

create function public.has_booking_on(p_trip uuid) returns boolean
language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.bookings where trip_id = p_trip and traveller_id = auth.uid()) $$;

create function public.can_see_trip(p_trip uuid) returns boolean
language sql stable security definer set search_path = '' as
$$ select public.trip_is_public(p_trip) or public.owns_trip(p_trip)
       or public.has_booking_on(p_trip) or public.is_admin() $$;

create function public.can_see_booking(p_booking uuid) returns boolean
language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.bookings b where b.id = p_booking
                  and (b.traveller_id = auth.uid() or public.owns_trip(b.trip_id) or public.is_admin())) $$;

grant execute on function public.is_admin(), public.my_operator_id(), public.owns_trip(uuid),
  public.can_edit_trip(uuid), public.trip_is_public(uuid), public.has_booking_on(uuid),
  public.can_see_trip(uuid), public.can_see_booking(uuid) to anon, authenticated;

do $$
declare t text;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
end $$;

grant usage on schema public to anon, authenticated;

-- reference data
grant select on public.cities, public.destinations to anon, authenticated;
create policy read_all on public.cities for select using (true);
create policy read_all on public.destinations for select using (true);

-- profiles: private
grant select on public.profiles to authenticated;
grant update (full_name, phone) on public.profiles to authenticated;
create policy own_read on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_admin());
create policy own_update on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- operators: verified ones are public
grant select (id, name, slug, about, logo_url, support_phone, status, created_at) on public.operators to anon;
grant select on public.operators to authenticated;
grant update (name, about, logo_url, support_phone, support_email) on public.operators to authenticated;
create policy public_read on public.operators for select
  using (status = 'verified' or owner_id = auth.uid() or public.is_admin());
create policy own_update on public.operators for update to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());

-- trips
grant select on public.trips to anon, authenticated;
grant insert (operator_id, destination_id, slug, title, description, category, effort, duration_days,
  duration_nights, group_size_max, cancellation_policy) on public.trips to authenticated;
grant update (destination_id, title, description, category, effort, duration_days, duration_nights,
  group_size_max, cancellation_policy) on public.trips to authenticated;
grant delete on public.trips to authenticated;
create policy trips_read on public.trips for select
  using (public.trip_is_public(id) or operator_id = public.my_operator_id()
         or public.has_booking_on(id) or public.is_admin());
create policy trips_insert on public.trips for insert to authenticated
  with check (operator_id = public.my_operator_id());
create policy trips_update on public.trips for update to authenticated
  using (operator_id = public.my_operator_id() and status in ('draft','rejected'))
  with check (operator_id = public.my_operator_id());
create policy trips_delete on public.trips for delete to authenticated
  using (operator_id = public.my_operator_id() and status = 'draft');

grant select on public.trip_private to authenticated;
create policy read_owner on public.trip_private for select to authenticated
  using (public.owns_trip(trip_id) or public.is_admin());

-- trip content
do $$
declare t text;
begin
  foreach t in array array['trip_days','trip_images','trip_inclusions','room_options'] loop
    execute format('grant select on public.%I to anon, authenticated', t);
    execute format('grant insert, update, delete on public.%I to authenticated', t);
    execute format('create policy read_visible on public.%I for select using (public.can_see_trip(trip_id))', t);
    execute format('create policy edit_insert on public.%I for insert to authenticated with check (public.can_edit_trip(trip_id))', t);
    execute format('create policy edit_update on public.%I for update to authenticated using (public.can_edit_trip(trip_id)) with check (public.can_edit_trip(trip_id))', t);
    execute format('create policy edit_delete on public.%I for delete to authenticated using (public.can_edit_trip(trip_id))', t);
  end loop;
end $$;

-- departures: price, date and seats can change without re-approval
grant select on public.departures to anon, authenticated;
grant insert (trip_id, city_id, start_date, price, discount_percent, capacity, pickup_point, status)
  on public.departures to authenticated;
grant update (start_date, price, discount_percent, capacity, pickup_point, status)
  on public.departures to authenticated;
grant delete on public.departures to authenticated;
create policy read_visible on public.departures for select using (public.can_see_trip(trip_id));
create policy own_insert on public.departures for insert to authenticated with check (public.owns_trip(trip_id));
create policy own_update on public.departures for update to authenticated
  using (public.owns_trip(trip_id)) with check (public.owns_trip(trip_id));
create policy own_delete on public.departures for delete to authenticated using (public.owns_trip(trip_id));

-- bookings and their details: read only; changes go through functions
grant select on public.bookings, public.booking_travellers, public.booking_events to authenticated;
create policy read_party on public.bookings for select to authenticated
  using (traveller_id = auth.uid() or public.owns_trip(trip_id) or public.is_admin());
create policy read_party on public.booking_travellers for select to authenticated
  using (public.can_see_booking(booking_id));
create policy read_party on public.booking_events for select to authenticated
  using (public.can_see_booking(booking_id));

grant select on public.reviews to anon, authenticated;
create policy read_visible on public.reviews for select
  using ((not hidden and public.can_see_trip(trip_id)) or public.is_admin());

grant select, delete on public.wishlists to authenticated;
grant insert (trip_id) on public.wishlists to authenticated;
create policy own_all on public.wishlists for all to authenticated
  using (traveller_id = auth.uid()) with check (traveller_id = auth.uid() and public.trip_is_public(trip_id));

grant select on public.contact_messages, public.audit_log to authenticated;
create policy admin_read on public.contact_messages for select to authenticated using (public.is_admin());
create policy admin_read on public.audit_log for select to authenticated using (public.is_admin());
