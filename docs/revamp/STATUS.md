# Rebuild status

## Phases
| Phase | State |
|---|---|
| 1 Foundation | Built, local checks pass |
| 2 Database | Built and independently reviewed; findings fixed |
| 3 Backend and API | Built, 14 API tests pass locally |
| 4 Design system | Built, accessibility scan passes |
| 5 Traveller screens | Built, browser tests pass on phone and desktop |
| 6 Operator and admin screens | Built, end to end story passes on phone and desktop |
| 7 Hardening | Not started |

## Decisions taken along the way
- The old database is being discarded, so there is no data migration.
- The app restarts from a clean foundation on `revamp`. The previous app stays on `main`.
- Supabase stays. The schema is designed fresh.

- Proposed edits and review notes live in a private table (`trip_private`).

## Still open
- GitHub push is not authorised yet, so CI has not run.
- Photos need licensed replacements before launch.
- Real Cloudinary, email, CAPTCHA and Google sign-in are untested until launch setup.
