# Sample trips

Twelve test listings with researched day-by-day plans and typical prices. Each description says it is
a sample and not open for real bookings. Dates, seat counts and pickup points are made up.

1. `node scripts/make-sample-trips.mjs <seller email> <whatsapp number>`
2. Look through `public/samples/`, then commit and push that folder.
3. Once the site has deployed, run `sample-trips.sql` in the Supabase SQL editor.

`sample-trips.sql` holds an email address and phone number, so it is ignored by git.
To remove the samples later: `delete from public.trips where slug like 'sample-%';`
