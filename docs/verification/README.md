# Verification evidence

These files come from executed tests against isolated clean checkouts. The [Playwright JSON report](playwright-results.json) is from the successful evaluator run with the default `npm test` command. The [Django terminal output](django-test-results.txt) is from the documentation review regression. Both runs exercised API revision `e39423b453806d3daa8ac11bdef628f88f8ec08b` and UI revision `cdb711123bdc5c4c008d51edfa6ce227fab4e2f8`. The release changes after these revisions are documentation and verification evidence.

## Environment and results

| Check | Actual result |
| --- | --- |
| Django regression | 30 passed, zero failures or skips, exit 0 |
| Playwright evaluator report | 8 passed, zero failures, skips or flaky tests, exit 0 |
| Review Chromium rerun | 8 passed, zero failures, skips or flaky tests, exit 0 |
| Runtimes | Python 3.14.10, Node.js 22.22.0, npm 10.9.4 |
| Browser and database | Chromium 159.0.8154.6, fresh temporary SQLite database through `SQLITE_PATH`, disposable evaluation accounts |

The Django suite covers stock validation and constraints, concurrency and rollback, sessions and role permissions, occupancy history, seed repeatability, and file-backed persistence. Chromium runs through the real Vite development proxy and Django API. It covers login and CSRF, stock and cross-session synchronization, user administration, mobile layouts, and delayed or failed map polling.

During the documentation review, the default-profile rerun passed seven browser cases and reached the 30-second test timeout in the account lifecycle case. A separate clean-database rerun passed all eight using `npm test -- --workers=1 --timeout=60000`. The explicit five-second synchronization assertion still applied. Local load and unload took 934 ms and 2,066 ms. Both fallback connectivity tests, TypeScript checking and the production build also passed. The evaluator command remains `npm test`.

## Reproduce the evaluator checks

Follow the [API setup](https://github.com/MohammadTareeq/warehouse-management-api/blob/main/README.md#local-setup) and [UI setup](../../README.md#local-setup). Use a new temporary SQLite path and the six disposable evaluation variables from the setup instructions. Keep these values in the process environment.

From the API repository, with its Python environment active:

```sh
python -m pip install -r requirements.txt
python manage.py check
python manage.py makemigrations --check --dry-run
python manage.py migrate --noinput
python manage.py seed_demo
python manage.py test --noinput -v 2
python manage.py runserver 127.0.0.1:8000 --noreload
```

From the UI repository, install dependencies and Chromium, then start Vite in its own terminal. Set `API_BASE_URL` to the running API origin if its port differs from 8000. Use the same disposable credentials in the shell running Playwright.

```sh
npm install
npx playwright install chromium
npm start
```

In a separate UI terminal, set `UI_BASE_URL` or `BASE_URL` for a custom Vite port. Set `PLAYWRIGHT_JSON_OUTPUT_FILE` to choose the generated report path.

```sh
npm run build
npm test
```

## Publication and limits

The full Playwright JSON structure is retained. Machine-local checkout prefixes were replaced with `<isolated-checkout>` and the absolute Node executable path was reduced to `node.exe`. Test assertions, outcomes, durations, and statistics were preserved. The Django artifact contains only the requested test command and its output. Both artifacts were scanned for credential values and patterns, private paths, personal emails, debug payloads, and attachments before publication.

The local evidence does not measure production availability or performance during cold starts. The [hosted results](../../README.md#deployment-status) describe separate browser checks of the live demo.
