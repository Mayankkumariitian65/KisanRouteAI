# KisanRoute AI

Smart Transport. Smart Queue. Better Farming.

KisanRoute AI is an AgriTech logistics platform connecting farmers, fleet transporters, drivers, and agricultural mandis in Bihar through coordinated transport booking, cooperative bulk load pooling, capacity-guarded delivery slots, and real-time digital queue tokens.

## Architecture

- `kisanroute-backend/` — Node.js, Express 5, Mongoose 9 (MongoDB Atlas), Socket.IO 4, JWT authentication, and Gemini AI / heuristic logistics advisory.
- `kisanroute-frontend/` — React 19, Vite 8, React Router 7, Axios, Framer Motion, Lucide React, and Socket.IO Client.

## Requirements

- Node.js 20.19+ or 22.12+
- npm
- A MongoDB Atlas cluster (or MongoDB connection URI)

## Environment Setup

Create `.env` files from the provided `.env.example` templates. Never commit `.env` files or real credentials.

### Backend (`kisanroute-backend/.env`)

```powershell
cd kisanroute-backend
npm install
Copy-Item .env.example .env
```

Environment variables in `kisanroute-backend/.env`:
- `NODE_ENV` — `development` or `production`
- `PORT` — API server port (default `5000`)
- `MONGO_URI` — Your MongoDB Atlas SRV connection string (`mongodb+srv://...`)
- `JWT_SECRET` — Long random string used to sign JWT tokens
- `JWT_EXPIRES_IN` — Token lifetime (default `7d`)
- `CLIENT_URL` — Allowed CORS origin (e.g. `http://localhost:5173`)
- `GEMINI_API_KEY` — Optional Google Gemini API key for AI transport tips (falls back to built-in heuristics when omitted)

### Frontend (`kisanroute-frontend/.env`)

```powershell
cd kisanroute-frontend
npm install
Copy-Item .env.example .env
```

Environment variables in `kisanroute-frontend/.env`:
- `VITE_API_URL` — Backend API base URL (default `http://localhost:5000/api`)

## Hackathon Round 1 Demo Mode (No MongoDB Required)

The frontend includes a structured JSON sample dataset (`kisanroute-frontend/src/utils/demoData.json`) backed by `localStorage` persistence (`kisanroute-frontend/src/services/demoStore.js`), allowing all four role workflows to run out-of-the-box without MongoDB Atlas credentials.

| Role | Phone | Password | Portal |
| --- | --- | --- | --- |
| Farmer | `9876543210` | `Demo@123` | `/farmer/dashboard` |
| Transporter | `9876543211` | `Demo@123` | `/transporter/dashboard` |
| Driver | `9876543212` | `Demo@123` | `/driver/dashboard` |
| Mandi Admin | `9876543213` | `Demo@123` | `/admin/dashboard` |

- Booking creation/cancellation, bulk pooling, vehicle assignment, trip checkpoints, simulated route steps, simulated queue progression, and notifications all persist in `localStorage` and can be reset anytime via the **Reset Demo** button in the dashboard navbar.
- When `MONGO_URI` is omitted in `kisanroute-backend/.env`, `kisanroute-backend` starts cleanly in `demo_standby` mode without crashing.

## MongoDB Atlas Verification & Optional Seed (Round 2+)

Once `MONGO_URI` is set in `kisanroute-backend/.env`:

1. Verify connectivity and CRUD operations across all 10 Mongoose models (creates and cleans up isolated temporary test documents only):
   ```powershell
   cd kisanroute-backend
   npm run verify:db
   ```
2. Optionally insert non-destructive demo data (mandis, slots, vehicles, demo users; skips existing records and never deletes data):
   ```powershell
   cd kisanroute-backend
   npm run seed
   ```

## Run Locally

Terminal 1 (Backend):
```powershell
cd kisanroute-backend
npm run dev
```

Terminal 2 (Frontend):
```powershell
cd kisanroute-frontend
npm run dev
```

- Frontend dev URL: `http://localhost:5173`
- Backend health check: `http://localhost:5000/api/health`

## Available Scripts

### Backend (`kisanroute-backend`)
- `npm run dev` — Start API server with nodemon
- `npm start` — Start API server with Node.js
- `npm test` — Run backend unit and API behavior tests
- `npm run verify:db` — Verify MongoDB connection and CRUD across all 10 models
- `npm run seed` — Non-destructive optional demo data seeding

### Frontend (`kisanroute-frontend`)
- `npm run dev` — Start Vite dev server
- `npm run build` — Build production bundle to `dist/`
- `npm run preview` — Preview production build
- `npm run lint` — Run `oxlint`
- `npm test` — Run frontend form-validator tests

## API Endpoints Overview

- `GET /api/health` — Server and database connection status
- `/api/auth` — `POST /register`, `POST /login`, `GET /me`, `PUT /profile`, `GET /drivers`
- `/api/mandis` — Public mandi list/detail + Admin CRUD
- `/api/slots` — Delivery slot browsing + Admin management
- `/api/vehicles` — Available vehicles, transporter fleet management (`GET /my`, `POST`, `PUT`, `DELETE`)
- `/api/bookings` — Farmer/transporter/admin bookings + `POST /ai-advice`
- `/api/bulk` — Cooperative bulk group creation, joining, and vehicle matching
- `/api/queue` — Live mandi queue board, token issuance, status transitions + Socket.IO `queue:updated`
- `/api/trips` — Driver trip assignment, status checkpoints, and coordinate updates
- `/api/notifications` — User notifications and read status updates
- `/api/admin` — Platform analytics aggregation and user status management
