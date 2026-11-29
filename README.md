# Warehouse Management UI

Warehouse operations console built with React, TypeScript, Material UI, and Django REST Framework. It includes a shared floor map, pallet loading and unloading, shuttle status, an auditor dashboard, and administrator account management.

See [DESIGN.md](DESIGN.md), [AI_USAGE.md](AI_USAGE.md), the [UI repository](https://github.com/MohammadTareeq/warehouse-management-ui), the [API repository](https://github.com/MohammadTareeq/warehouse-management-api), and the [API contract](https://github.com/MohammadTareeq/warehouse-management-api/blob/main/API.md).

## Hosted setup

The production build uses the same Render hostname for the browser UI and Django API. The backend build script pins a full UI commit and uses its npm lockfile. The API connects to durable Neon PostgreSQL storage. The browser uses relative `/api/` requests for Django sessions and CSRF. [Render deployment instructions](https://github.com/MohammadTareeq/warehouse-management-api/blob/main/README.md#render-backend-deployment)

- [Hosted warehouse application](https://warehouse-management-api-jfe2.onrender.com/)
- [Browser login](https://warehouse-management-api-jfe2.onrender.com/login)
- [Hosted API readiness](https://warehouse-management-api-jfe2.onrender.com/api/health/)

The API base is `https://warehouse-management-api-jfe2.onrender.com/api/`. The live release pins UI commit `9f8f709068986bc0c6443740999af8905727b7eb`. Later UI commits for this submission update documentation. The browser application, assets, dependency lockfile, and test code match the pinned commit.

The hosted demo accounts are `demo_admin`, `demo_auditor` and `demo_technician`. Render Free sleeps after 15 idle minutes. The first request after it sleeps can take about a minute. [Render Free instance limitations](https://render.com/docs/free)

## Local setup

Use Node.js 22.12 or newer in the 22.x series and Python 3.14 for the API. The local run used Node.js 22.22.0, npm 10.9.4, and Python 3.14.10. Start the API first using the [API setup README](https://github.com/MohammadTareeq/warehouse-management-api/blob/main/README.md), then install and start the UI from its repository root.

The evaluator supplies six credential variables. Set the same values in the shell that runs Django's `seed_demo` and in the shell that runs Playwright. For manual runs, provide disposable local values.

| Role | Demo username for hosting | Local username variable | Local password variable |
| --- | --- | --- | --- |
| Admin | `demo_admin` | `EVAL_ADMIN_USERNAME` | `EVAL_ADMIN_PASSWORD` |
| Auditor | `demo_auditor` | `EVAL_AUDITOR_USERNAME` | `EVAL_AUDITOR_PASSWORD` |
| Technician | `demo_technician` | `EVAL_TECHNICIAN_USERNAME` | `EVAL_TECHNICIAN_PASSWORD` |

Install the API requirements in a Python virtual environment and run these commands from the API repository root. The evaluator sets `SQLITE_PATH` and supplies the credentials before seeding. The seed command preserves existing warehouse stock on repeat runs.

```sh
python -m pip install -r requirements.txt
python manage.py migrate --noinput
python manage.py seed_demo
python manage.py runserver 127.0.0.1:8000 --noreload
```

```sh
npm install
npm start
```

In Windows PowerShell, use `npm.cmd` if `npm` is blocked by the shell's script policy. Open the URL printed by Vite. The default is `http://127.0.0.1:5173/login`. Vite forwards the browser's `/api/` requests and preserves the Host header so Django can check the browser origin during CSRF validation. `.env.example` lists optional local Vite settings.

| Environment variable | Purpose |
| --- | --- |
| `HOST` | UI server address. Defaults to `127.0.0.1`. |
| `PORT` | UI server port. Defaults to `5173`. |
| `API_BASE_URL` | Django origin for the Vite proxy. Falls back to `VITE_API_BASE_URL`, then `http://127.0.0.1:8000`. The evaluator also supplies the Create React App alias `REACT_APP_API_BASE_URL`. This project reads the Vite alias. |
| `UI_BASE_URL` | Browser test destination. Falls back to `BASE_URL`, then `http://127.0.0.1:5173`. |
| `PLAYWRIGHT_JSON_OUTPUT_FILE` | Full Playwright JSON report path. Defaults to `playwright-report/results.json`. |

## Build and test

```sh
npx playwright install chromium
npm run build
npm test
```

Start both servers before `npm test` and point the suite at an isolated evaluation database and the matching disposable demo accounts. The suite uses Chromium, reads demo credentials from the environment, and writes a full JSON report. It covers API connectivity and CSRF, login and logout, role restrictions, stock validation, cross-session updates, account management, narrow viewports, and polling. Fault tests delay or interrupt map requests to check recovery. Workflow tests use the real API. Successful stock scenarios unload their own pallets, and the account test leaves its uniquely named account deactivated.

Phase 5 recorded **22 passing backend tests** and **8 passing Chromium tests**, with zero failures or skips in the positive suites. The stricter TypeScript check and production build passed. A technician's load and unload appeared in a separate auditor browser context within five seconds. The rehearsal used newly generated environment credentials and an isolated SQLite database. Local evaluator evidence is in the ignored `playwright-report/phase-5/` directory.

Phase 6D ran Django and React locally against an isolated Neon PostgreSQL branch. Django passed 25 tests. The first Chromium run passed five tests and timed out on three while waiting for multi-step workflows and pending responses. A temporary QA profile used one worker, a 90-second default test timeout, and a 15-second default assertion timeout. The explicit five-second synchronization assertions stayed in effect. The rerun passed all eight cases, with the observer seeing the load in **2.611 seconds** and unload in **1.036 seconds**. The checked-in Playwright configuration and evaluator command use their original defaults.

The final evaluator rehearsal on the release code recorded **30 passing Django tests** and **8 passing Chromium tests** through Vite, with zero failures and skips in those suites. The Chromium fallback profile passed both connection tests. TypeScript checking and the Vite production build passed. An earlier Phase 6F run also passed all eight Chromium cases with Django serving the production bundle.

## Deployment status

Phase 6G checked all three hosted demo roles in separate Chromium contexts. It covered login, API permissions, role navigation, session restoration, logout and CSRF. Final hosted Admin checks exercised a temporary pallet load and unload and the full temporary user lifecycle. The original stock remained in Neon PostgreSQL. The separate submission report records final credential and availability checks.

## Attribution

The frontend uses React, React Router, Material UI and its icon package, and Playwright. OpenAI ImageGen generated the warehouse-aisle photo for this project. [React](https://react.dev/) · [React Router](https://reactrouter.com/) · [Material UI](https://mui.com/material-ui/) · [Playwright](https://playwright.dev/)
