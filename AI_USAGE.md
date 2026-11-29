# AI usage

OpenAI Codex assisted with assignment analysis, environment checks, backend and frontend implementation, test generation, debugging, and documentation. Work progressed through the user's phase approvals. The implementation uses the assignment, the local API contract, and the installed libraries. The sign-in photo was generated for this project with OpenAI's built-in ImageGen tool.

## Verification and corrections

- Read the full assignment and compared the application against its role, warehouse, testing, and local execution requirements.
- Ran Django checks, migrations on a fresh SQLite file, repeated demo seeding, and the backend test suite. Tests cover CSRF, roles, conflicts, persistence, history, and account revocation.
- In Phase 3, the Django tests passed before a live browser exposed Vite's default Host rewrite. Django rejected legitimate CSRF-protected login requests from the UI port. Set `changeOrigin: false` and added a browser regression test through the real development proxy. Kept Django's origin and CSRF checks enabled.
- In Phase 4, exercised all three demo roles through the real UI, measured map changes between two independent Chromium browser contexts, checked a mobile viewport, and verified password reset and deactivation against an active browser session. Ran the production build and the Playwright suite with a full JSON report.
- A Phase 4 account test generated a username and password in the same UUID-shaped format. Django's similarity validator rejected one generated password. Changed the test password format and kept the validator enabled.
- Before Phase 5, VS Code's TypeScript diagnosed the stylesheet side-effect import. Reproduced it with the workspace compiler, added the standard `vite/client` declaration in `src/vite-env.d.ts`, enabled the check explicitly, then checked VS Code's TypeScript language server and the production build.
- The user reported manually verifying all three roles, navigation and direct-route restrictions, the 5×5 grid, loading and unloading, pallet details and occupancy changes, synchronization between normal and Incognito sessions, refresh persistence, shuttle values, the seven-day dashboard, and user management.
- In Phase 5, reviewed both repositories and expanded coverage for full capacity, required load fields, authenticated CSRF, narrow layouts, and delayed polling. Replaced the public development signing-key fallback with a generated local key and made HTTPS cookie mode require an explicit key. Password fill failures use a generic test error to keep values out of test logs.
- The Phase 5 dependency check found three published advisories for Django REST Framework 3.17.2. Pinned 3.18.3, which includes the security fixes and the subsequent bug-fix release, and tested the new pin in isolated checkouts. [DRF release notes](https://www.django-rest-framework.org/community/release-notes/#318x-series)
- The isolated evaluation rehearsal ran the backend and Chromium suites with disposable accounts. It used separate Git clones, dependency installations, browser cache, and SQLite state. An early evidence collection run stopped at a Windows console encoding issue while printing build output. The collector was updated to write UTF-8 and the rehearsal was rerun.

## Remaining uncertainty

Evaluator verification uses Chromium and SQLite. Phase 6 also tested the Neon adapter and stock transactions in a separate PostgreSQL QA database. The public Render API was checked over HTTPS for database-backed readiness, protected-route rejection, HTTPS redirection and CSRF denial. Codex prepared the same-origin Render build to preserve relative API requests and session and CSRF behaviour. After provisioning, Codex verified all three hosted roles in separate Chromium contexts and compared production warehouse records before and after the authorization checks. Successful stock transactions on the hosted demonstration database remain outside that authentication check.
