# Contributing a Game to Keshav Games Arcade (`games.keshavsingh.in`)

Welcome, builders! Anyone from anywhere in the world can submit a **free 3D or 2D browser game** (built with AI or hand-coded!) and get featured on **`https://games.keshavsingh.in`** with:
- Your **Creator Name, Avatar & Country Flag** on your game card
- Verified links to your **GitHub, YouTube, Instagram, Facebook, or X** profile
- Placement on the **Today / Weekly / Monthly / All-Time & Country-Wise Leaderboards**!

---

## ⚡ Fastest Way: Use Our Official AI Game-Builder Skill!
Download or point your AI coding agent (Antigravity, Cursor, Claude Code, Codex, ChatGPT) to:
- `.agent/skills/build-arcade-game/SKILL.md` (also downloadable directly from the **Submit Your Game** button on `games.keshavsingh.in`!)

---

## 🛠️ Two Super-Easy Ways to Add Your Game

### Way 1: Drop-In Single HTML File (Beginner Friendly!)
Already generated a single-file HTML/Canvas/Three.js game with AI?
1. Fork this repo (`keshavsingh3197/keshav-games`).
2. Create `public/community/<your-slug>/index.html` and drop your HTML game inside.
3. Add a `16:9` thumbnail image at `public/thumbnails/<your-slug>.jpg`.
4. Add your card entry in `src/catalog/games.catalog.js` with `playUrl: '/community/<your-slug>/'`.
5. Run `npm run validate` and `npm run build`, then open a Pull Request!

### Way 2: Pro Modular 3D Game (Vite + Three.js)
1. Create `play/<your-slug>/index.html` + `play/<your-slug>/src/`.
2. Register the entry in `vite.config.js` under `rollupOptions.input`.
3. Add your thumbnail + catalog entry in `src/catalog/games.catalog.js` (`playUrl: '/play/<your-slug>/'`).
4. Run `npm run validate` and `npm run build`, then open a Pull Request!

---

## 🔒 Strict Safety & Link Policy (Enforced Automatically on Every PR)
To keep `games.keshavsingh.in` safe, fast, and spam-free:
- **Usernames only for social credits:** In `creator.socials`, ONLY provide usernames/handles for `github`, `youtube`, `instagram`, `facebook`, or `x`. Never paste arbitrary external URLs, shorteners, affiliate links, or third-party ad scripts.
- **No external API keys or trackers:** Games must run cleanly client-side with zero credential exposure.
- **Original & family-friendly:** All ages welcome!

Every Pull Request is automatically checked by GitHub Actions (`pr-review.yml`) and reviewed by the maintainer using `.agent/skills/review-game-pr/SKILL.md`. Once merged, your game deploys live automatically in ~30 seconds!
