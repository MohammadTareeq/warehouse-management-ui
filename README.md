# Warehouse Management UI

Warehouse operations console built with React, TypeScript, Material UI, and Django REST Framework. It includes a shared floor map, pallet loading and unloading, shuttle status, an auditor dashboard, and administrator account management.

See [DESIGN.md](DESIGN.md), [AI_USAGE.md](AI_USAGE.md), the [UI repository](https://github.com/MohammadTareeq/warehouse-management-ui), the [API repository](https://github.com/MohammadTareeq/warehouse-management-api), and the [API contract](https://github.com/MohammadTareeq/warehouse-management-api/blob/main/API.md).

## Hosted setup

The production build uses the same Render hostname for the browser UI and Django API. The backend build script pins a full UI commit and uses its npm lockfile. The API connects to durable Neon PostgreSQL storage. The browser uses relative `/api/` requests for Django sessions and CSRF. [Render deployment instructions](https://github.com/MohammadTareeq/warehouse-management-api/blob/main/README.md#render-backend-deployment)

- [Hosted warehouse application](https://warehouse-management-api-jfe2.onrender.com/)
- [Browser login](https://warehouse-management-api-jfe2.onrender.com/login)
- [Hosted API readiness](https://warehouse-management-api-jfe2.onrender.com/api/health/)

The API base is `https://warehouse-management-api-jfe2.onrender.com/api/`. The live release pins UI commit `9f8f709068986bc0c6443740999af8905727b7eb`. Later UI commits for this submission update documentation. The browser application, assets, dependency lockfile, and test code match the pinned commit.

The hosted demo accounts are `demo_admin`, `demo_auditor` and `demo_technician`.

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

The final evaluator regression recorded **30 passing Django tests** and **8 passing Chromium tests**, with zero failures or skips. The Chromium report records zero flaky tests. The fallback URL profile also passed both connection tests. TypeScript checking and the Vite production build passed.

- [Verification instructions and tested revisions](docs/verification/README.md)
- [Full Playwright JSON report](docs/verification/playwright-results.json)
- [Django regression output](docs/verification/django-test-results.txt)

## Deployment status

All three hosted demo accounts signed in in independent Chromium sessions. Hosted verification covered role permissions, CSRF, session restoration, logout, user administration, and stock operations. Previously measured hosted Technician-to-Auditor synchronization was **1.936 seconds for load** and **1.438 seconds for unload**, within the five-second requirement. Those timings were measured with active sessions. Neon PostgreSQL persists the warehouse data across service restarts.

## Known limitations

- Render Free sleeps after 15 idle minutes. The first request after sleep can take about a minute. Render and Neon free-tier quotas and provider incidents can affect availability. [Render Free limits](https://render.com/docs/free) · [Neon Free limits](https://neon.com/docs/introduction/plans#what-happens-if-i-exceed-my-free-plan-limits)
- The map polls while visible. Update times depend on the request duration and polling interval. Local evaluation uses SQLite with a database-wide write lock, and production uses PostgreSQL with a row lock for warehouse writes. [Engineering trade-offs](DESIGN.md#trade-offs)
- The demo models one 5×5 warehouse and one shuttle. Each stock change is immediate. The shuttle view displays stored status and battery values. The chart starts with synthetic history, and its ledger grows as real application operations occur. [Optional future work](DESIGN.md#deferred-work)
- The published Playwright run passed all eight tests. A later default rerun timed out on the account lifecycle case. A single-worker rerun with a longer general timeout passed all eight and kept the five-second synchronization assertion. [Verification details](docs/verification/README.md#environment-and-results)
- One inactive synthetic QA account remains to preserve its role membership and a stored session reference.

## Attribution

The frontend uses React, React Router, Material UI and its icon package, and Playwright. OpenAI ImageGen generated the warehouse-aisle photo for this project. [React](https://react.dev/) · [React Router](https://reactrouter.com/) · [Material UI](https://mui.com/material-ui/) · [Playwright](https://playwright.dev/)
