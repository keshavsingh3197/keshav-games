---
name: review-game-pr
description: Maintainer AI skill for reviewing community game Pull Requests submitted to Keshav Games Arcade (keshavsingh3197/keshav-games). Audits security, strict username-only social links, asset size, WebGL/HTML playability, console errors, and SEO metadata before merging.
---

# Review Community Game Pull Request (`keshav-games`)

Use this skill when reviewing a contributor's Pull Request on **`keshavsingh3197/keshav-games`** before approving and publishing to `games.keshavsingh.in`.

---

## 1. Automated Gate Check (Run First)
```powershell
npm ci
npm run validate
npm run build
```
Reject or request changes immediately if `npm run validate` or `npm run build` fails.

---

## 2. Strict Security & Anti-Spam Audit
Inspect every changed file in the PR diff (`git diff origin/main...HEAD`) and verify:
- [ ] **No arbitrary external links or promotional spam:** Creator profiles in `src/catalog/games.catalog.js` MUST ONLY use username handles under `creator.socials` (`github`, `youtube`, `instagram`, `facebook`, `x`). No raw URLs (`http://`, `https://`), affiliate links, URL shorteners (`bit.ly`, `tinyurl`, etc.), or gambling/crypto links anywhere in game HTML/JS!
- [ ] **No malicious or tracking code:** Reject any `eval()`, `new Function()`, hidden `<iframe>`, third-party analytics/ad networks, cookie/localStorage exfiltration, crypto miners, or external `fetch()` calls to unknown servers.
- [ ] **No secrets or credentials:** Zero API keys, MongoDB URIs, or tokens committed.
- [ ] **Safe CDN allowlist (if Option A single-file HTML):** Only standard libraries (`unpkg.com/three`, `cdn.jsdelivr.net/npm/three`, Google Fonts) are permitted—zero unverified third-party scripts.
- [ ] **Lightweight bundle size:** Total added assets under `5 MB`, thumbnail is `16:9` (`<= 500 KB`), no giant uncompressed `.wav`/`.mp4`/`.glb` dumps.
- [ ] **Family-friendly & original:** No NSFW content, hate speech, or copyrighted commercial ROMs/assets.

---

## 3. Live Visual & Gameplay Verification
1. Start `npm run dev` and open the PR's game route (`/play/<slug>/` or `/community/<slug>/`) in the browser.
2. Verify:
   - [ ] Renders cleanly at `1280×720` with **zero JS/WebGL console errors**.
   - [ ] Core gameplay loop starts, controls respond smoothly, and Restart works.
   - [ ] Includes a clear navigation link back to `/` (`← ARCADE`).
   - [ ] Card displays cleanly on the homepage `/` with contributor's avatar, name, country flag, verified social handle badges, and thumbnail.
   - [ ] `public/sitemap.xml` includes the new playable URL (or regenerate via build).

---

## 4. Merge & Credit Decision
- **Approve & Merge** when all checks pass, thanking the contributor by GitHub handle (`@username`) and letting them know their game will go live on `https://games.keshavsingh.in` within ~60 seconds via GitHub Actions!
- **Request Changes** with exact file + line fixes if any security, link, console error, or visual bug is found.
