---
name: build-arcade-game
description: Interactive game-builder skill for Keshav Games Arcade (games.keshavsingh.in). Always asks the user first via choice/dropdown whether they want an Easy 1-File HTML web page, a Pro Modular Vite + Three.js 3D game, an improvement to an existing game, or a standalone local HTML preview—then guides creation, visual self-testing, review confirmation, safe username-only credits, and Pull Request submission.
---

# Build a Browser Game for Keshav Games Arcade (`games.keshavsingh.in`)

Use this skill in **Antigravity, Cursor, Claude Code, Codex, ChatGPT, or Gemini** whenever a user wants to build or improve a playable browser game for **`https://github.com/keshavsingh3197/keshav-games`**.

---

## Step 0 — ALWAYS Ask the User First (Interactive Format & Sharing Choice)

Before writing any code, present a clear **multiple-choice / dropdown selection** (use `ask_question` in Antigravity, or a clean numbered menu in ChatGPT/Claude/Gemini) and wait for the user's choice:

### Question 1 — Which format do you want to build?
1. **Easy 1-File HTML Web Page (Recommended for Beginners & Quick Sharing)** — Generates ONE single self-contained `index.html` file (pure HTML5 Canvas / CSS / JS, or Three.js via CDN). Works by double-clicking locally OR dropping directly into `public/community/<slug>/index.html` with zero Node/build tools!
2. **Pro Modular 3D Game (Vite + Three.js)** — Multi-file 3D WebGL engine under `play/<slug>/` with separate `world.js`, `physics.js`, `audio.js`, etc. (same architecture as *Hakone Drift 3D*).
3. **Improve an Existing Arcade Game** — Upgrade *Hakone Drift 3D* or any live game in `keshav-games` (new tracks, cars, drift mechanics, sound effects, UI, or bug fixes).
4. **Standalone Local HTML Preview First (Try Locally Before Sharing)** — Output one standalone `.html` game file the user can open and play immediately in their browser before deciding whether to submit a Pull Request.

### Question 2 — Do you want to publish & share this on `games.keshavsingh.in`?
1. **Yes — Prepare a GitHub Pull Request under my name & country** (ask for Display Name, 2-letter ISO country code like `IN`/`US`/`JP`, and **usernames only** for GitHub/YouTube/Instagram/Facebook/X).
2. **Not yet — Just build & let me review locally first.**

> **Rule:** Never force heavy Vite/Three.js tooling when the user chooses **Easy 1-File HTML**. Respect their chosen format strictly!

---

## Step 1 — Build According to Chosen Format

### Option A — Easy 1-File HTML Web Page (`format: "html-dropin"`)
1. Create `public/community/<your-game-slug>/index.html` — completely self-contained HTML + CSS + JavaScript (inline or Three.js ES module CDN).
2. Include an on-screen title/start screen, clear controls legend, live score/restart button, and a `← ALL GAMES` link pointing to `/`.
3. Capture a `16:9` screenshot (`1280×720` JPG/PNG, under 500 KB) at `public/thumbnails/<your-game-slug>.jpg`.
4. Add 1 entry in `src/catalog/games.catalog.js` with:
   - `format: 'html-dropin'`
   - `playUrl: '/community/<your-game-slug>/'`

### Option B — Pro Modular 3D Game (`format: "vite-3d"`)
1. Create `play/<your-game-slug>/index.html` and `play/<your-game-slug>/src/` (`main.js`, `world.js`, `physics.js`, `audio.js`, etc.).
2. Import `'three'` directly from the root `package.json`.
3. Register the entry in `vite.config.js` under `build.rollupOptions.input`.
4. Save a `16:9` screenshot in `public/thumbnails/<your-game-slug>.png` and register your card in `src/catalog/games.catalog.js` (`format: 'vite-3d'`, `playUrl: '/play/<your-game-slug>/'`).

### Option C — Improve an Existing Game
1. Inspect the existing game folder (e.g., `play/hakone-drift/` or `public/community/<slug>/`).
2. Keep existing controls & visuals working cleanly while adding your new feature/improvement.
3. Document what you improved in your PR description!

---

## Step 2 — Quality, Visual Self-Testing & Review Gate
- **Instant 60 FPS Play:** Runs smoothly in Chrome, Edge, Firefox, and Safari with zero downloads and zero API keys required to play.
- **Lightweight Procedural Assets:** Prefer Canvas/Three.js procedural visuals and Web Audio API sound effects (keep PR total under 3 MB).
- **Visual Check:** Open the game in a browser, verify zero console errors, readable HUD, responsive controls, and crisp framing.
- **Ask User to Review Before Submitting PR:** Summarize the built game, controls, and creator attribution, and ask: *"Would you like any edits before we run `npm run validate && npm run build` and open your Pull Request?"*

---

## Step 3 — Strict Creator Profile & Link Policy (Enforced by Automated PR Bot!)
To keep the arcade safe from spam, broken links, or phishing:
- **NO raw external URLs (`http://`, `https://`, `www.`, link shorteners)** anywhere in creator metadata.
- Provide **usernames/handles ONLY** in `creator.socials` — the website builds safe official profile links automatically:
  - `github`: GitHub username (also automatically displays your GitHub avatar icon!)
  - `youtube`: YouTube handle without `@` (optional)
  - `instagram`: Instagram username (optional)
  - `facebook`: Facebook username (optional)
  - `x`: X / Twitter username (optional)
- Include your **2-letter ISO country code** (`IN`, `US`, `JP`, `GB`, `DE`, `CA`, `BR`, etc.) so your game ranks on the **Today / Weekly / Monthly / All-Time & Country-Wise Leaderboards**!

### Example Catalog Entry (`src/catalog/games.catalog.js`)
```js
{
  slug: 'neon-brick-breaker',
  title: 'NEON BRICK BREAKER',
  subtitle: 'Fast-paced 1-file HTML5 arcade paddle challenge',
  genre: 'Arcade', // Racing | Action RPG | Indian Street | Arcade | Puzzle | Devotional
  format: 'html-dropin', // 'html-dropin' or 'vite-3d'
  status: 'live',
  featured: false,
  playUrl: '/community/neon-brick-breaker/',
  thumbnail: '/thumbnails/neon-brick-breaker.jpg',
  badge: 'COMMUNITY · HTML5',
  accent: '#22d3ee',
  tags: ['HTML5', 'Arcade', '1-File'],
  creator: {
    name: 'Your Name',
    country: 'IN',
    socials: {
      github: 'your-github-username',
      youtube: 'your-youtube-handle'
    }
  },
  aiToolsUsed: ['ChatGPT', 'HTML5 Canvas'],
  controls: [
    ['A / D or Mouse', 'Move Paddle'],
    ['SPACE', 'Launch Ball']
  ],
  description: 'A sleek single-file HTML5 neon arcade game built with AI...'
}
```

---

## Step 4 — Validate & Open Pull Request
1. Run `npm run validate` (verifies safe username-only social links, country code, schema, and zero malicious patterns).
2. Run `npm run build` (must pass cleanly with zero errors).
3. Push to your fork and open a Pull Request to `keshavsingh3197/keshav-games`!
