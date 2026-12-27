# TracoIt

A marketplace for group and backpacking trips: travellers compare departures from
different operators and request seats.

## Run it

Needs Node 22 or newer.

```bash
npm ci
cp .env.example .env.local   # fill in your Supabase values
npm run dev
```

## Checks

```bash
npm run check      # lint, types, unit tests, build
npm run test:e2e   # browser tests (run `npm run build` first)
npm run db:start   # local Supabase, needs Docker
npm run test:db    # access rules and booking rules
npm run test:api   # the API, against a server built on the local stack
```

## Database

The schema lives in `supabase/migrations/`. To move an existing project that still has the
old tables, take a backup, run `supabase/reset-old-schema.sql` once, then apply the migrations.

The rebuild is tracked in `docs/revamp/STATUS.md`. The previous app is on the `main` branch.
