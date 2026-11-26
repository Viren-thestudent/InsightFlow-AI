# InsightFlow AI

InsightFlow AI is a React and Express application using PostgreSQL through Prisma, with JWT authentication, dataset cleaning, live chart building, statistical AI analysis, explainable forecasting, anomaly detection, and downloadable reports.

## Requirements

- Node.js 20.19+ or 22.12+
- npm
- A PostgreSQL database and connection URL

## Setup

1. Install backend dependencies: `cd backend && npm install`.
2. Copy `backend/.env.example` to `backend/.env` and fill in `DATABASE_URL` and a private JWT secret. URL-encode special characters in the database password.
3. Apply the Prisma migrations: `npx prisma migrate deploy`.
4. Install frontend dependencies: `cd frontend && npm install`.
4. Set `VITE_API_URL=http://localhost:5000` in `frontend/.env.local` if the backend uses a different address. This variable must contain only the API base URL; never put database or JWT secrets in frontend variables.

## Run

In separate terminals:

```powershell
cd backend
npm run dev
```

```powershell
cd frontend
npm run dev
```

The backend defaults to port 5000. The frontend uses Vite's displayed local URL, typically `http://localhost:5173`.

## Analytics modules

Authenticated users can select an original upload or any cleaned version from the dashboard and use:

- Data Analysis / Analytics: pie, bar, line, and scatter charts with dynamic columns and aggregation.
- AI Analyst: dataset summaries, quality metrics, correlations, chart recommendations, and questions answered from real values.
- ML Forecasting: linear-regression or moving-average projections with visible limitations.
- Anomaly Detection: IQR or Z-score scans with inspectable rows and CSV export.
- Reports: PDF and CSV exports containing quality metrics, statistics, insights, correlations, and a numeric range chart.

The AI Analyst uses the built-in statistical engine because no server-side external AI provider is configured. No analytics module modifies the original dataset.

## Health checks

- `GET /api/health` reports that the API process is responding.
- `GET /api/health/ready` reports readiness and PostgreSQL connection state; it returns HTTP 503 until PostgreSQL is connected.
- `GET /` remains available as the original basic API status endpoint.

## Verification commands

```powershell
cd frontend
npm run lint
npm run build
```

```powershell
cd backend
node --check app.js
node --check db/db.js
node --check controllers/authController.js
node --check routes/authRoutes.js
node --check middlewares/authMiddleware.js
```

If legacy users need to be preserved, export the old user records to a local JSON file with their existing bcrypt hashes and run `npm run data:import-users -- path\to\users.json`. The importer never prints passwords or connection strings and skips existing email addresses.

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the current request flow and module boundaries.
