---
name: build-arcade-game
description: Build and submit a self-contained 3D or 2D HTML5/Three.js browser game for Keshav Games Arcade (games.keshavsingh.in). Guides AI agents (Antigravity, Cursor, Claude Code, Codex, ChatGPT) through choosing Easy 1-File HTML or Modular Three.js mode, procedural graphics/audio, visual self-testing, safe creator metadata, and submitting a clean Pull Request.
---

# Build a Browser Game for Keshav Games Arcade (`games.keshavsingh.in`)

Use this skill when building a new playable browser game to contribute to **`https://github.com/keshavsingh3197/keshav-games`**.

---

## 1. Choose Your Contribution Format (Both Supported!)

### Option A — Easy Single-File Mode (Fastest! Great for ChatGPT / Gemini / Claude outputs)
1. Create a folder: `public/community/<your-game-slug>/`
2. Place a single self-contained `index.html` inside it (inline CSS + JS, or Three.js via CDN/ESM).
3. Put a `16:9` screenshot thumbnail (`1280×720` PNG/JPG, under 500 KB) at `public/thumbnails/<your-game-slug>.jpg`.
4. Add your game entry to `src/catalog/games.catalog.js` with `playUrl: '/community/<your-game-slug>/'`.

### Option B — Pro Modular 3D Mode (Vite + Three.js, like `hakone-drift`)
1. Create `play/<your-game-slug>/index.html` and `play/<your-game-slug>/src/` (`main.js`, `world.js`, `physics.js`, `audio.js`, etc.).
2. Import `'three'` directly from the root `package.json` (zero extra dependencies needed).
3. Register your HTML entry in `vite.config.js` under `build.rollupOptions.input`.
4. Add a back button linking to `/` (`← ALL GAMES`) and call the optional telemetry helper if desired.
5. Put a `16:9` screenshot thumbnail in `public/thumbnails/<your-game-slug>.png` and register your card in `src/catalog/games.catalog.js`.

---

## 2. Game Quality & Polish Standards
- **Runs instantly at 60 FPS** in Chrome/Edge/Firefox/Safari with zero installs and zero API keys required to play.
- **Procedural Assets & Web Audio:** Prefer sculpted procedural Three.js geometry, Canvas textures, and Web Audio API synthesized sound effects so your repo PR stays lightweight (< 3 MB total).
- **Clear HUD & Controls:** Show on-screen controls (`WASD` / `Arrows` / `Space` / `Mouse`), score/objective, restart button, and a `← ARCADE` back link to `/`.
- **Visual Self-Testing Loop:** Start `npm run dev`, open your game in a browser, take screenshots, inspect lighting, camera angle, HUD contrast, and collisions, fix any glitches, and verify **zero console errors**.

---

## 3. Strict Creator Profile & Link Policy (Enforced by CI!)
To protect players from spam, phishing, or broken links:
- **DO NOT** put arbitrary external URLs (`http://...`, `https://...`) inside your creator metadata or game UI.
- **ONLY** provide verified **usernames/handles** in `creator.socials` (we automatically construct safe profile links):
  - `github`: GitHub username (e.g., `"keshavsingh3197"`) — also automatically loads your GitHub avatar!
  - `youtube`: YouTube handle without `@` (e.g., `"keshavsinghworld"`)
  - `instagram`: Instagram username (optional)
  - `facebook`: Facebook username (optional)
  - `x`: X / Twitter username (optional)
- Include your **2-letter ISO country code** (`country: "IN"`, `"US"`, `"JP"`, `"GB"`, `"DE"`, `"BR"`, etc.) so your game appears on the **International & Country-Wise Leaderboards**!

### Example Catalog Entry (`src/catalog/games.catalog.js`)
```js
{
  slug: 'neon-cyber-runner',
  title: 'NEON CYBER RUNNER 3D',
  subtitle: 'Endless futuristic hoverboard dodge racer',
  genre: 'Racing', // Racing | Action RPG | Indian Street | Arcade | Puzzle | Devotional
  format: 'html-dropin', // 'vite-3d' or 'html-dropin'
  status: 'live',
  featured: false,
  playUrl: '/community/neon-cyber-runner/',
  thumbnail: '/thumbnails/neon-cyber-runner.jpg',
  badge: 'COMMUNITY · 3D',
  accent: '#22d3ee',
  tags: ['3D Runner', 'Synthwave', 'Endless'],
  creator: {
    name: 'Your Name',
    country: 'IN',
    socials: {
      github: 'your-github-username',
      youtube: 'your-youtube-handle'
    }
  },
  aiToolsUsed: ['Antigravity', 'Three.js'],
  controls: [
    ['A / D', 'Switch Lanes'],
    ['SPACE', 'Jump']
  ],
  description: 'A high-speed 3D hoverboard runner built with Three.js...'
}
```

---

## 4. Before Opening Your Pull Request
1. Run `npm run validate` (verifies safe social usernames, zero disallowed links, valid country code & thumbnail path).
2. Run `npm run build` (must succeed with zero errors).
3. Commit your changes and open a Pull Request to `keshavsingh3197/keshav-games` filling out the PR checklist!
