# Running RideFlow Locally

This guide covers **first-time setup** and **everyday restarts** after you close your editor, terminal, or computer.

---

## Quick Answer: Do I need to pull the Docker image again on another day?

**No.** Once `postgres:16-alpine` is pulled the first time, Docker stores the image and your database data (`rideflow_pgdata` volume) on your machine permanently.  
On any future day, you only need to **start** the existing container and run the Next.js dev server — **no re-pulling, no re-migrating, and no re-seeding**.

---

## 1. First-Time Setup (Already Done Once)

If you are setting up on a brand new machine:

1. **Install dependencies**
   ```powershell
   npm install
   ```
2. **Create `.env` from `.env.example`**
   ```powershell
   Copy-Item .env.example .env
   ```
3. **Start Docker Desktop**, then start PostgreSQL:
   ```powershell
   docker compose up -d db
   ```
4. **Apply database migrations and seed data**
   ```powershell
   npx prisma generate
   npx prisma migrate deploy
   npx prisma db seed
   ```
5. **Start the app**
   ```powershell
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

---

## 2. Running Again Another Day (After Closing Everything)

Whenever you shut down your PC or close VS Code and want to run the project again:

1. **Open Docker Desktop** and wait until the engine status shows **Running** (bottom-left green icon).
2. **Start the existing Postgres container** (does **not** re-pull the image and keeps all your data):
   ```powershell
   docker compose up -d db
   ```
   *(Optional check: `docker ps` should show `rideflow-postgres` as `Up` / `healthy`.)*
3. **Start the Next.js dev server**:
   ```powershell
   npm run dev
   ```
4. Open [http://localhost:3000](http://localhost:3000).

---

## 3. Stopping Everything Cleanly

- Press `Ctrl + C` in the terminal running `npm run dev`.
- Optionally stop the database container (your data is preserved in the `rideflow_pgdata` volume):
  ```powershell
  docker compose stop db
  ```

---

## 4. Resetting / Re-seeding the Database (Only If Needed)

If you ever want to wipe and re-feed the sample data:

```powershell
npx prisma db seed
```

If you want a completely fresh database schema + seed:

```powershell
npx prisma migrate reset --force
```

---

## 5. Seeded Accounts

- **Admin:** `admin@rideflow.com` / `Password@123`
- **Customers:** `nimali.customer@gmail.com` / `Password@123`, `john.tourist@gmail.com` / `Password@123`
- **Drivers:**
  - `kamal.driver@gmail.com` / `Password@123` (Toyota Premio — Both)
  - `sunil.van@gmail.com` / `Password@123` (Toyota HiAce KDH — With Driver)
  - `dinesh.compact@gmail.com` / `Password@123` (Suzuki Wagon R — Self-Drive)
  - `asanka.suv@gmail.com` / `Password@123` (Toyota Prado — Both)
  - `anusha.luxury@gmail.com` / `Password@123` (Mercedes E200 — With Driver)
