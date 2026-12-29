# Keshav Games Arcade (`games.keshavsingh.in`)

Open-source **3D & HTML5 Browser Games Arcade** built with **Vite + Three.js**, featuring global creator attribution, Today / Weekly / Monthly / All-Time & Country-wise leaderboards, downloadable AI Game-Builder Skills, and automated PR security validation.

## 🎮 Live & Open-For-PR Games
1. **Hakone Drift 3D** (`/play/hakone-drift/`) — Japan mountain sunset supercar racer with Spacebar drift, Nitro, AI rivals, Web Audio V10 synth, and slow-mo crash physics.
2. **Astra Town 3D**, **Delhi NCR Streets**, and **Your Game Here** — open for community contributions!

## 🤖 Included AI Skills
- **Contributor Skill (Downloadable from website):** `.agent/skills/build-arcade-game/SKILL.md` (and `public/skills/build-arcade-game-SKILL.md`)
- **Maintainer PR Review Skill:** `.agent/skills/review-game-pr/SKILL.md`

## 🤝 How to Contribute Your Own Game
See [CONTRIBUTING.md](./CONTRIBUTING.md) — supports **both** Easy 1-File HTML drop-in (`public/community/<slug>/index.html`) and Pro Modular Three.js (`play/<slug>/`). Every PR is validated automatically via `npm run validate` (enforcing username-only safe social links for GitHub, YouTube, Instagram, Facebook, and X).

## 📊 Live Global MongoDB Telemetry (Powered by `keshavsingh3197/admin`)
All real-time game views, plays, stars, and country-wise leaderboards are served securely by Keshav's central Admin API (`https://id.keshavsingh.in/api/arcade/*`), backed by `AdminDb` MongoDB with strict CORS and rate limiting — **zero database credentials ever exist in this public repository**.
- Optional override for local backend testing: `VITE_TELEMETRY_API_URL=http://localhost:5000`
- Gracefully falls back to local browser counters when offline.

## Local Development
```powershell
npm install
npm run validate  # catalog, username-only social & security audit
npm run dev       # http://127.0.0.1:5178/
npm run build     # validate + build portal and all games into dist/
```
