# Sample trips

Twelve test listings with researched day-by-day plans and typical prices. Each description says it is
a sample and not open for real bookings. Dates, seat counts and pickup points are made up.

1. Put your three `CLOUDINARY_*` values in `.env.local`.
2. `node --env-file=.env.local scripts/make-sample-trips.mjs <seller email> <whatsapp number>`
   downloads the photos, uploads them to Cloudinary and writes the SQL.
3. Run `sample-trips.sql` in the Supabase SQL editor.
4. Commit and push `public/samples/credits.json`.

`sample-trips.sql` holds an email address and phone number, so it is ignored by git.
To remove the samples later: `delete from public.trips where slug like 'sample-%';`
