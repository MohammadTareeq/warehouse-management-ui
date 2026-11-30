# Warehouse Management System design

## Scope

The application represents one warehouse with 24 storage cells, the transient transfer cell A1, and one shuttle. A load or unload takes effect immediately. The console gives Admin, Auditor, and Technician users access to the workflows assigned to their roles.

## Data and files

| Data | How it is stored |
| --- | --- |
| Locations | The data migration creates the 25 valid codes. A1 identifies the transfer point. |
| Active pallets | Each pallet belongs to one location through a unique relationship. The database rejects A1, duplicate active pallet numbers, and out-of-range quantities. An unload removes the active row. |
| Stock movement history | Each committed load or unload adds a separate time-stamped event with its storage cell and pallet number. Events remain after the pallet leaves. |
| Shuttle | A singleton row stores identifier, status, and battery percentage. The status is presented as information. Stock operations complete independently of that display. |
| Users and roles | Django stores users, password hashes, sessions, and role-group memberships. A demo binding links each evaluation role to the account managed by the seed command. |

`models.py` defines database rules. `serializers.py` validates requests and formats responses. `permissions.py` controls endpoint access. `views.py` connects those pieces to routes. `services.py` changes stock and calculates reporting data. `accounts.py` manages users and role assignment. The API repository holds the [setup instructions](https://github.com/MohammadTareeq/warehouse-management-api/blob/main/README.md) and [API contract](https://github.com/MohammadTareeq/warehouse-management-api/blob/main/API.md).

## Access

The browser signs in through Django. It receives an HttpOnly session cookie, and it sends a CSRF token for requests that modify data, including login. The API checks for exactly one warehouse role on each protected request. All roles may inspect the map, pallets, and shuttle. Technician and Admin may move stock. Auditor and Admin may view the dashboard. Admin alone may administer warehouse users.

The Admin API can assign Auditor and Technician roles. Admin and privileged Django accounts are protected from role changes, password resets, and deactivation through that API. The explicitly configured seed command provisions and recovers the demo Admin. Deactivation clears usable credentials and password resets invalidate sessions through Django. Requests already authorised before a deactivation can finish. [Django session authentication](https://www.django-rest-framework.org/api-guide/authentication/#sessionauthentication)

## Stock consistency

Load requests require a pallet number, barcode, product name, destination, and whole-number quantity from 1 to 2,147,483,647. The API checks text and length limits and rejects unknown locations and A1. Unload requires both the storage location and the pallet ID. Validation errors identify the field to correct. On a stock conflict, the API returns HTTP 409 and the UI shows the error and refreshes the map.

Each stock change and its movement entry are saved in one database transaction. The stock service serializes writes within this small warehouse. In PostgreSQL, it locks the A1 location row during stock operations. In SQLite, Django starts an `IMMEDIATE` write transaction. One-to-one and unique constraints provide an additional safeguard. When two technicians select the same location, one can succeed and the other receives a conflict. Unload also checks the pallet ID to protect a replacement loaded by another session. [Django database notes](https://docs.djangoproject.com/en/5.2/ref/databases/)

SQLite waits briefly for a writer and reports a retryable conflict if it cannot acquire the lock. Neon PostgreSQL serves the hosted application over certificate-verified TLS. Concurrent stock writes were exercised in an isolated Neon QA database. Production uses a pooled connection for requests and a direct connection for migrations.

## Occupancy history

Today is determined in UTC. The chart uses the seven completed UTC dates immediately preceding today, including days with no movement. Opening occupancy is the net sum of earlier loads and unloads. Each day's events change that count through the close of the day. Free cells equal 24 minus occupied cells. Current occupancy comes from active pallets and can differ from yesterday's closing total.

On an unused warehouse, the seed command creates seven synthetic movements at noon UTC over those dates. The daily occupied counts are 1, 2, 3, 2, 3, 2, and 3, ending with the three seeded active pallets. Subsequent operations extend the ledger. Rerunning seed preserves the ledger and active stock, even after the seeded pallets have left. Counts assume stock writes go through the stock service. Direct database edits can break that relationship.

## Frontend

| Area | Responsibility |
| --- | --- |
| `main.tsx` and `app.tsx` | Start React with the theme, browser router, and authentication provider. Route guards check the current role before mounting a protected page. The operations pages load on demand. |
| `layout/AppLayout.tsx` | Shares the navy navigation, account header, sign-out action, and focusable content area. Narrow viewports use a keyboard-accessible drawer. |
| `api/` | Defines the shapes returned by Django and sends same-origin requests. It maps DRF field errors into form messages and gives stalled requests a timeout. |
| `auth/` | Restores sessions from `/api/auth/me/`, retains the masked CSRF token in memory, and updates access when the session expires or the role changes. |
| `hooks/` | `useResource` owns page data, loading, failure, refresh, and optional polling. `useAction` prevents double submission and exposes general and field-level errors. |
| `components/` | Shares dialogs, input controls, feedback, occupancy cards, and warehouse visualization. Material UI supplies accessible form and dialog primitives. |
| `pages/` | Each page owns its workflow and decides which API data and controls it needs. |

Login checks the API connection and signs in through Django. The **Warehouse map** reads the API's 25 locations and occupancy in one request. The selected cell uses the nested pallet from the same snapshot, keeping the grid and detail consistent. Load lists free storage cells. Unload confirms the location and the pallet ID. Both operations ask for a new map immediately.

The **Shuttle status** page displays the stored identifier, state, and battery level. The **Auditor dashboard** pairs live occupancy cards with a CSS stacked chart for completed UTC days and a current pallet table. **User management** lists warehouse users, exposes permitted account changes in dialogs, and shows administrator accounts as protected. Tables scroll within their own region on narrow screens.

## Browser sessions and polling

Django owns the login cookie. The browser sends it automatically on relative `/api/` requests. The React provider fetches the masked CSRF token before the first write and saves the rotated token returned by login. A CSRF-specific rejection triggers one fresh-token retry. Other rejected writes show the server error. The Vite proxy preserves the incoming Host header so Django can validate the browser's origin.

The provider checks signed-in sessions every four seconds while the page is visible and rechecks on focus. A protected request that receives `403` probes the current user to distinguish session loss from a role restriction. Logout or confirmed session loss aborts session requests and unmounts protected data. The app keeps session and password values out of browser storage.

The map schedules its next read two seconds after the previous read finishes. An immediate refresh cancels the prior read, so an older response cannot restore stale stock. Leaving the page cancels the request and timer. Hidden tabs pause polling and refresh when they become visible. A temporary network failure keeps the last successful map visible with a warning and a retry action.

Local Django uses a fresh signing key per process unless an explicit key is supplied. A local restart may require a new sign-in. SQLite persists stock and accounts. HTTPS cookie mode requires an explicit key so a hosted worker can use a stable secret.

## Hosted routing

The Render Python build checks out a pinned commit from this public UI repository and runs the locked Vite build. Django serves the HTML and static files on the same HTTPS host as the API. Direct visits to known browser routes receive the same HTML and React's guards then check the session. Django handles API routes and unknown paths. The HTML expires immediately so it can reference the latest assets. Vite's fingerprinted JavaScript and CSS can be cached across visits. The two projects keep their separate source repositories and local startup commands. PostgreSQL persists hosted warehouse and account data across Render restarts.

## Trade-offs

- **Polling and WebSockets.** A two-second delay between map reads uses the existing HTTP API and avoids maintaining live connections. Both measured active-session updates met the five-second requirement. Polling still sends requests when stock is unchanged, and slow responses can delay updates. WebSockets would require persistent connections and reconnect handling. [Polling behaviour](#browser-sessions-and-polling) · [Hosted measurements](README.md#deployment-status)
- **SQLite and PostgreSQL.** SQLite gives the evaluator an isolated database file with no server to provision. It allows one database writer at a time. PostgreSQL provides durable hosted storage and row-level locks so unrelated writes can proceed during stock operations. PostgreSQL adds setup for credentials, TLS and connections. [Database setup](https://github.com/MohammadTareeq/warehouse-management-api/blob/main/README.md#postgresql-configuration)
- **Serialized stock writes.** The A1 row lock in PostgreSQL and the `IMMEDIATE` transaction in SQLite order stock updates before the service checks availability and pallet identity. Database constraints reject duplicate active stock, and stock and history commit together. Simultaneous writes to different cells still wait for one another. That cost is acceptable for the 24-cell storage area. [Stock safeguards](#stock-consistency)
- **Django sessions.** A session identifier in an HttpOnly cookie lets Django check each signed-in request and invalidate access after password resets or account deactivation. This avoids a separate token-issuance and refresh system. It requires a shared session store, a stable signing key, HTTPS cookies, and CSRF checks on writes. [Access rules](#access) · [Session handling](#browser-sessions-and-polling)
- **Same-origin hosting.** Serving React and Django from one HTTPS origin keeps cookie handling, relative API requests, and CSRF origin checks on the same host. One service serves both, and a runtime UI change requires updating the frontend pin and redeploying the service. [Hosted routing](#hosted-routing)
- **Free hosting.** Render Free runs the application and Neon Free keeps its data outside Render's filesystem, with no hosting charges for the chosen plans. Idle services can take time to wake, and usage limits constrain capacity and availability. [Render Free limits](https://render.com/docs/free) · [Neon Free limits](https://neon.com/docs/introduction/plans#what-happens-if-i-exceed-my-free-plan-limits)
- **Immediate stock changes.** A load or unload is one database transaction, matching the brief's immediate change in occupancy and transient use of A1. The application records the result at commit. Physical movement would need equipment status and recovery for partially completed moves.

## Deferred work

Optional extensions include physical shuttle integration, live telemetry, battery and charging simulation, and animated movement. WebSocket or event-driven updates, support for multiple warehouses and shuttles, richer historical reports, and expanded production monitoring would become useful as the system grows. The current assignment requires the single warehouse, stored shuttle readings, and seven-day chart described above.
