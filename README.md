# C-SNP Lifecycle Management Platform

A comprehensive platform for managing Chronic Special Needs Plan (C-SNP) member lifecycles — eligibility validation, enrollment processing, care management, benefits administration, provider network management, claims adjudication, and compliance reporting.

## Architecture

| Tier | Stack |
|---|---|
| **Frontend** | React 18 + TypeScript, Vite, Tailwind CSS |
| **Backend** | Node.js + Express, TypeScript |
| **Database** | MongoDB 6+ |
| **Auth** | JWT (HS256) with role-based access control |

The frontend and backend are independent builds. In development the Vite dev server proxies `/api` requests to the backend; in production both are served behind a single origin (ALB routes `/api*` → backend, everything else → frontend).

## Prerequisites

- **Node.js** 18+ (with npm)
- **MongoDB** 6+ (local instance or Atlas)

## Getting Started

### 1. Backend Setup

```bash
cd backend
cp .env.example .env   # review and adjust if needed
npm install
npm run dev            # starts on http://localhost:8000
```

The backend seeds demo users on first startup. See [Demo Credentials](#demo-credentials) below.

### 2. Frontend Setup

```bash
cd frontend
cp .env.example .env   # review and adjust if needed
npm install
npm run dev            # starts on http://localhost:5173 with proxy to backend
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

### 3. Docker Setup (alternative)

Bring up all services with Docker Compose:

```bash
docker-compose up --build
```

| Service | URL |
|---|---|
| Frontend | [http://localhost:3000](http://localhost:3000) |
| Backend | [http://localhost:8000](http://localhost:8000) |
| MongoDB | `mongodb://localhost:27017` |

## Demo Credentials

The following accounts are seeded automatically for development and testing:

| Email | Password | Role | Description |
|---|---|---|---|
| `admin@csnp.com` | `Admin123!` | `payer_ops` | Payer operations administrator |
| `ops@csnp.com` | `Ops12345!` | `payer_ops` | Payer operations user |
| `claims@csnp.com` | `Claims123!` | `claims` | Claims processing |
| `care@csnp.com` | `Care12345!` | `care_management` | Care management |
| `qa@csnp.com` | `QaRead123!` | `qa_readonly` | Quality assurance (read-only) |

## Environment Variables

Each tier has its own `.env.example` documenting every variable it reads. See:

- [`backend/.env.example`](backend/.env.example) — MongoDB URI, JWT secret, port, CORS origins
- [`frontend/.env.example`](frontend/.env.example) — `VITE_API_URL` (defaults to empty for same-origin)

> **Note:** Never commit `.env` files. The `.env.example` files contain safe placeholder values only.

## API Documentation

The full API contract — every endpoint, request/response shape, enum value, and status code — is documented in:

📄 [`contract/API_CONTRACT.md`](contract/API_CONTRACT.md)

### Key conventions

| Convention | Value |
|---|---|
| Versioned base path | `/api/v1` (all business routes) |
| Health endpoint | `GET /api/health` (no auth, exempt from version prefix) |
| Trailing slashes | None |
| Pagination | Body wrapper `{ items, total, page, pageSize }`, 1-based pages, max 100 |
| Auth transport | `Authorization: Bearer <token>` |
| Token storage | `csnpToken` in `localStorage` |

## Project Structure

```
├── contract/              # Shared API contract (source of truth)
│   └── API_CONTRACT.md
├── frontend/              # React 18 + Vite SPA
│   ├── src/
│   ├── package.json
│   ├── vite.config.ts
│   └── .env.example
├── backend/               # Node.js + Express API
│   ├── src/
│   ├── package.json
│   └── .env.example
├── docker-compose.yml     # Multi-service orchestration
├── .gitignore
└── README.md
```

## Development

### Running Tests

```bash
# Backend tests
cd backend && npm test

# Frontend tests
cd frontend && npm test
```

### Code Quality

Both tiers enforce TypeScript strict mode. Run the type checker before committing:

```bash
cd backend && npx tsc --noEmit
cd frontend && npx tsc --noEmit
```

## License

This project is **private and proprietary**. All rights reserved. Unauthorized copying, distribution, or modification is strictly prohibited.
