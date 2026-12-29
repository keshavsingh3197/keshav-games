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

## 📊 Live Global MongoDB Telemetry (Zero Credential Exposure)
To enable global real-time views, plays, stars, and country-wise leaderboards without exposing database credentials in the frontend, deploy `telemetry-api/` (see `telemetry-api/README.md`) and set the GitHub Actions repo variable `VITE_TELEMETRY_API_URL`.

## Local Development
```powershell
npm install
npm run validate  # catalog, username-only social & security audit
npm run dev       # http://127.0.0.1:5178/
npm run build     # validate + build portal and all games into dist/
```
