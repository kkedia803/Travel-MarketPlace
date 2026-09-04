# Rebuild status

## Phases
| Phase | State |
|---|---|
| 1 Foundation | Built, local checks pass |
| 2 Database | Next |
| 3 Backend and API | Not started |
| 4 Design system | Not started |
| 5 Traveller screens | Not started |
| 6 Operator and admin screens | Not started |
| 7 Hardening | Not started |

## Decisions taken along the way
- The old database is being discarded, so there is no data migration.
- The app restarts from a clean foundation on `revamp`. The previous app stays on `main`.
- Supabase stays. The schema is designed fresh.

## Still open
- Photos need licensed replacements before launch.
- Real Cloudinary, email, CAPTCHA and Google sign-in are untested until launch setup.
