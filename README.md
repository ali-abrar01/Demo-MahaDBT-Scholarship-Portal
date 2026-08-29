# MahaDBT Scholarship Portal — Demo Backend

Local **demo** backend for a MahaDBT-style scholarship portal (Node.js + TypeScript + Express + PostgreSQL + Prisma).
All data is mock data. There is no Aadhaar, OTP, SMS, DBT, banking, DigiLocker or government API integration, and no frontend.

## Setup

```bash
npm install
```

```bash
cp .env.example .env
```

### Database

A portable PostgreSQL 16 cluster is already extracted into `tools/pgsql` and runs on port **5433**
(`DATABASE_URL` in `.env.example` points at it). Start and stop it with:

```bash
npm run db:start
```

```bash
npm run db:stop
```

If you prefer your own PostgreSQL server, just point `DATABASE_URL` at it instead.

### Migrate and seed

```bash
npx prisma generate && npx prisma migrate dev
```

```bash
npm run seed
```

## Start

```bash
npm run dev
```

API base URL: `http://localhost:4000/api` — health check at `http://localhost:4000/api/health`.

Production-style build:

```bash
npm run build && npm start
```

## Demo credentials

| Role | Email | Password |
| --- | --- | --- |
| Citizen | `rahul.jadhav@example.com` | `Citizen@123` |
| Citizen | `sneha.patil@example.com` | `Citizen@123` |
| Citizen | `imran.shaikh@example.com` | `Citizen@123` |
| Citizen | `pooja.deshmukh@example.com` | `Citizen@123` |
| Citizen | `akash.gaikwad@example.com` | `Citizen@123` |
| Admin | `admin@mahadbt-demo.gov.in` | `Admin@123` |

Citizen login: `POST /api/auth/login` · Admin login: `POST /api/auth/admin/login`.
Send the returned JWT as `Authorization: Bearer <token>`.

## Endpoints

| Area | Routes |
| --- | --- |
| Auth | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/admin/login`, `GET /api/auth/me`, `POST /api/auth/logout` |
| Profile | `GET/PUT/PATCH /api/profile`, `GET /api/profile/completeness` |
| Schemes | `GET /api/schemes`, `GET /api/schemes/departments`, `GET /api/schemes/:id`, `GET /api/schemes/eligible/me` |
| Applications | `GET/POST /api/applications`, `GET/PATCH/DELETE /api/applications/:id`, `POST /api/applications/:id/submit`, `GET /api/applications/:id/timeline`, `GET /api/applications/track/:applicationNo` |
| Documents | `GET/POST /api/applications/:id/documents`, `DELETE /api/applications/documents/:documentId` |
| Citizen | `GET /api/citizen/dashboard`, `GET/POST /api/citizen/grievances`, `GET /api/citizen/grievances/:id`, `GET /api/citizen/notifications`, `PATCH /api/citizen/notifications/:id/read`, `PATCH /api/citizen/notifications/read-all` |
| Admin | `GET /api/admin/stats`, `GET /api/admin/applications`, `GET /api/admin/applications/:id`, `PATCH /api/admin/applications/:id/status`, `POST /api/admin/applications/:id/remarks`, `PATCH /api/admin/documents/:documentId/verify`, `GET/PATCH /api/admin/grievances[/:id]` |

An end-to-end check of every flow is available via:

```bash
npx tsx scripts/smoke.ts
```
