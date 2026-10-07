-- Fixes from an independent review of the access and booking rules.

-- New functions must never be callable by default. The per-schema form does not override
-- Postgres's global default, so it has to be revoked globally.
alter default privileges revoke execute on functions from public;

-- Stricter values.
alter table public.operators add constraint operators_logo_url_check
  check (logo_url is null or logo_url ~ '^(https://res\.cloudinary\.com/|/[^/\\])');
alter table public.trip_images drop constraint trip_images_url_check;
alter table public.trip_images add constraint trip_images_url_check
  check (url ~ '^(https://res\.cloudinary\.com/|/[^/\\])');
alter table public.bookings add constraint bookings_phone_digits check (contact_phone ~ '[0-9]{4}');
alter table public.booking_travellers add constraint travellers_not_blank check (
  char_length(trim(full_name)) >= 2 and char_length(trim(emergency_name)) >= 2 and emergency_phone ~ '[0-9]{4}');

-- One open request per traveller per departure, whatever happens concurrently.
create unique index bookings_one_active on public.bookings (departure_id, traveller_id)
  where status in ('requested', 'accepted');

-- Private operator columns: signed-in users see the same public columns as visitors.
revoke select on public.operators from authenticated;
grant select (id, name, slug, about, logo_url, support_phone, status, created_at) on public.operators to authenticated;

create function public.my_operator() returns setof public.operators
language sql stable security definer set search_path = '' as
$$ select * from public.operators where owner_id = auth.uid() $$;

create function public.pending_operators() returns setof public.operators
language sql stable security definer set search_path = '' as
$$ select * from public.operators where status = 'pending' and public.is_admin() order by created_at $$;

-- A verified name is what travellers trust, so it cannot be swapped afterwards.
create function public.guard_operator() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.name is distinct from old.name and old.status <> 'pending' and auth.uid() is not null and not public.is_admin() then
    raise exception 'name_locked';
  end if;
  return new;
end $$;
create trigger guard before update on public.operators for each row execute function public.guard_operator();

-- A suspended operator loses access to travellers' details.
create or replace function public.can_see_booking(p_booking uuid) returns boolean
language sql stable security definer set search_path = '' as
$$ select exists (
     select 1 from public.bookings b
       join public.trips t on t.id = b.trip_id
       join public.operators o on o.id = t.operator_id
      where b.id = p_booking
        and (b.traveller_id = auth.uid() or public.is_admin() or (o.owner_id = auth.uid() and o.status <> 'suspended'))) $$;

create function public.decline_open_requests(p_trip uuid, p_reason text) returns void
language sql security definer set search_path = '' as $$
  with moved as (
    update public.bookings set status = 'declined', decline_reason = p_reason
     where trip_id = p_trip and status = 'requested' returning id
  )
  insert into public.booking_events (booking_id, from_status, to_status, actor_id, note)
  select id, 'requested', 'declined', auth.uid(), p_reason from moved
$$;

create or replace function public.set_operator_status(p_operator uuid, p_status public.verification_status, p_reason text default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  update public.operators set status = p_status,
    status_reason = case when p_status = 'verified' then null else p_reason end
  where id = p_operator;
  if not found then raise exception 'not_found'; end if;
  if p_status <> 'verified' then
    perform public.decline_open_requests(id, 'This operator is not currently accepting bookings.')
      from public.trips where operator_id = p_operator;
  end if;
  perform public.log_action('operator.' || p_status, 'operator', p_operator, jsonb_build_object('reason', p_reason));
end $$;

create or replace function public.suspend_trip(p_trip uuid, p_reason text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  if coalesce(trim(p_reason), '') = '' then raise exception 'reason_required'; end if;
  update public.trips set status = 'suspended' where id = p_trip;
  if not found then raise exception 'not_found'; end if;
  perform public.set_trip_note(p_trip, p_reason);
  perform public.decline_open_requests(p_trip, 'This trip is no longer available.');
  perform public.log_action('trip.suspend', 'trip', p_trip, jsonb_build_object('reason', p_reason));
end $$;

-- Lifting a suspension leaves the trip paused; the operator chooses when it goes live.
create function public.unsuspend_trip(p_trip uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  update public.trips set status = 'paused' where id = p_trip and status = 'suspended';
  if not found then raise exception 'not_allowed'; end if;
  perform public.set_trip_note(p_trip, null);
  perform public.log_action('trip.unsuspend', 'trip', p_trip);
end $$;

create function public.set_review_hidden(p_review uuid, p_hidden boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  if p_hidden is null then raise exception 'not_allowed'; end if;
  update public.reviews set hidden = p_hidden where id = p_review;
  if not found then raise exception 'not_found'; end if;
  perform public.log_action(case when p_hidden then 'review.hide' else 'review.show' end, 'review', p_review);
end $$;

create or replace function public.review_trip(p_trip uuid, p_approve boolean, p_note text default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  if p_approve is null then raise exception 'not_allowed'; end if;
  if p_approve and not exists (select 1 from public.trips t join public.operators o on o.id = t.operator_id
                               where t.id = p_trip and o.status = 'verified') then
    raise exception 'operator_not_verified';
  end if;
  if not p_approve and coalesce(trim(p_note), '') = '' then raise exception 'reason_required'; end if;
  update public.trips
     set status = case when p_approve then 'approved'::public.trip_status else 'rejected' end,
         published_at = case when p_approve then coalesce(published_at, now()) else published_at end
   where id = p_trip and status = 'pending_review';
  if not found then raise exception 'not_pending'; end if;
  perform public.set_trip_note(p_trip, p_note);
  perform public.log_action(case when p_approve then 'trip.approve' else 'trip.reject' end, 'trip', p_trip,
                            jsonb_build_object('note', p_note));
end $$;

-- The admin approves exactly the proposal they read.
alter table public.trip_private add column revision_id uuid;

create or replace function public.propose_revision(p_trip uuid, p_changes jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare v_key text;
begin
  if not public.owns_trip(p_trip) then raise exception 'forbidden'; end if;
  for v_key in select jsonb_object_keys(p_changes) loop
    if v_key not in ('title','description','category','effort','cancellation_policy') then
      raise exception 'unknown_field';
    end if;
  end loop;
  if not exists (select 1 from public.trips where id = p_trip and status in ('approved','paused')) then
    raise exception 'not_allowed';
  end if;
  insert into public.trip_private (trip_id, pending_revision, revision_id) values (p_trip, p_changes, gen_random_uuid())
  on conflict (trip_id) do update set pending_revision = excluded.pending_revision, revision_id = excluded.revision_id;
  perform public.log_action('trip.revision', 'trip', p_trip);
end $$;

drop function public.review_revision(uuid, boolean, text);
create function public.review_revision(p_trip uuid, p_revision uuid, p_approve boolean, p_note text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare v jsonb; v_id uuid;
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  if p_approve is null then raise exception 'not_allowed'; end if;
  select pending_revision, revision_id into v, v_id from public.trip_private where trip_id = p_trip for update;
  if v is null then raise exception 'not_pending'; end if;
  if v_id is distinct from p_revision then raise exception 'revision_changed'; end if;
  if p_approve then
    update public.trips set
      title = coalesce(v ->> 'title', title),
      description = coalesce(v ->> 'description', description),
      category = coalesce(v ->> 'category', category),
      effort = coalesce(v ->> 'effort', effort),
      cancellation_policy = coalesce(v ->> 'cancellation_policy', cancellation_policy)
    where id = p_trip;
  end if;
  update public.trip_private set pending_revision = null, revision_id = null, review_note = p_note where trip_id = p_trip;
  perform public.log_action(case when p_approve then 'revision.approve' else 'revision.reject' end, 'trip', p_trip);
end $$;

-- The traveller states the date and total they saw; a change in between is refused.
drop function public.create_booking(uuid, int, uuid, jsonb, text, uuid);
create function public.create_booking(
  p_departure uuid, p_seats int, p_room uuid, p_travellers jsonb, p_phone text, p_key uuid,
  p_expected_total int, p_expected_date date
) returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := public.require_user();
  v_dep public.departures%rowtype;
  v_room_name text;
  v_room_extra int := 0;
  v_total int;
  v_id uuid;
  v_person jsonb;
begin
  -- Requests from one person for one departure take turns.
  perform pg_advisory_xact_lock(hashtextextended(v_user::text || p_departure::text, 0));
  select id into v_id from public.bookings where traveller_id = v_user and idempotency_key = p_key;
  if found then return v_id; end if;

  -- The share lock makes a concurrent date change or cancellation wait for this request.
  select * into v_dep from public.departures where id = p_departure for share;
  if not found or not public.trip_is_public(v_dep.trip_id) or v_dep.status <> 'open' then
    raise exception 'not_bookable';
  end if;
  if v_dep.start_date <= (now() at time zone 'Asia/Kolkata')::date then raise exception 'departure_passed'; end if;
  if public.owns_trip(v_dep.trip_id) then raise exception 'own_trip'; end if;
  if p_seats is null or p_seats < 1 or p_seats > 20 then raise exception 'invalid_seats'; end if;
  if p_seats > v_dep.capacity - v_dep.seats_taken then raise exception 'not_enough_seats'; end if;
  if jsonb_typeof(p_travellers) is distinct from 'array' or jsonb_array_length(p_travellers) <> p_seats then
    raise exception 'travellers_mismatch';
  end if;
  if exists (select 1 from public.bookings where traveller_id = v_user and departure_id = p_departure
             and status in ('requested','accepted')) then
    raise exception 'already_requested';
  end if;
  if p_room is not null then
    select name, extra_price into v_room_name, v_room_extra
      from public.room_options where id = p_room and trip_id = v_dep.trip_id;
    if not found then raise exception 'invalid_room'; end if;
  end if;

  v_total := (round(v_dep.price * (100 - v_dep.discount_percent) / 100.0)::int + v_room_extra) * p_seats;
  if p_expected_total is distinct from v_total or p_expected_date is distinct from v_dep.start_date then
    raise exception 'price_changed';
  end if;

  insert into public.bookings (departure_id, trip_id, traveller_id, seats, room_name, unit_price,
    discount_percent, room_extra, total, contact_phone, idempotency_key, expires_at)
  values (v_dep.id, v_dep.trip_id, v_user, p_seats, v_room_name, v_dep.price, v_dep.discount_percent,
    v_room_extra, v_total, p_phone, p_key, now() + interval '48 hours')
  returning id into v_id;

  for v_person in select * from jsonb_array_elements(p_travellers) loop
    if coalesce((v_person ->> 'consent')::boolean, false) is not true then raise exception 'consent_required'; end if;
    insert into public.booking_travellers (booking_id, full_name, age, emergency_name, emergency_phone)
    values (v_id, v_person ->> 'full_name', (v_person ->> 'age')::smallint,
            v_person ->> 'emergency_name', v_person ->> 'emergency_phone');
  end loop;

  insert into public.booking_events (booking_id, to_status, actor_id) values (v_id, 'requested', v_user);
  return v_id;
end $$;

create or replace function public.respond_booking(p_booking uuid, p_accept boolean, p_reason text default null)
returns public.booking_status language plpgsql security definer set search_path = '' as $$
declare v public.bookings%rowtype; v_dep public.departures%rowtype; v_to public.booking_status;
begin
  select * into v from public.bookings where id = p_booking for update;
  if not found or not public.owns_trip(v.trip_id) then raise exception 'forbidden'; end if;
  if p_accept is null or v.status <> 'requested' then raise exception 'not_allowed'; end if;
  if v.expires_at <= now() then raise exception 'request_expired'; end if;

  if p_accept then
    if not exists (select 1 from public.trips t join public.operators o on o.id = t.operator_id
                   where t.id = v.trip_id and t.status in ('approved','paused') and o.status = 'verified') then
      raise exception 'not_bookable';
    end if;
    -- The row lock makes simultaneous accepts take turns, so seats cannot be oversold.
    select * into v_dep from public.departures where id = v.departure_id for update;
    if v_dep.status = 'cancelled' then raise exception 'not_bookable'; end if;
    if v_dep.start_date <= (now() at time zone 'Asia/Kolkata')::date then raise exception 'departure_passed'; end if;
    if v.seats > v_dep.capacity - v_dep.seats_taken then raise exception 'not_enough_seats'; end if;
    update public.departures set seats_taken = seats_taken + v.seats where id = v.departure_id;
    v_to := 'accepted';
  else
    if coalesce(trim(p_reason), '') = '' then raise exception 'reason_required'; end if;
    v_to := 'declined';
  end if;

  update public.bookings set status = v_to, decline_reason = case when p_accept then null else p_reason end
   where id = p_booking;
  insert into public.booking_events (booking_id, from_status, to_status, actor_id, note)
  values (p_booking, v.status, v_to, auth.uid(), p_reason);
  return v_to;
end $$;

revoke execute on function public.my_operator(), public.pending_operators(), public.guard_operator(),
  public.decline_open_requests(uuid, text), public.unsuspend_trip(uuid), public.set_review_hidden(uuid, boolean),
  public.review_revision(uuid, uuid, boolean, text),
  public.create_booking(uuid, int, uuid, jsonb, text, uuid, int, date) from public, anon, authenticated;
grant execute on function public.my_operator(), public.pending_operators(), public.unsuspend_trip(uuid),
  public.set_review_hidden(uuid, boolean), public.review_revision(uuid, uuid, boolean, text),
  public.create_booking(uuid, int, uuid, jsonb, text, uuid, int, date) to authenticated;
grant execute on all functions in schema public to service_role;
