# Finora — 100% Free Cloud Deployment Guide

Everything in Finora is designed to run on **$0/month** free tiers:

## 1. Free PostgreSQL 16 Database (Neon or Supabase)
1. Create a free project at **neon.tech** (or **supabase.com**).
2. Copy the PostgreSQL connection string (`DATABASE_URL`).
3. Push the schema & seed initial PSX/MUFAP/Demo data from your terminal:
   ```bash
   DATABASE_URL="postgresql://..." pnpm db:push
   DATABASE_URL="postgresql://..." pnpm db:seed
   ```

## 2. Free Backend API (`apps/api` on Vercel Hobby)
1. Import this GitHub repo in **vercel.com** → **Add New Project**.
2. Set **Root Directory** to `apps/api`.
3. Add Environment Variables:
   - `DATABASE_URL` = your Neon/Supabase connection string
   - `JWT_SECRET` = any random 32+ character string
4. Deploy. Your API will be live at `https://your-api.vercel.app/api/v1/health`.

## 3. Free Web App (`apps/web` on Vercel Hobby)
1. Import the same GitHub repo in Vercel as a second project.
2. Set **Root Directory** to `apps/web`.
3. Add Environment Variable:
   - `NEXT_PUBLIC_API_URL` = `https://your-api.vercel.app`
4. Deploy.

## 4. Free Daily PSX & MUFAP Data Sync (GitHub Actions)
1. In your GitHub repo → **Settings → Secrets and variables → Actions**, add:
   - `DATABASE_URL` = your Neon/Supabase connection string
2. `.github/workflows/ingest-daily.yml` automatically runs Monday–Friday at 18:30 PKT (13:30 UTC) for free, or can be triggered manually from the **Actions** tab.

## 5. Free Mobile App (`apps/mobile` via Expo EAS)
1. Set `EXPO_PUBLIC_API_URL=https://your-api.vercel.app` in `apps/mobile/.env`.
2. Run `pnpm --filter @finora/mobile start` to preview on Android/iOS via **Expo Go**, or build installable `.apk`/`.ipa` binaries on Expo EAS Free Tier.
