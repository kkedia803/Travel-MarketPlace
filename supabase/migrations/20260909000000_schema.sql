-- TracoIt schema. Money is whole rupees. Trip dates are calendar dates.

-- Nothing is reachable by the API roles unless a later statement grants it.
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;

create type public.user_role as enum ('traveller', 'operator', 'admin');
create type public.verification_status as enum ('pending', 'verified', 'rejected', 'suspended');
create type public.trip_status as enum ('draft', 'pending_review', 'approved', 'rejected', 'paused', 'suspended');
create type public.departure_status as enum ('open', 'closed', 'cancelled');
create type public.booking_status as enum ('requested', 'accepted', 'declined', 'expired', 'cancelled', 'completed');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text check (char_length(full_name) <= 120),
  phone text check (phone ~ '^\+?[0-9 ]{8,16}$'),
  role public.user_role not null default 'traveller',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.operators (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references public.profiles (id) on delete cascade,
  name text not null check (char_length(name) between 2 and 80),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  about text check (char_length(about) <= 2000),
  logo_url text,
  support_phone text not null check (support_phone ~ '^\+?[0-9 ]{8,16}$'),
  support_email text not null check (char_length(support_email) <= 254),
  status public.verification_status not null default 'pending',
  status_reason text,
  terms_version text not null,
  terms_accepted_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.cities (
  id smallint generated always as identity primary key,
  slug text not null unique,
  name text not null unique
);

create table public.destinations (
  id int generated always as identity primary key,
  slug text not null unique,
  name text not null,
  region text,
  country text not null default 'India'
);

create table public.trips (
  id uuid primary key default gen_random_uuid(),
  operator_id uuid not null references public.operators (id) on delete restrict,
  destination_id int not null references public.destinations (id),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null check (char_length(title) between 5 and 120),
  description text not null check (char_length(description) between 20 and 5000),
  category text not null check (category in
    ('weekend','mountains','treks','desert','beaches','pilgrimage','heritage','backpacking','international')),
  effort text not null default 'easy' check (effort in ('easy','moderate','hard')),
  duration_days smallint not null check (duration_days between 1 and 60),
  duration_nights smallint not null check (duration_nights between 0 and 60),
  group_size_max smallint check (group_size_max between 1 and 200),
  cancellation_policy text not null check (char_length(cancellation_policy) between 10 and 3000),
  status public.trip_status not null default 'draft',
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index trips_operator_idx on public.trips (operator_id);
create index trips_listing_idx on public.trips (destination_id, category) where status = 'approved';

-- Admin notes and proposed edits: visible only to the operator and admins.
create table public.trip_private (
  trip_id uuid primary key references public.trips (id) on delete cascade,
  review_note text,
  pending_revision jsonb
);

create table public.trip_days (
  trip_id uuid not null references public.trips (id) on delete cascade,
  day_number smallint not null check (day_number between 1 and 60),
  title text not null check (char_length(title) between 2 and 120),
  description text check (char_length(description) <= 2000),
  primary key (trip_id, day_number)
);

create table public.trip_images (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips (id) on delete cascade,
  url text not null check (url ~ '^(https://res\.cloudinary\.com/|/)'),
  alt text not null default '',
  position smallint not null default 0
);
create index trip_images_trip_idx on public.trip_images (trip_id, position);

create table public.trip_inclusions (
  trip_id uuid not null references public.trips (id) on delete cascade,
  kind text not null check (kind in
    ('stay','meals','transport','captain','first_aid','tickets','camping','luggage','trek_lead')),
  included boolean not null default true,
  detail text check (char_length(detail) <= 200),
  primary key (trip_id, kind)
);

create table public.room_options (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips (id) on delete cascade,
  name text not null check (char_length(name) between 2 and 40),
  extra_price int not null default 0 check (extra_price >= 0),
  unique (trip_id, name)
);

create table public.departures (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips (id) on delete cascade,
  city_id smallint not null references public.cities (id),
  start_date date not null,
  price int not null check (price between 1 and 1000000),
  discount_percent smallint not null default 0 check (discount_percent between 0 and 90),
  capacity smallint not null check (capacity between 1 and 200),
  seats_taken smallint not null default 0 check (seats_taken >= 0),
  pickup_point text not null check (char_length(pickup_point) between 2 and 200),
  status public.departure_status not null default 'open',
  created_at timestamptz not null default now(),
  unique (trip_id, city_id, start_date),
  check (seats_taken <= capacity)
);
create index departures_search_idx on public.departures (city_id, start_date) where status = 'open';

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  request_no text not null unique default 'TR-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10)),
  departure_id uuid not null references public.departures (id) on delete restrict,
  trip_id uuid not null references public.trips (id) on delete restrict,
  traveller_id uuid not null references public.profiles (id) on delete restrict,
  seats smallint not null check (seats between 1 and 20),
  status public.booking_status not null default 'requested',
  room_name text,
  unit_price int not null,
  discount_percent smallint not null,
  room_extra int not null default 0,
  total int not null,
  contact_phone text not null check (contact_phone ~ '^\+?[0-9 ]{8,16}$'),
  idempotency_key uuid not null,
  expires_at timestamptz not null,
  decline_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (traveller_id, idempotency_key)
);
create index bookings_traveller_idx on public.bookings (traveller_id, created_at desc);
create index bookings_trip_idx on public.bookings (trip_id, status);
create index bookings_departure_idx on public.bookings (departure_id);

create table public.booking_travellers (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings (id) on delete cascade,
  full_name text not null check (char_length(full_name) between 2 and 120),
  age smallint not null check (age between 1 and 100),
  emergency_name text not null check (char_length(emergency_name) between 2 and 120),
  emergency_phone text not null check (emergency_phone ~ '^\+?[0-9 ]{8,16}$'),
  consent_at timestamptz not null default now()
);
create index booking_travellers_booking_idx on public.booking_travellers (booking_id);

create table public.booking_events (
  id bigint generated always as identity primary key,
  booking_id uuid not null references public.bookings (id) on delete cascade,
  from_status public.booking_status,
  to_status public.booking_status not null,
  actor_id uuid,
  note text,
  created_at timestamptz not null default now()
);
create index booking_events_booking_idx on public.booking_events (booking_id, id);

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null unique references public.bookings (id) on delete cascade,
  trip_id uuid not null references public.trips (id) on delete cascade,
  author_name text not null,
  rating smallint not null check (rating between 1 and 5),
  body text not null check (char_length(body) between 3 and 2000),
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create index reviews_trip_idx on public.reviews (trip_id, created_at desc);

create table public.wishlists (
  traveller_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  trip_id uuid not null references public.trips (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (traveller_id, trip_id)
);

create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 120),
  email text not null check (char_length(email) <= 254),
  subject text not null check (char_length(subject) between 1 and 160),
  message text not null check (char_length(message) between 10 and 5000),
  created_at timestamptz not null default now()
);

create table public.audit_log (
  id bigint generated always as identity primary key,
  actor_id uuid,
  action text not null,
  entity text not null,
  entity_id uuid,
  detail jsonb,
  created_at timestamptz not null default now()
);

create table public.rate_limits (
  key text not null,
  window_start timestamptz not null,
  hits int not null default 1,
  primary key (key, window_start)
);
