# InsightFlow AI architecture

## Current structure

```text
backend/
  app.js                 Express setup, middleware, health checks, startup
  db/db.js               Shared Prisma client and PostgreSQL connection
  prisma/schema.prisma   Relational PostgreSQL schema
  models/User.js         Prisma-backed user repository
  models/Dataset.js      Prisma-backed dataset repository
  controllers/analyticsController.js
                          Dataset-owned chart, analyst, forecasting,
                          anomaly, and report endpoints
  routes/analyticsRoutes.js
                          JWT-protected analytics API routes
  controllers/           Authentication handlers and health response handlers
  routes/                Authentication routes and health-check routes
  middlewares/           JWT authentication middleware
frontend/
  src/App.jsx            Existing welcome/auth flow and authenticated dashboard shell
  src/App.css            Existing theme plus responsive dashboard styling
```

## Backend flow

`app.js` loads environment variables before importing and invoking the Prisma connection. `db/db.js` owns one reusable Prisma client connected to the PostgreSQL `DATABASE_URL`. Express mounts the existing authentication router at `/api/auth`. That router delegates registration, login, logout, and current-user work to the existing controller and uses the existing JWT middleware for the protected current-user endpoint.

The API responds with JSON. The health router delegates liveness and readiness responses to its controller. `/api/health` checks process liveness; `/api/health/ready` executes a PostgreSQL readiness query. The root status endpoint and authentication routes remain available with their existing paths and contracts.

## Analytics flow

`/api/analytics/datasets` lists only datasets owned by the authenticated user and includes their cleaned versions. Each analytics request resolves the selected source, validates ownership, reads the stored CSV/XLS/XLSX artifact through the existing dataset parser, and calculates results from the actual rows. The chart builder, statistical analyst, forecast, and anomaly endpoints are stateless; reports are generated on demand and are not persisted as database records.

Analytics endpoints:

- `GET /api/analytics/datasets`
- `GET /api/analytics/summary`
- `POST /api/analytics/chart`
- `POST /api/analytics/ask`
- `POST /api/analytics/forecast`
- `POST /api/analytics/anomalies`
- `POST /api/analytics/anomalies/export`
- `POST /api/analytics/reports`
- `POST /api/analytics/reports/export`

## Frontend flow

The React application keeps the existing welcome, registration, and login views. It reads the API base URL from `VITE_API_URL` (with the existing local backend fallback), stores the returned JWT in browser local storage, verifies the session before displaying the dashboard, and clears client auth state on logout or invalid sessions. The dashboard sidebar switches between Overview and clearly marked future-module placeholders. KPI/chart content is labeled as sample preview material and is not connected to business data.

Only `VITE_*` values are exposed to the browser. `DATABASE_URL` and `JWT_SECRET` belong in `backend/.env` and must never be copied into frontend environment files.

## Environment and boundaries

Copy `backend/.env.example` to `backend/.env` and provide private credentials locally. The root `.gitignore` excludes environment files, dependency folders, and build output. Existing auth models, controllers, routes, middleware, payloads, JWT behavior, and password handling remain the source of truth; new business modules should follow the same model/controller/route/middleware structure when implemented.
