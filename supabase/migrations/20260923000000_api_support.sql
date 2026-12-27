-- Search and atomic content saving. Both run with the caller's rights, so row level security applies.

create function public.search_trips(
  p_destination text default null, p_city text default null, p_category text default null,
  p_max_price int default null, p_from date default null, p_to date default null,
  p_sort text default 'soonest', p_limit int default 24, p_offset int default 0
) returns table (
  trip_id uuid, slug text, title text, category text, effort text, duration_days smallint,
  duration_nights smallint, destination text, operator_name text, operator_slug text, image_url text,
  departure_id uuid, start_date date, city text, price int, discount_percent smallint,
  final_price int, date_count bigint, inclusions text[], total_count bigint
) language sql stable security invoker set search_path = '' as $$
  with matches as (
    select d.trip_id, d.id as departure_id, d.start_date, c.name as city, d.price, d.discount_percent,
           round(d.price * (100 - d.discount_percent) / 100.0)::int as final_price
      from public.departures d
      join public.cities c on c.id = d.city_id
     where d.status = 'open'
       and d.seats_taken < d.capacity
       and d.start_date > (now() at time zone 'Asia/Kolkata')::date
       and (p_city is null or c.slug = p_city)
       and (p_from is null or d.start_date >= p_from)
       and (p_to is null or d.start_date <= p_to)
  ), priced as (
    select * from matches where p_max_price is null or final_price <= p_max_price
  ), first_date as (
    select distinct on (trip_id) priced.*, count(*) over (partition by trip_id) as date_count
      from priced order by trip_id, start_date, final_price
  )
  select t.id, t.slug, t.title, t.category, t.effort, t.duration_days, t.duration_nights, ds.name,
         o.name, o.slug,
         (select i.url from public.trip_images i where i.trip_id = t.id order by i.position, i.id limit 1),
         f.departure_id, f.start_date, f.city, f.price, f.discount_percent, f.final_price, f.date_count,
         array(select x.kind from public.trip_inclusions x where x.trip_id = t.id and x.included order by x.kind),
         count(*) over ()
    from first_date f
    join public.trips t on t.id = f.trip_id and t.status = 'approved'
    join public.operators o on o.id = t.operator_id and o.status = 'verified'
    join public.destinations ds on ds.id = t.destination_id
   where (p_destination is null or ds.slug = p_destination)
     and (p_category is null or t.category = p_category)
   order by
     case when p_sort = 'price_low' then f.final_price end asc,
     case when p_sort = 'price_high' then f.final_price end desc,
     f.start_date asc, t.id
   limit least(greatest(p_limit, 1), 48) offset greatest(p_offset, 0)
$$;

-- Replaces a trip's itinerary, photos, inclusions and rooms in one transaction.
create function public.save_trip_content(p_trip uuid, p_content jsonb) returns void
language plpgsql security invoker set search_path = '' as $$
begin
  if not public.can_edit_trip(p_trip) then raise exception 'forbidden'; end if;

  if p_content ? 'days' then
    delete from public.trip_days where trip_id = p_trip;
    insert into public.trip_days (trip_id, day_number, title, description)
    select p_trip, ordinality, value ->> 'title', value ->> 'description'
      from jsonb_array_elements(p_content -> 'days') with ordinality;
  end if;
  if p_content ? 'images' then
    delete from public.trip_images where trip_id = p_trip;
    insert into public.trip_images (trip_id, url, alt, position)
    select p_trip, value ->> 'url', coalesce(value ->> 'alt', ''), ordinality
      from jsonb_array_elements(p_content -> 'images') with ordinality;
  end if;
  if p_content ? 'inclusions' then
    delete from public.trip_inclusions where trip_id = p_trip;
    insert into public.trip_inclusions (trip_id, kind, included, detail)
    select p_trip, value ->> 'kind', coalesce((value ->> 'included')::boolean, true), value ->> 'detail'
      from jsonb_array_elements(p_content -> 'inclusions');
  end if;
  if p_content ? 'rooms' then
    delete from public.room_options where trip_id = p_trip;
    insert into public.room_options (trip_id, name, extra_price)
    select p_trip, value ->> 'name', (value ->> 'extraPrice')::int
      from jsonb_array_elements(p_content -> 'rooms');
  end if;
end $$;

revoke execute on function public.search_trips(text, text, text, int, date, date, text, int, int),
  public.save_trip_content(uuid, jsonb) from public;
grant execute on function public.search_trips(text, text, text, int, date, date, text, int, int) to anon, authenticated, service_role;
grant execute on function public.save_trip_content(uuid, jsonb) to authenticated, service_role;
