# Secure MongoDB Telemetry API (`games.keshavsingh.in`)

This lightweight backend tracks **Views, Plays, Stars, Today / Weekly / Monthly / All-Time performers, and Country-Wise Leaderboards** in MongoDB **without ever exposing your MongoDB credentials** in frontend code or GitHub Pages.

## How to Deploy in 2 Minutes (Zero Secrets in Frontend!)
1. Create a free MongoDB Atlas cluster (or reuse your existing MongoDB instance from `content-blog` / `keshav-hub`).
2. Deploy `telemetry-api/` on **Render** (free Web Service), **Railway**, or your existing .NET/Node host:
   - Root Directory: `telemetry-api`
   - Build Command: `npm install`
   - Start Command: `npm start`
   - Environment Variables (server-side ONLY!):
     - `MONGODB_URI` = `mongodb+srv://<user>:<pass>@...`
     - `MONGODB_DB` = `keshav_games_arcade`
     - `ALLOWED_ORIGINS` = `https://games.keshavsingh.in`
3. In your GitHub repo (`keshavsingh3197/keshav-games`) → **Settings → Secrets and variables → Actions → Variables**, add:
   - `VITE_TELEMETRY_API_URL` = `https://your-telemetry-api.onrender.com`
4. Push or re-run `deploy-pages.yml` — the static site at `https://games.keshavsingh.in` will automatically switch from local mode to **Live Global MongoDB Leaderboards**!
