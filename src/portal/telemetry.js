/**
 * Secure Frontend Telemetry & Leaderboard Client for Keshav Games Arcade.
 *
 * SECURITY & CENTRAL BACKEND:
 *  - ZERO database credentials ever exist in this public repository or browser bundle!
 *  - Powered centrally by Keshav's Admin API (`https://id.keshavsingh.in`, repo: keshavsingh3197/admin),
 *    which manages MongoDB (`AdminDb`) securely behind strict CORS & rate limiting.
 *  - Override with `VITE_TELEMETRY_API_URL` for local Admin.Api testing (e.g. `http://localhost:5000`).
 *  - Gracefully falls back to transparent local session counters if the API is temporarily unreachable.
 */
const DEFAULT_ADMIN_API = 'https://id.keshavsingh.in';
const API_BASE = (import.meta.env.VITE_TELEMETRY_API_URL || DEFAULT_ADMIN_API).replace(/\/+$/, '');
const STORAGE_KEY = 'keshav_arcade_local_stats_v1';
const STARRED_KEY = 'keshav_arcade_starred_v1';

export const COUNTRY_META = {
  IN: { name: 'India', flag: '🇮🇳' },
  US: { name: 'United States', flag: '🇺🇸' },
  JP: { name: 'Japan', flag: '🇯🇵' },
  GB: { name: 'United Kingdom', flag: '🇬🇧' },
  DE: { name: 'Germany', flag: '🇩🇪' },
  CA: { name: 'Canada', flag: '🇨🇦' },
  BR: { name: 'Brazil', flag: '🇧🇷' },
  AU: { name: 'Australia', flag: '🇦🇺' },
  FR: { name: 'France', flag: '🇫🇷' },
  SG: { name: 'Singapore', flag: '🇸🇬' },
  ID: { name: 'Indonesia', flag: '🇮🇩' },
  PH: { name: 'Philippines', flag: '🇵🇭' },
  AE: { name: 'UAE', flag: '🇦🇪' }
};

export function getTelemetryApiBase() {
  return API_BASE;
}

export function getCountryDisplay(code = 'IN') {
  const up = String(code || 'IN').toUpperCase();
  if (COUNTRY_META[up]) return COUNTRY_META[up];
  const flag = /^[A-Z]{2}$/.test(up)
    ? String.fromCodePoint(...[...up].map((ch) => 127397 + ch.charCodeAt(0)))
    : '🌍';
  return { name: up, flag };
}

/**
 * Strictly constructs safe profile URLs ONLY from validated usernames.
 * Never accepts arbitrary external URLs!
 */
export function buildSafeSocialLinks(socials = {}) {
  const templates = {
    github: { label: 'GitHub', icon: 'GH', url: (u) => `https://github.com/${u}` },
    youtube: { label: 'YouTube', icon: 'YT', url: (u) => `https://www.youtube.com/@${u}` },
    instagram: { label: 'Instagram', icon: 'IG', url: (u) => `https://www.instagram.com/${u}/` },
    facebook: { label: 'Facebook', icon: 'FB', url: (u) => `https://www.facebook.com/${u}` },
    x: { label: 'X', icon: 'X', url: (u) => `https://x.com/${u}` }
  };
  const validHandle = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/;
  const out = [];
  for (const [k, handle] of Object.entries(socials || {})) {
    if (templates[k] && typeof handle === 'string' && validHandle.test(handle)) {
      out.push({
        platform: k,
        label: templates[k].label,
        icon: templates[k].icon,
        handle,
        href: templates[k].url(handle)
      });
    }
  }
  return out;
}

export function getCreatorAvatar(creator) {
  const gh = creator?.socials?.github;
  if (gh && /^[A-Za-z0-9-]+$/.test(gh)) {
    return `https://github.com/${gh}.png?size=96`;
  }
  return null;
}

function readLocalStore() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
  } catch {
    return {};
  }
}

function writeLocalStore(obj) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(obj));
  } catch {}
}

export function getStarredSlugs() {
  try {
    return new Set(JSON.parse(localStorage.getItem(STARRED_KEY) || '[]'));
  } catch {
    return new Set();
  }
}

/**
 * Fires one anonymous page-visit beacon to the central Admin Analytics API
 * so games.keshavsingh.in traffic appears inside admin.keshavsingh.in.
 */
export function trackWebsiteVisit(path = window.location.pathname) {
  if (!API_BASE) return;
  try {
    fetch(`${API_BASE}/api/analytics/visit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        websiteKey: 'games',
        path,
        referrer: document.referrer || null
      }),
      keepalive: true
    }).catch(() => {});
  } catch {}
}

/**
 * Records a view, play, star, or unstar event via the central Admin MongoDB API (+ local fallback).
 */
export async function trackEvent(slug, eventType) {
  const store = readLocalStore();
  if (!store[slug]) store[slug] = { views: 0, plays: 0, stars: 0 };
  if (eventType === 'view') store[slug].views += 1;
  if (eventType === 'play') store[slug].plays += 1;
  if (eventType === 'star') store[slug].stars += 1;
  if (eventType === 'unstar') store[slug].stars = Math.max(0, store[slug].stars - 1);
  writeLocalStore(store);

  if (API_BASE) {
    try {
      const res = await fetch(`${API_BASE}/api/arcade/events`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug, event: eventType }),
        keepalive: true
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.totals) return data.totals;
      }
    } catch {
      // Non-blocking fallback to local counters
    }
  }
  return store[slug];
}

export async function toggleStar(slug) {
  const starred = getStarredSlugs();
  const nowStarred = !starred.has(slug);
  if (nowStarred) starred.add(slug);
  else starred.delete(slug);
  try {
    localStorage.setItem(STARRED_KEY, JSON.stringify([...starred]));
  } catch {}
  await trackEvent(slug, nowStarred ? 'star' : 'unstar');
  return nowStarred;
}

/**
 * Fetches leaderboard stats for `today | week | month | all` and optional ISO country (`ALL` or `IN`, `US`, etc.)
 * from Keshav's central Admin MongoDB API (`id.keshavsingh.in/api/arcade/leaderboard`).
 */
export async function fetchLeaderboardStats(catalog, range = 'all', country = 'ALL') {
  const catalogGamesByCountry = {};
  for (const g of catalog) {
    if (g.status !== 'live') continue;
    const cCode = (g.creator?.country || 'IN').toUpperCase();
    catalogGamesByCountry[cCode] = (catalogGamesByCountry[cCode] || 0) + 1;
  }

  if (API_BASE) {
    try {
      const qs = new URLSearchParams({ range, country });
      const res = await fetch(`${API_BASE}/api/arcade/leaderboard?${qs.toString()}`);
      if (res.ok) {
        const data = await res.json();
        const mergedCountries = new Map();
        for (const [cCode, gamesCount] of Object.entries(catalogGamesByCountry)) {
          mergedCountries.set(cCode, { country: cCode, games: gamesCount, views: 0, plays: 0, stars: 0, score: 0 });
        }
        for (const row of data.countries || []) {
          const cCode = String(row.country || '').toUpperCase();
          if (!/^[A-Z]{2}$/.test(cCode)) continue;
          const prev = mergedCountries.get(cCode) || { country: cCode, games: 0, views: 0, plays: 0, stars: 0, score: 0 };
          mergedCountries.set(cCode, {
            country: cCode,
            games: prev.games,
            views: Number(row.views || 0),
            plays: Number(row.plays || 0),
            stars: Number(row.stars || 0),
            score: Number(row.score || 0)
          });
        }
        return {
          mode: 'mongodb',
          source: data.source || 'admin-mongodb',
          bySlug: data.bySlug || {},
          countries: [...mergedCountries.values()].sort((a, b) => b.score - a.score || b.games - a.games)
        };
      }
    } catch {
      // Gracefully fall back to local session telemetry
    }
  }

  const local = readLocalStore();
  const bySlug = {};
  const countryTotals = {};

  for (const g of catalog) {
    const rec = local[g.slug] || { views: 0, plays: 0, stars: 0 };
    const cCode = (g.creator?.country || 'IN').toUpperCase();
    if (country === 'ALL' || country === cCode) {
      bySlug[g.slug] = {
        views: rec.views,
        plays: rec.plays,
        stars: rec.stars,
        score: rec.plays * 3 + rec.stars * 5 + rec.views
      };
    }
    if (!countryTotals[cCode]) {
      countryTotals[cCode] = { country: cCode, games: 0, plays: 0, stars: 0, views: 0, score: 0 };
    }
    if (g.status === 'live') countryTotals[cCode].games += 1;
    countryTotals[cCode].plays += rec.plays;
    countryTotals[cCode].stars += rec.stars;
    countryTotals[cCode].views += rec.views;
    countryTotals[cCode].score += rec.plays * 3 + rec.stars * 5 + rec.views;
  }

  return {
    mode: 'local',
    source: 'local-session',
    bySlug,
    countries: Object.values(countryTotals).sort((a, b) => b.score - a.score)
  };
}
