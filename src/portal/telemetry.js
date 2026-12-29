/**
 * Secure Frontend Telemetry & Leaderboard Client for Keshav Games Arcade.
 *
 * SECURITY:
 *  - ZERO database credentials ever touch the browser!
 *  - When `VITE_TELEMETRY_API_URL` is configured (pointing to our MongoDB backend API
 *    deployed on Render / Vercel / Cloudflare), real global Today/Weekly/Monthly/All-Time
 *    and Country-Wise stats sync automatically.
 *  - When running locally or before deploying the MongoDB API, falls back cleanly to
 *    transparent local session tracking (localStorage) with zero errors or fake numbers.
 */
const API_BASE = (import.meta.env.VITE_TELEMETRY_API_URL || '').replace(/\/$/, '');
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

export function getCountryDisplay(code = 'IN') {
  const up = String(code || 'IN').toUpperCase();
  if (COUNTRY_META[up]) return COUNTRY_META[up];
  // Compute Unicode regional indicator flag for any valid 2-letter ISO code!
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

export function isLiveMongoConnected() {
  return Boolean(API_BASE);
}

/**
 * Records a view, play, or star event (globally via MongoDB API when configured + locally).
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
      await fetch(`${API_BASE}/api/arcade/events`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug, event: eventType }),
        keepalive: true
      });
    } catch {
      // Non-blocking telemetry failure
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
 * Fetches leaderboard stats for `today | week | month | all` and optional ISO country (`ALL` or `IN`, `US`, etc.).
 */
export async function fetchLeaderboardStats(catalog, range = 'all', country = 'ALL') {
  if (API_BASE) {
    try {
      const qs = new URLSearchParams({ range, country });
      const res = await fetch(`${API_BASE}/api/arcade/leaderboard?${qs.toString()}`);
      if (res.ok) {
        const data = await res.json();
        return { mode: 'mongodb', bySlug: data.bySlug || {}, countries: data.countries || [] };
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
      countryTotals[cCode] = { country: cCode, games: 0, plays: 0, stars: 0, views: 0 };
    }
    if (g.status === 'live') countryTotals[cCode].games += 1;
    countryTotals[cCode].plays += rec.plays;
    countryTotals[cCode].stars += rec.stars;
    countryTotals[cCode].views += rec.views;
  }

  return {
    mode: 'local',
    bySlug,
    countries: Object.values(countryTotals).sort((a, b) => b.plays + b.stars - (a.plays + a.stars))
  };
}
