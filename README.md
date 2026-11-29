# RideFlow — Vehicle Rental & Driver Trip Platform

Built according to [plan.md](./plan.md) with Next.js App Router, TypeScript, Tailwind CSS, Prisma, and PostgreSQL.

## Quick Start

1. **Configure environment variables**
   Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```

2. **Start PostgreSQL**
   Using Docker Compose:
   ```bash
   docker compose up -d db
   ```
   Or point `DATABASE_URL` and `DIRECT_URL` in `.env` to your local PostgreSQL instance.

3. **Run migrations (includes `btree_gist` & overlap exclusion constraint) and seed**
   ```bash
   npx prisma migrate deploy
   npx prisma db seed
   ```

4. **Start the development server**
   ```bash
   npm run dev
   ```
   Visit [http://localhost:3000](http://localhost:3000).

## Seeded Demo Accounts
- **Admin:** `admin@rideflow.lk` / `AdminPassword123!`
- **Customer:** `nimali@example.lk` / `Customer123!`
- **Driver:** `kamal@rideflow.lk` / `Driver123!`

## Verification Commands
- `npm run typecheck` — TypeScript strict check
- `npm test` — Vitest unit tests
- `npm run build` — Production Next.js build
- `npx tsx src/tests/integration/concurrency-check.ts` — 20-parallel booking concurrency test against live PostgreSQL
