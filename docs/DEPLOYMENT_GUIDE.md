# TripLanka Deployment, Backup & Operations Guide

## 1. Local Development
1. Ensure PostgreSQL 16 is running and databases `triplanka` and `triplanka_test` exist.
2. Copy `backend/.env.example` to `backend/.env` and `.env.example` to `.env`.
3. Install dependencies & run migrations/seed:
   ```bash
   cd backend
   npm install
   npx prisma migrate deploy
   npm run prisma:seed
   npm run dev
   ```
4. In the repository root, start Next.js:
   ```bash
   npm install
   npm run dev
   ```
   - Frontend: `http://localhost:3001`
   - Backend API: `http://localhost:4000/api/v1`
   - OpenAPI / Swagger UI: `http://localhost:4000/api/v1/docs`

## 2. Docker Compose Production Deployment
```bash
export JWT_ACCESS_SECRET="<64-char-random>"
export JWT_REFRESH_SECRET="<64-char-random>"
export APP_ENCRYPTION_KEY="<32-char-random>"
docker compose up -d --build
```

## 3. PostgreSQL Backup & Recovery Strategy
- **Automated Daily Logical Backup**:
  ```bash
  pg_dump -Fc -U postgres -d triplanka > backups/triplanka_$(date +%F).dump
  ```
- **Point-in-Time / Restore**:
  ```bash
  pg_restore -U postgres -d triplanka --clean --if-exists backups/triplanka_2026-12-19.dump
  ```
- Store encrypted off-site backups and rotate `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` periodically.
