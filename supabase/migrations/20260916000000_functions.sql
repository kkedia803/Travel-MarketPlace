-- State changes. Each function checks who is calling before doing anything.

create function public.touch_updated_at() returns trigger language plpgsql set search_path = '' as
$$ begin new.updated_at := now(); return new; end $$;
create trigger touch before update on public.profiles for each row execute function public.touch_updated_at();
create trigger touch before update on public.operators for each row execute function public.touch_updated_at();
create trigger touch before update on public.trips for each row execute function public.touch_updated_at();
create trigger touch before update on public.bookings for each row execute function public.touch_updated_at();

-- A new account is always a traveller, whatever the signup request says.
create function public.handle_new_user() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, left(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), 120))
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

create function public.require_user() returns uuid language plpgsql stable set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  return auth.uid();
end $$;

create function public.log_action(p_action text, p_entity text, p_id uuid, p_detail jsonb default null)
returns void language sql security definer set search_path = '' as
$$ insert into public.audit_log (actor_id, action, entity, entity_id, detail)
   values (auth.uid(), p_action, p_entity, p_id, p_detail) $$;

-- A departure with requests keeps its date; one with accepted seats cannot be cancelled silently.
create function public.guard_departure() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  -- Server maintenance (no signed-in user) may correct data.
  if auth.uid() is null then return new; end if;
  if new.start_date is distinct from old.start_date
     and exists (select 1 from public.bookings where departure_id = old.id and status in ('requested','accepted')) then
    raise exception 'departure_has_bookings';
  end if;
  if new.status = 'cancelled' and old.status <> 'cancelled'
     and exists (select 1 from public.bookings where departure_id = old.id and status in ('requested','accepted')) then
    raise exception 'departure_has_bookings';
  end if;
  return new;
end $$;
create trigger guard before update on public.departures for each row execute function public.guard_departure();

create function public.apply_operator(
  p_name text, p_slug text, p_about text, p_phone text, p_email text, p_terms_version text
) returns uuid language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.require_user(); v_id uuid;
begin
  insert into public.operators (owner_id, name, slug, about, support_phone, support_email, terms_version)
  values (v_user, p_name, p_slug, p_about, p_phone, p_email, p_terms_version)
  returning id into v_id;
  update public.profiles set role = 'operator' where id = v_user and role = 'traveller';
  perform public.log_action('operator.apply', 'operator', v_id);
  return v_id;
end $$;

create function public.set_operator_status(p_operator uuid, p_status public.verification_status, p_reason text default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  update public.operators set status = p_status,
    status_reason = case when p_status = 'verified' then null else p_reason end
  where id = p_operator;
  if not found then raise exception 'not_found'; end if;
  perform public.log_action('operator.' || p_status, 'operator', p_operator, jsonb_build_object('reason', p_reason));
end $$;

create function public.set_trip_note(p_trip uuid, p_note text) returns void
language sql security definer set search_path = '' as
$$ insert into public.trip_private (trip_id, review_note) values (p_trip, p_note)
   on conflict (trip_id) do update set review_note = excluded.review_note $$;

create function public.submit_trip(p_trip uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.can_edit_trip(p_trip) then raise exception 'forbidden'; end if;
  if not exists (select 1 from public.trip_days where trip_id = p_trip)
     or not exists (select 1 from public.trip_images where trip_id = p_trip)
     or not exists (select 1 from public.trip_inclusions where trip_id = p_trip)
     or not exists (select 1 from public.departures where trip_id = p_trip) then
    raise exception 'trip_incomplete';
  end if;
  update public.trips set status = 'pending_review' where id = p_trip;
  perform public.set_trip_note(p_trip, null);
  perform public.log_action('trip.submit', 'trip', p_trip);
end $$;

create function public.review_trip(p_trip uuid, p_approve boolean, p_note text default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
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

create function public.suspend_trip(p_trip uuid, p_reason text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  if coalesce(trim(p_reason), '') = '' then raise exception 'reason_required'; end if;
  update public.trips set status = 'suspended' where id = p_trip;
  if not found then raise exception 'not_found'; end if;
  perform public.set_trip_note(p_trip, p_reason);
  perform public.log_action('trip.suspend', 'trip', p_trip, jsonb_build_object('reason', p_reason));
end $$;

create function public.set_trip_paused(p_trip uuid, p_paused boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.owns_trip(p_trip) then raise exception 'forbidden'; end if;
  update public.trips
     set status = case when p_paused then 'paused'::public.trip_status else 'approved' end
   where id = p_trip and status = case when p_paused then 'approved'::public.trip_status else 'paused' end;
  if not found then raise exception 'not_allowed'; end if;
end $$;

-- Changes to a live trip wait here; the approved version stays visible.
create function public.propose_revision(p_trip uuid, p_changes jsonb) returns void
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
  insert into public.trip_private (trip_id, pending_revision) values (p_trip, p_changes)
  on conflict (trip_id) do update set pending_revision = excluded.pending_revision;
  perform public.log_action('trip.revision', 'trip', p_trip);
end $$;

create function public.review_revision(p_trip uuid, p_approve boolean, p_note text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare v jsonb;
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  select pending_revision into v from public.trip_private where trip_id = p_trip for update;
  if v is null then raise exception 'not_pending'; end if;
  update public.trips set
    title = case when p_approve then coalesce(v ->> 'title', title) else title end,
    description = case when p_approve then coalesce(v ->> 'description', description) else description end,
    category = case when p_approve then coalesce(v ->> 'category', category) else category end,
    effort = case when p_approve then coalesce(v ->> 'effort', effort) else effort end,
    cancellation_policy = case when p_approve then coalesce(v ->> 'cancellation_policy', cancellation_policy)
                               else cancellation_policy end
  where id = p_trip;
  update public.trip_private set pending_revision = null, review_note = p_note where trip_id = p_trip;
  perform public.log_action(case when p_approve then 'revision.approve' else 'revision.reject' end, 'trip', p_trip);
end $$;

create function public.create_booking(
  p_departure uuid, p_seats int, p_room uuid, p_travellers jsonb, p_phone text, p_key uuid
) returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := public.require_user();
  v_dep public.departures%rowtype;
  v_room_name text;
  v_room_extra int := 0;
  v_unit int;
  v_id uuid;
  v_person jsonb;
begin
  -- The same submit twice returns the same booking.
  perform pg_advisory_xact_lock(hashtextextended(v_user::text || p_key::text, 0));
  select id into v_id from public.bookings where traveller_id = v_user and idempotency_key = p_key;
  if found then return v_id; end if;

  select * into v_dep from public.departures where id = p_departure;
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

  v_unit := round(v_dep.price * (100 - v_dep.discount_percent) / 100.0);
  insert into public.bookings (departure_id, trip_id, traveller_id, seats, room_name, unit_price,
    discount_percent, room_extra, total, contact_phone, idempotency_key, expires_at)
  values (v_dep.id, v_dep.trip_id, v_user, p_seats, v_room_name, v_dep.price, v_dep.discount_percent,
    v_room_extra, (v_unit + v_room_extra) * p_seats, p_phone, p_key, now() + interval '48 hours')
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

create function public.respond_booking(p_booking uuid, p_accept boolean, p_reason text default null)
returns public.booking_status language plpgsql security definer set search_path = '' as $$
declare v public.bookings%rowtype; v_dep public.departures%rowtype; v_to public.booking_status;
begin
  select * into v from public.bookings where id = p_booking for update;
  if not found or not public.owns_trip(v.trip_id) then raise exception 'forbidden'; end if;
  if v.status <> 'requested' then raise exception 'not_allowed'; end if;
  if v.expires_at <= now() then raise exception 'request_expired'; end if;

  if p_accept then
    -- The row lock makes simultaneous accepts take turns, so seats cannot be oversold.
    select * into v_dep from public.departures where id = v.departure_id for update;
    if v_dep.status = 'cancelled' then raise exception 'not_bookable'; end if;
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

create function public.cancel_booking(p_booking uuid, p_note text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare v public.bookings%rowtype; v_start date; v_mine boolean; v_operator boolean;
begin
  select * into v from public.bookings where id = p_booking for update;
  if not found then raise exception 'forbidden'; end if;
  v_mine := v.traveller_id = auth.uid();
  v_operator := public.owns_trip(v.trip_id);
  if not (coalesce(v_mine, false) or v_operator) then raise exception 'forbidden'; end if;
  if not ((v_mine and v.status in ('requested','accepted')) or (v_operator and v.status = 'accepted')) then
    raise exception 'not_allowed';
  end if;
  select start_date into v_start from public.departures where id = v.departure_id;
  if v_start <= (now() at time zone 'Asia/Kolkata')::date then raise exception 'departure_passed'; end if;
  if v_operator and not coalesce(v_mine, false) and coalesce(trim(p_note), '') = '' then
    raise exception 'reason_required';
  end if;

  if v.status = 'accepted' then
    update public.departures set seats_taken = seats_taken - v.seats where id = v.departure_id;
  end if;
  update public.bookings set status = 'cancelled' where id = p_booking;
  insert into public.booking_events (booking_id, from_status, to_status, actor_id, note)
  values (p_booking, v.status, 'cancelled', auth.uid(), p_note);
end $$;

create function public.add_review(p_booking uuid, p_rating int, p_body text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.require_user(); v public.bookings%rowtype; v_id uuid; v_name text;
begin
  select * into v from public.bookings where id = p_booking and traveller_id = v_user;
  if not found or v.status <> 'completed' then raise exception 'not_allowed'; end if;
  select coalesce(nullif(split_part(full_name, ' ', 1), ''), 'Traveller') into v_name
    from public.profiles where id = v_user;
  insert into public.reviews (booking_id, trip_id, author_name, rating, body)
  values (p_booking, v.trip_id, coalesce(v_name, 'Traveller'), p_rating, trim(p_body))
  returning id into v_id;
  return v_id;
end $$;

-- Scheduled jobs (server only).
create function public.run_booking_jobs() returns table (expired int, completed int)
language plpgsql security definer set search_path = '' as $$
declare v_expired int; v_completed int;
begin
  with moved as (
    update public.bookings set status = 'expired'
     where status = 'requested' and expires_at <= now() returning id
  ), logged as (
    insert into public.booking_events (booking_id, from_status, to_status)
    select id, 'requested', 'expired' from moved returning 1
  )
  select count(*) into v_expired from logged;

  with moved as (
    update public.bookings b set status = 'completed'
      from public.departures d, public.trips t
     where b.departure_id = d.id and t.id = b.trip_id and b.status = 'accepted'
       and d.start_date + t.duration_days <= (now() at time zone 'Asia/Kolkata')::date
    returning b.id
  ), logged as (
    insert into public.booking_events (booking_id, from_status, to_status)
    select id, 'accepted', 'completed' from moved returning 1
  )
  select count(*) into v_completed from logged;

  return query select v_expired, v_completed;
end $$;

create function public.check_rate_limit(p_key text, p_limit int, p_window_seconds int)
returns boolean language plpgsql security definer set search_path = '' as $$
declare v_window timestamptz := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);
        v_hits int;
begin
  insert into public.rate_limits (key, window_start) values (p_key, v_window)
  on conflict (key, window_start) do update set hits = public.rate_limits.hits + 1
  returning hits into v_hits;
  return v_hits <= p_limit;
end $$;

revoke execute on all functions in schema public from public;
grant execute on function public.is_admin(), public.my_operator_id(), public.owns_trip(uuid),
  public.can_edit_trip(uuid), public.trip_is_public(uuid), public.has_booking_on(uuid),
  public.can_see_trip(uuid), public.can_see_booking(uuid) to anon, authenticated;
grant execute on function public.apply_operator(text, text, text, text, text, text),
  public.set_operator_status(uuid, public.verification_status, text), public.submit_trip(uuid),
  public.review_trip(uuid, boolean, text), public.suspend_trip(uuid, text), public.set_trip_paused(uuid, boolean),
  public.propose_revision(uuid, jsonb), public.review_revision(uuid, boolean, text),
  public.create_booking(uuid, int, uuid, jsonb, text, uuid), public.respond_booking(uuid, boolean, text),
  public.cancel_booking(uuid, text), public.add_review(uuid, int, text) to authenticated;
grant execute on all functions in schema public to service_role;
