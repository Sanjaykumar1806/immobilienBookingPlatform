# HeartRoams

A portal with two sides: **vacation homes** to book for short stays (nightly) or long stays (monthly rates), and **Immobilien**: apartments, houses and land to buy or rent long-term.

| Layer    | Tech |
|----------|------|
| Frontend | Next.js 16 (App Router, Cache Components / partial prerendering), React 19, TypeScript, Tailwind CSS v4, shadcn/ui (Base UI) |
| Backend  | Python 3.13, FastAPI, async SQLAlchemy 2 + asyncpg, JWT auth |
| Database | PostgreSQL 17 |

## Features (MVP)

- **Guests:** search by location, dates, guests, price, property type, bedrooms, monthly-stay availability; sort; listing pages with photo gallery, amenities and reviews; live availability calendar; price quote (nightly / monthly rate, cleaning + service fee); instant booking (payment is mocked); trips page with cancel and review-after-stay.
- **Hosts:** host dashboard (earnings, upcoming stays, bookings), create/edit/hide/delete listings, photo upload, reservations with guest details, host-side cancellation.
- **Immobilien:** switch to Immobilien in the home page hero; search by buy/rent, location or postal code, property type, budget, rooms and living area; property pages with key facts (m², rooms, plot, year built, energy class), price per m² or total rent, and a contact form that stores an inquiry for the owner (`POST /api/properties/{id}/inquiries`). Demo properties are seeded on startup when the table is empty.
- **Accounts:** email/password sign-up and login (bcrypt + JWT), switch hosting on/off.

### Built to scale
- Fully async API with connection pooling; runs as multiple Gunicorn/Uvicorn workers (`backend/Dockerfile`).
- **Double bookings are impossible:** a PostgreSQL `EXCLUDE USING gist` constraint rejects overlapping confirmed bookings, even when requests race across workers (verified with parallel requests).
- Indexed search queries, paginated endpoints, GZip responses.
- Public pages (home, search, listing) are server-rendered with a prerendered static shell, which is good for SEO and first load.

## Run locally

Requirements: Docker, Node 20+.

```bash
# 1. Database + API (http://localhost:8000, docs at /docs)
docker compose up -d --build

# 2. Frontend (http://localhost:3000)
cd frontend
cp .env.example .env.local   # first time only
npm install
npm run dev
```

Postgres is exposed on host port **5433** (5432 was taken on the dev machine).

On first start the API creates the schema and seeds demo data (12 listings, bookings, reviews):

| Account | Email | Password |
|---|---|---|
| Host  | host@demo.com  | password123 |
| Guest | guest@demo.com | password123 |

Set `SEED_DEMO_DATA=false` to skip seeding.

## Project layout

```
backend/app/
  main.py          app, CORS, startup (schema + seed)
  models.py        SQLAlchemy models (+ no-overlap booking constraint)
  schemas.py       Pydantic request/response models
  services.py      pricing + listing query helpers
  routers/         auth, listings, bookings & reviews, host
frontend/src/
  app/             pages: /, /search, /listings/[id], /trips, /host, /host/listings/new|[id]/edit, /login, /register, /account
  components/      UI (search bar, booking widget, gallery, dashboards, forms) + shadcn/ui in components/ui
  lib/             API client, types, formatting
```

## Before production

- Set a strong `JWT_SECRET` and real `CORS_ORIGINS`; use the Gunicorn command (no `--reload`).
- Introduce Alembic migrations (the MVP uses `create_all` at startup).
- Move photo uploads from local disk to object storage (S3/GCS) + CDN.
- Integrate real payments (e.g. Stripe), email notifications, and rate limiting on auth endpoints.
- Consider httpOnly-cookie sessions instead of the localStorage token.
