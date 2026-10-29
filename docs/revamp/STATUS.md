# Rebuild status

## Phases
All seven are built. Local checks pass: lint, types, build, 23 unit, 57 database, 14 API and 36 browser
tests, and a dependency audit with no known vulnerabilities.

| Phase | Tag |
|---|---|
| 1 Foundation | `phase-1-done` |
| 2 Database | `phase-2-done` |
| 3 Backend and API | `phase-3-done` |
| 4 Design system | `phase-4-done` |
| 5 Traveller screens | `phase-5-done` |
| 6 Operator and admin screens | `phase-6-done` |
| 7 Hardening | `phase-7-done` |

## Not verified
- CI on GitHub has not run.
- Real Supabase project, Cloudinary, email delivery, Google sign-in, real phones and Safari.
- Speed was measured on a local build with a simulated slow phone, not on real hosting.

## Known gaps
- No CAPTCHA on the contact form (it is rate limited).
- Bookings made by calling the database API directly are limited but send no email.
- No operator screen to change a logo, or to change a departure's date or pickup point.
- Listing steps are one page with sections, not a step-by-step wizard.
- Legal pages are drafts. Photos in `public/placeholder/` must be replaced.
