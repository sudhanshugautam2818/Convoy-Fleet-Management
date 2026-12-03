# Convoy — Fleet Management System

[![Node.js](https://img.shields.io/badge/Node.js-22%2B-339933?logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![React](https://img.shields.io/badge/React-UI-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-Frontend-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![Express](https://img.shields.io/badge/Express-4.x-000000?logo=express&logoColor=white)](https://expressjs.com/)
[![SQLite](https://img.shields.io/badge/SQLite-node%3Asqlite-003B57?logo=sqlite&logoColor=white)](https://nodejs.org/api/sqlite.html)

Convoy is a full-stack fleet operations application for tracking vehicles, trips, maintenance work, fuel records, and service reminders. It pairs a React dashboard with a JSON REST API built using Express and SQLite. Authentication uses JWTs, while role checks control access to protected operations.

The repository includes fictional seed data and a static demo mode so the dashboard can be explored locally. It does not implement AI or machine learning features.

## Project objectives and problem statement

Fleet teams often keep vehicle availability, trip history, service work, and fuel costs in separate records. That makes it harder to see which vehicles are ready, which need attention, and how operating costs accumulate.

Convoy brings those records into one small operations workspace. Its goals are to:

- Keep vehicle status and odometer information in a central inventory.
- Record trip, maintenance, and fuel activity against vehicles.
- Highlight service intervals and open work orders.
- Summarize fleet availability and per-vehicle costs.
- Restrict operational actions by user role and retain an append-only activity log.

## Key features

- **Fleet overview:** vehicle availability, service reminders, recent trip activity, and fuel spend.
- **Vehicle inventory:** searchable vehicle list with registration, make, type, odometer, and status.
- **Trip records:** record routes and odometer readings, with server-side availability and odometer checks.
- **Service jobs:** create maintenance jobs and complete them with cost and notes.
- **Fuel log:** record litres, cost, date, and odometer; view per-vehicle fuel and cost summaries.
- **Service alerts:** identify vehicles due by distance or elapsed time and list open jobs.
- **Role-based API access:** officer, mechanic, and driver permissions.
- **Audit trail:** record mutation metadata in an append-only SQLite table.
- **Demo experience:** explore the dashboard using fictional in-browser data or sign in to the seeded API.

## Technology stack

| Area | Technologies |
| --- | --- |
| Frontend | React, Vite, JavaScript, CSS |
| Backend | Node.js 22+, Express 4 |
| Database | SQLite through Node's built-in `node:sqlite` API |
| Authentication | JSON Web Tokens (`jsonwebtoken`), password hashing (`bcryptjs`) |
| API tests | Node.js test runner, Supertest |

## System architecture

```mermaid
flowchart LR
    User[Officer, mechanic, or driver] --> Browser[React dashboard<br/>Vite development server :5280]
    Browser -->|/api requests, JSON, Bearer JWT| Proxy[Vite API proxy]
    Proxy --> API[Express REST API<br/>Node.js :4200]
    API --> Auth[JWT authentication<br/>and role authorization]
    API --> SQLite[(SQLite database<br/>node:sqlite)]
    Seed[Seed script] --> SQLite
    Tests[Node test runner<br/>Supertest] --> API
```

During development, Vite proxies requests beginning with `/api` to the API on port `4200`. The API creates or opens a local SQLite database; by default it is `server/convoy.sqlite` when started from the `server` package directory.

## User roles and permissions

All API routes except `POST /api/auth/login` require a valid bearer token. The API enforces roles on protected mutations and reads.

| Role | Permissions |
| --- | --- |
| **Officer** | List, create, and update vehicles; view all trips and fuel entries; record fuel; create and complete service jobs; view audit history. |
| **Mechanic** | View trips; view, create, and complete service jobs; view vehicle, alert, fuel, summary, and dashboard data. |
| **Driver** | View own trip records; create trips; view fuel entries related to their trips and record related fuel; view vehicle, alert, summary, and dashboard data. |

The backend is the authority for access control. The current frontend presents the same navigation to each signed-in role and relies on the API to accept or reject operations.

## Database schema and relationships

The schema is created in `server/db.js`. Foreign key checks are enabled when the database opens.

```mermaid
erDiagram
    USERS ||--o{ TRIPS : records
    USERS ||--o{ AUDIT : performs
    VEHICLES ||--o{ TRIPS : used_for
    VEHICLES ||--o{ SERVICE_JOBS : receives
    VEHICLES ||--o{ FUEL : records

    USERS {
        integer id PK
        text username UK
        text passwordHash
        text role
    }
    VEHICLES {
        integer id PK
        text regNo UK
        text type
        text make
        real odometer
        text status
        real lastServiceOdo
        text lastServiceDate
    }
    TRIPS {
        integer id PK
        integer userId FK
        integer vehicleId FK
        text fromPlace
        text toPlace
        real startOdo
        real endOdo
        text date
        text closedAt
    }
    SERVICE_JOBS {
        integer id PK
        integer vehicleId FK
        text kind
        text notes
        text status
        real cost
        text createdAt
        text completedAt
    }
    FUEL {
        integer id PK
        integer vehicleId FK
        real litres
        real cost
        real odometer
        text date
    }
    AUDIT {
        integer id PK
        integer userId FK
        text username
        text action
        text entity
        integer entityId
        text details
        text createdAt
    }
```

Each trip, service job, and fuel record belongs to a vehicle. Trips also reference the driver who recorded them. Audit entries retain the actor username and can reference a user. Database triggers reject updates and deletes to the audit table.

## REST API

Base URL: `http://localhost:4200/api` (the web app uses the Vite proxy). Requests and responses use JSON. Send `Authorization: Bearer <token>` after login, except for the login request. Most errors use `{ "error": "message" }`.

### Authentication and shared reads

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/auth/login` | Public | Accepts `{ "username": "officer1", "password": "pass1234" }`; returns `{ token, user }`. Token expires in 12 hours. |
| `GET` | `/me` | Authenticated | Returns the current `{ user }`. |
| `GET` | `/vehicles` | Authenticated | Lists vehicle fields: `id`, `regNo`, `type`, `make`, `odometer`, `status`. |
| `GET` | `/trips` | Authenticated | Lists all trips for officers/mechanics; drivers receive their own trips. |
| `GET` | `/alerts` | Authenticated | Returns `{ dueForService, openJobs }`. Service due is based on 5,000 km since service or more than 180 days. |
| `GET` | `/fuel` | Authenticated | Lists fuel entries; drivers receive entries associated with vehicles on their trips. |
| `GET` | `/vehicles/:id/summary` | Authenticated | Returns distance, fuel volume/efficiency, fuel cost, service cost, and total cost. |
| `GET` | `/dashboard` | Authenticated | Returns counts for `available`, `onTrip`, `inService`, `dueForService`, and `openJobs`. |

### Mutations and restricted reads

| Method | Endpoint | Access | Request body / result |
| --- | --- | --- | --- |
| `POST` | `/vehicles` | Officer | `{ "regNo", "type", "make", "odometer", "status?" }`; creates a vehicle. Status defaults to `available`. |
| `PATCH` | `/vehicles/:id` | Officer | Any of `regNo`, `type`, `make`, `odometer`, `status`; updates the vehicle. Odometer cannot decrease. |
| `POST` | `/trips` | Driver | `{ "vehicleId", "from", "to", "startOdo", "endOdo", "date" }`; creates a trip and updates vehicle odometer. |
| `GET` | `/service-jobs` | Officer, mechanic | Lists service jobs. |
| `POST` | `/service-jobs` | Officer, mechanic | `{ "vehicleId", "kind", "notes?" }`; creates an open job and marks the vehicle `in_service`. |
| `POST` | `/service-jobs/:id/complete` | Officer, mechanic | `{ "cost", "notes?" }`; completes the job and returns the vehicle to `available`. |
| `POST` | `/fuel` | Officer, driver | `{ "vehicleId", "litres", "cost", "odometer", "date?" }`; drivers must relate the entry to one of their trips. |
| `GET` | `/audit` | Officer | Lists audit records, newest first. There are no API update or delete routes for audit entries. |

Typical status codes include `201` for created records, `400` for invalid input, `401` for missing or invalid authentication, `403` for insufficient role access, `404` for missing records, and `409` for conflicts such as duplicate registrations or unavailable vehicles.

**Trip form limitation:** the API requires both `startOdo` and `endOdo`, but the current web form only collects `startOdo`. As a result, creating a trip from the current UI can fail validation until the form is updated to collect the end reading. The REST endpoint accepts the full payload shown above.

## Project folder structure

```text
convoy/
├── docs/
│   └── CONTRACT.md          # API contract notes
├── server/
│   ├── app.js                # Express routes, authentication, role checks
│   ├── db.js                 # SQLite schema and database setup
│   ├── index.js              # API server entry point
│   ├── seed.js               # Fictional demo accounts and fleet data
│   ├── package.json
│   └── test/
│       └── api.test.js       # API tests with in-memory SQLite
├── web/
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js        # Dev server and /api proxy
│   └── src/
│       ├── main.jsx          # React app and dashboard views
│       └── styles.css        # Application styling
└── README.md
```

## Prerequisites and installation

- macOS with Terminal.
- Node.js **22 or later** and npm.
- Git, if cloning the repository.

Clone the repository and install both packages from the project root:

```bash
git clone <repository-url>
cd convoy
npm --prefix server install
npm --prefix web install
```

## Run on macOS

1. Confirm Node.js is version 22 or later:

   ```bash
   node --version
   npm --version
   ```

2. Install dependencies if you have not already:

   ```bash
   npm --prefix server install
   npm --prefix web install
   ```

3. Create the local fictional database. This command clears existing rows in its configured database before inserting sample data:

   ```bash
   npm --prefix server run seed
   ```

   The default database file is `server/convoy.sqlite`.

4. Open a terminal in the project root, set a private JWT secret, and start the API:

   ```bash
   export JWT_SECRET="$(openssl rand -hex 32)"
   npm --prefix server run dev
   ```

   The API listens on `http://localhost:4200` by default.

5. Open a second terminal in the project root and start the web app:

   ```bash
   npm --prefix web run dev
   ```

6. Visit [http://localhost:5280](http://localhost:5280). Vite forwards `/api` requests to the API at port `4200`.

Optional production builds and server start command:

```bash
npm --prefix web run build
npm --prefix server start
```

## Demo login

The login screen offers **Continue with demo data**, which opens a static, fictional dashboard preview in the browser. This mode does not persist changes to the API.

For API-backed access, seed the database and use one of these sample accounts. All seeded accounts share the password `pass1234`.

| Role | Username |
| --- | --- |
| Officer | `officer1` |
| Mechanic | `mech1` |
| Driver | `driver1`, `driver2`, `driver3`, or `driver4` |

These credentials are for local demonstration only. Do not reuse them in a deployed environment.

## Dashboard and screenshots

The Overview dashboard summarizes vehicle availability and service reminders, and links to recent trips, alerts, fleet status, and fuel activity. The other views cover vehicles, trips, service jobs, fuel records, alerts, and the audit trail.

No dashboard screenshot is currently committed in this repository. After running the app locally, capture the Overview screen and add the image to the repository (for example, `docs/screenshots/dashboard.png`), then embed it here:

```markdown
![Convoy fleet dashboard](docs/screenshots/dashboard.png)
```

## Testing

Run the backend API tests from the project root:

```bash
npm --prefix server test
```

The suite uses Node's built-in test runner, Supertest, and an in-memory SQLite database. It covers login and authentication failures, role boundaries, vehicle creation, trip constraints, service job completion, audit entries, fuel, summaries, alerts, and dashboard counts. The frontend package currently defines a production build script but no separate frontend test script.

## Security considerations

- Passwords for seeded users are stored as bcrypt hashes. The sample password itself is intentionally public and is only suitable for local demos.
- Login issues JWT bearer tokens that expire after 12 hours. The API can read `JWT_SECRET` from the environment; always set a strong private value outside local development.
- All API routes other than login require authentication. Role checks protect officer and mechanic operations.
- The audit table is append-only at the SQLite level through update and delete triggers. This is an application safeguard, not a tamper-proof external audit service.
- Keep `.env` files, production secrets, and real fleet or driver data out of version control. Use access controls and backups appropriate to any real deployment.
- The development server and seeded accounts are intended for local evaluation, not direct production use.

## Future enhancements

- Complete and validate the trip lifecycle in the UI, including end odometer capture and trip status handling.
- Add edit/update and completion actions to the relevant dashboard views where supported by the API.
- Add API pagination, filtering, and stronger input validation for larger fleets.
- Add frontend tests and end-to-end tests for role-specific workflows.
- Add deployment configuration, production logging, database backup guidance, and operational monitoring.
- Add captured dashboard screenshots and short usage walkthroughs.

## Author credits

Project history credits **Git-of-abhay** for the original application and README, with **Sudhanshu Gautam** contributing subsequent repository updates.
