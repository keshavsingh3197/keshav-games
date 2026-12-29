# Keshav 3D Games Arcade (`games.keshavsingh.in`)

Static multi-game 3D WebGL browser arcade built with **Vite + Three.js**, deploying automatically to GitHub Pages.

## Live & Planned Games
1. **Hakone Drift 3D** (`/play/hakone-drift/`) — Japan mountain sunset supercar racer with Spacebar drift, Nitro, AI rivals, Web Audio V10 synth, and slow-mo impact physics.
2. **Astra Town 3D** *(Upcoming)* — Medieval walled village survival & action RPG.
3. **Delhi NCR Streets** *(Upcoming)* — Indian open-world city + gully cricket.
4. **Dhanush Yagya 3D** *(Upcoming)* — Mythological archery challenge.

## Local Development
```powershell
npm install
npm run dev       # http://127.0.0.1:5178/
npm run build     # builds portal + all games into dist/
```

## How to Add a New Game (3 Steps)
1. Create `play/<slug>/index.html` and `play/<slug>/src/` (sharing `three` from root `package.json`).
2. Add `<slug>: resolve(__dirname, 'play/<slug>/index.html')` in `vite.config.js`.
3. Add a catalog entry in `src/catalog/games.catalog.js` and add its URL to `public/sitemap.xml`.
