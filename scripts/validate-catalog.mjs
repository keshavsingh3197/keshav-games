/**
 * Strict Catalog, Security & Safe-Social-Handle Validator for Keshav Games Arcade.
 * Run via `npm run validate` and automatically on every GitHub Pull Request!
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GAMES_CATALOG } from '../src/catalog/games.catalog.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ALLOWED_SOCIAL_KEYS = new Set(['github', 'youtube', 'instagram', 'facebook', 'x']);
const HANDLE_REGEX = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/;
const COUNTRY_REGEX = /^[A-Z]{2}$/;
const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const ALLOWED_GENRES = new Set(['Racing', 'Action RPG', 'Indian Street', 'Arcade', 'Puzzle', 'Devotional']);

const FORBIDDEN_PATTERNS = [
  { re: /mongodb\+srv:\/\//i, label: 'MongoDB credential string' },
  { re: /\beval\s*\(/i, label: 'unsafe eval()' },
  { re: /bit\.ly\/|tinyurl\.com\/|t\.co\//i, label: 'URL shortener' },
  { re: /coinhive|cryptonight|webminer/i, label: 'crypto miner' }
];

const errors = [];
const slugs = new Set();

for (const g of GAMES_CATALOG) {
  const tag = `[${g.slug || 'unknown'}]`;

  if (!g.slug || !SLUG_REGEX.test(g.slug)) {
    errors.push(`${tag} Invalid slug (use lowercase kebab-case like "my-3d-game").`);
  }
  if (slugs.has(g.slug)) {
    errors.push(`${tag} Duplicate slug found in catalog.`);
  }
  slugs.add(g.slug);

  if (!ALLOWED_GENRES.has(g.genre)) {
    errors.push(`${tag} Unsupported genre "${g.genre}". Allowed: ${[...ALLOWED_GENRES].join(', ')}`);
  }

  // Strict Creator & Username-Only Social Policy!
  if (!g.creator || !g.creator.name) {
    errors.push(`${tag} Missing creator.name`);
  } else {
    if (!COUNTRY_REGEX.test(g.creator.country || '')) {
      errors.push(`${tag} creator.country must be a 2-letter uppercase ISO code (e.g., "IN", "US", "JP").`);
    }
    const socials = g.creator.socials || {};
    for (const [platform, handle] of Object.entries(socials)) {
      if (!ALLOWED_SOCIAL_KEYS.has(platform)) {
        errors.push(`${tag} Unsupported social platform "${platform}". Allowed: github, youtube, instagram, facebook, x.`);
      }
      if (typeof handle !== 'string' || handle.includes('://') || handle.includes('/') || !HANDLE_REGEX.test(handle)) {
        errors.push(`${tag} Invalid ${platform} handle "${handle}". Provide USERNAME ONLY (no URLs, no @, no slashes).`);
      }
    }
  }

  // Disallow raw external URLs in description/subtitle/title
  for (const field of ['title', 'subtitle', 'description']) {
    if (typeof g[field] === 'string' && /https?:\/\//i.test(g[field])) {
      errors.push(`${tag} Do not include raw external URLs inside "${field}".`);
    }
  }

  // Live games must have local playUrl + thumbnail file present
  if (g.status === 'live') {
    if (!g.playUrl || (!g.playUrl.startsWith('/play/') && !g.playUrl.startsWith('/community/'))) {
      errors.push(`${tag} Live game playUrl must start with "/play/" or "/community/".`);
    } else {
      const localHtml = g.playUrl.startsWith('/community/')
        ? path.join(ROOT, 'public', g.playUrl, 'index.html')
        : path.join(ROOT, g.playUrl, 'index.html');
      if (!fs.existsSync(localHtml)) {
        errors.push(`${tag} Entry HTML not found at ${localHtml}`);
      }
    }

    if (!g.thumbnail || !g.thumbnail.startsWith('/thumbnails/')) {
      errors.push(`${tag} Live game thumbnail must live in /thumbnails/.`);
    } else {
      const thumbFile = path.join(ROOT, 'public', g.thumbnail);
      if (!fs.existsSync(thumbFile)) {
        errors.push(`${tag} Thumbnail file missing: ${thumbFile}`);
      }
    }
  }
}

// Scan play/ and public/community/ files for forbidden patterns or leaked secrets
function scanDir(dir) {
  if (!fs.existsSync(dir)) return;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) scanDir(full);
    else if (/\.(html|js|mjs|ts|css)$/i.test(ent.name)) {
      const text = fs.readFileSync(full, 'utf8');
      for (const fp of FORBIDDEN_PATTERNS) {
        if (fp.re.test(text)) {
          errors.push(`Security check failed in ${path.relative(ROOT, full)}: found ${fp.label}`);
        }
      }
    }
  }
}
scanDir(path.join(ROOT, 'play'));
scanDir(path.join(ROOT, 'public', 'community'));

if (errors.length > 0) {
  console.error('❌ Catalog & Security Validation FAILED:\n' + errors.map((e) => '  - ' + e).join('\n'));
  process.exit(1);
}

console.log(`✅ Validated ${GAMES_CATALOG.length} catalog entries (${GAMES_CATALOG.filter((g) => g.status === 'live').length} live) — zero security or link violations!`);
