# Launch checklist

## Before

1. **Database.** Take a backup (below). On a project that still has the old tables, run
   `supabase/reset-old-schema.sql` once, then `npx supabase db push --remote`.
2. **First admin.** Sign up on the site, then in the SQL editor:
   `update public.profiles set role = 'admin' where id = (select id from auth.users where email = 'you@example.com');`
3. **Accounts that existed before:** `insert into public.profiles (id) select id from auth.users on conflict do nothing;`
4. **Supabase Auth settings.** Turn on email confirmation and leaked-password protection and secure
   password change (so a password cannot be changed from an old session), set the
   site URL, add `<site>/auth/callback` as a redirect URL, configure Google sign-in, set your own SMTP.
5. **Environment variables** on the host: everything in `.env.example`.
6. **Email** (Resend or another provider): verify the sender domain.
7. **Cloudinary:** upload one photo through the operator screens.
8. **Bot protection.** The contact form is rate limited but has no CAPTCHA. Turn on CAPTCHA in
   Supabase Auth for sign-up.
9. **Content.** Replace every photo in `public/placeholder/`. Have the legal pages reviewed.
10. **Scheduled job.** `vercel.json` runs `/api/jobs/bookings` daily; set `CRON_SECRET`.

## After the deploy

- `GET /api/health` answers.
- Sign up, request a seat, accept it as the operator, and check both emails.

## Rollback

Redeploy the previous build. If a later database migration goes wrong, restore the backup into a
new project and point the site at it.

# Backup and restore

The free Supabase plan does not keep downloadable backups. Weekly, and before every migration:

```bash
pg_dump "$DB_URL" -Fc -f tracoit-$(date +%F).dump
```

Test a restore into an empty database:

```bash
pg_restore --no-owner -d "$TEST_DB_URL" tracoit-YYYY-MM-DD.dump
```

`pg_restore` reports a few "must be member of role supabase_admin" errors, which can be ignored.
This was rehearsed on the local stack: row counts and access rules matched.

Dumps contain personal data. Keep them private and out of the repository.
Photos are stored in Cloudinary and are not part of a database backup.
