# AI usage

OpenAI Codex assisted with assignment analysis, environment checks, backend and frontend implementation, test generation, debugging, and documentation. The implementation uses the assignment, the local API contract, and the installed libraries. OpenAI ImageGen generated the sign-in photo for this project.

## Verification and corrections

- Read the full assignment and compared the application against its role, warehouse, testing, and local execution requirements.
- Ran Django checks, migrations on a fresh SQLite file, repeated demo seeding, and the backend test suite. Tests cover CSRF, roles, conflicts, persistence, history, and account revocation.
- Live browser testing exposed Vite's Host rewrite when Django rejected a legitimate CSRF-protected login through the UI port. Set `changeOrigin: false` and added a browser regression test through the development proxy. Django's origin and CSRF checks stayed enabled.
- Exercised all three demo roles through the real UI, measured map changes between two independent Chromium contexts, checked a mobile viewport, and verified password reset and deactivation against an active session. Ran the production build and Playwright with a full JSON report.
- Django's similarity validator rejected a generated password that shared the test username's UUID-like format. Changed the test password format and kept the validator enabled.
- Reproduced a stylesheet import diagnostic with the workspace TypeScript compiler. Added the standard `vite/client` declaration in `src/vite-env.d.ts`, enabled the check explicitly, and verified it with the TypeScript language server and production build.
- The user reported manually verifying all three roles, navigation and direct-route restrictions, the 5×5 grid, loading and unloading, pallet details and occupancy changes, synchronization between normal and Incognito sessions, refresh persistence, shuttle values, the seven-day dashboard, and user management.
- Expanded regression coverage for full capacity, required load fields, authenticated CSRF, narrow layouts, and delayed polling. Replaced the public development signing-key fallback with a generated local key and made HTTPS cookie mode require an explicit key. Password fill failures use a generic test error to keep values out of test logs.
- Dependency review found three published advisories for Django REST Framework 3.17.2. Pinned 3.18.3, which includes the security fixes and a subsequent bug-fix release, and tested the pin in isolated checkouts. [DRF release notes](https://www.django-rest-framework.org/community/release-notes/#318x-series)
- The isolated evaluation rehearsal ran the backend and Chromium suites with disposable accounts. It used separate Git clones, dependency installations, browser cache, and SQLite state. An early evidence collection run stopped at a Windows console encoding issue while printing build output. The collector was updated to write UTF-8 and the rehearsal was rerun.

## Hosted and database verification

Evaluator verification uses Chromium and SQLite. A separate PostgreSQL integration run tested the Neon adapter, migrations, and concurrent stock writes. Five Chromium cases passed on the first run and three timed out. A single-worker profile with longer general waits passed all eight while keeping the five-second synchronization assertion.

Codex prepared the Render Python build and Gunicorn startup, pinned the UI source, and used same-origin routing for sessions and CSRF. Hosted testing completed an Admin load, unload, and temporary-user lifecycle. Manual password changes later prevented two official demo logins with the stored credentials. With the owner's approval, the original passwords were restored, all three roles signed in again in separate Chromium contexts, and hosted synchronization passed.

## Known verification limits

Synchronization timings describe active sessions. Free-tier cold starts and provider availability vary. The [published verification evidence](docs/verification/README.md) identifies the tested revisions and the limits of the local regression run.
