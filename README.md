# NITHEESH PUBLICATIONS

**Tagline:** Knowledge Through Words, Inspiration Through Books  
**Owner:** Nitheesh Yuvaraj  
**Contact Mobile:** 9344828072  
**Contact Email:** nitheeshyuvaraj07@gmail.com

A full-stack online book publishing platform featuring a public reader website, bilingual independent English & Tamil PDF editions, secure reader accounts, likes, ratings & reviews, download tracking, live visitor presence, and a secure administrator dashboard.

---

## Technology Stack

- **Frontend:** React 19, Vite, Tailwind CSS v4, React Router, Axios, Lucide React
- **Backend:** Node.js, Express.js, JWT (HTTP-only cookies + double-submit CSRF), bcryptjs, express-rate-limit, express-validator, Multer
- **Database:** PostgreSQL (`pg`) with normalized relational schema ([schema.sql](file:///e:/book/backend/config/schema.sql))
- **Cloud Storage:** Cloudinary (Book cover images + independent English & Tamil PDF editions)
- **Hosting Targets:** Vercel (Frontend) + Render (Backend & PostgreSQL / Neon / Supabase)

---

## Local Installation & Running

### 1. Configure Backend (`backend/.env`)
```bash
cd backend
cp .env.example .env
```
Fill in:
- `DATABASE_URL` — Your PostgreSQL connection string (Neon, Supabase, Render PostgreSQL, or local PostgreSQL)
- `JWT_SECRET` — Strong random secret (64+ characters recommended)
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
- `CLIENT_URL=http://localhost:5173`

Install & run (schema tables & default categories are automatically initialized on startup):
```bash
npm install
npm run dev
```

### 2. Create Initial Admin Account (One-Time Secure Seed)
Never hardcode admin passwords in source files. Run:
```bash
cd backend
npm run seed:admin
```
You can supply `ADMIN_SEED_NAME`, `ADMIN_SEED_USERNAME`, `ADMIN_SEED_EMAIL`, `ADMIN_SEED_PASSWORD` in `backend/.env` or enter them interactively when prompted.

### 3. Configure & Run Frontend (`frontend/.env`)
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```
Open `http://localhost:5173` for the public website and `http://localhost:5173/admin/login` for the admin portal.

### 4. Run Automated Verification Suites
```bash
cd backend
npm run test:all
```
```bash
cd frontend
npm run build
```

---

## Production Deployment Guide (Vercel + Render + PostgreSQL + Cloudinary)

### 1. PostgreSQL Database (Neon, Supabase, or Render PostgreSQL)
1. Provision a PostgreSQL database and copy its `DATABASE_URL` connection string.
2. On first backend startup, [db.js](file:///e:/book/backend/config/db.js) automatically executes [schema.sql](file:///e:/book/backend/config/schema.sql) and seeds the 9 default publication categories.

### 2. Cloudinary
1. Create a Cloudinary account and note `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET`.

### 3. Backend on Render
1. Create a Web Service with Root Directory `backend` (or use `backend/render.yaml`).
2. Build Command: `npm install`, Start Command: `npm start`.
3. Set Environment Variables (`NODE_ENV=production`, `DATABASE_URL`, `JWT_SECRET`, `CLIENT_URL=https://<your-vercel-domain>`, and `CLOUDINARY_*`).
4. Verify `GET https://<your-render-url>/api/health` returns `"database":{"engine":"PostgreSQL","connected":true}`.
5. Run `npm run seed:admin` once against your production `DATABASE_URL` to create your administrator account.

### 4. Frontend on Vercel
1. Import the repository on Vercel with Root Directory `frontend` (`frontend/vercel.json` handles SPA routing).
2. Set `VITE_API_URL=https://<your-render-url>/api`.
3. Ensure `CLIENT_URL` on Render matches your exact Vercel URL (`https://...`) so CORS and cross-site secure HTTP-only cookies work smoothly.
