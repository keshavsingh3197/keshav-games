/**
 * Secure Zero-Credential-Exposure MongoDB Telemetry Microservice for games.keshavsingh.in.
 *
 * SECURITY GUARANTEES:
 *  - `MONGODB_URI` lives ONLY in server environment variables (Render/Vercel/Railway/.env),
 *    NEVER in frontend JavaScript or GitHub Pages!
 *  - Strictly validates game slugs & event types (`view` | `play` | `star` | `unstar`).
 *  - Detects visitor country safely via reverse-proxy headers (Cloudflare `CF-IPCountry`
 *    or Vercel `x-vercel-ip-country`) without storing raw visitor IP addresses.
 *  - Aggregates exact `today`, `week`, `month`, `all`, and `country`-wise leaderboards!
 */
import express from 'express';
import cors from 'cors';
import { MongoClient } from 'mongodb';

const PORT = Number(process.env.PORT || 8787);
const MONGODB_URI = process.env.MONGODB_URI;
const DB_NAME = process.env.MONGODB_DB || 'keshav_games_arcade';
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || 'https://games.keshavsingh.in,http://127.0.0.1:5178,http://localhost:5178')
  .split(',')
  .map((s) => s.trim());

if (!MONGODB_URI) {
  console.error('ERROR: MONGODB_URI environment variable is required (never commit it to Git!).');
  process.exit(1);
}

const app = express();
app.use(express.json({ limit: '8kb' }));
app.use(cors({
  origin(origin, cb) {
    if (!origin || ALLOWED_ORIGINS.includes(origin)) return cb(null, true);
    return cb(new Error('Origin not allowed'));
  }
}));

// Lightweight in-memory rate limiter (max 60 events / minute per IP)
const rateMap = new Map();
function rateLimit(req, res, next) {
  const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'anon').toString().split(',')[0].trim();
  const now = Date.now();
  const entry = rateMap.get(ip) || { count: 0, resetAt: now + 60_000 };
  if (now > entry.resetAt) {
    entry.count = 0;
    entry.resetAt = now + 60_000;
  }
  entry.count += 1;
  rateMap.set(ip, entry);
  if (entry.count > 60) return res.status(429).json({ error: 'Too many requests' });
  next();
}

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const VALID_EVENTS = new Set(['view', 'play', 'star', 'unstar']);

function getTimeBuckets(now = new Date()) {
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');

  // ISO week bucket YYYY-Www
  const tmp = new Date(Date.UTC(y, now.getUTCMonth(), now.getUTCDate()));
  const dayNum = tmp.getUTCDay() || 7;
  tmp.setUTCDate(tmp.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(tmp.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((tmp - yearStart) / 86400000) + 1) / 7);

  return {
    today: `d:${y}-${m}-${d}`,
    week: `w:${tmp.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`,
    month: `m:${y}-${m}`,
    all: 'all'
  };
}

function getVisitorCountry(req) {
  const raw = (
    req.headers['cf-ipcountry'] ||
    req.headers['x-vercel-ip-country'] ||
    req.headers['x-country-code'] ||
    'ZZ'
  ).toString().trim().toUpperCase();
  return /^[A-Z]{2}$/.test(raw) ? raw : 'ZZ';
}

const client = new MongoClient(MONGODB_URI);
await client.connect();
const db = client.db(DB_NAME);
const statsCol = db.collection('arcade_stats');
await statsCol.createIndex({ bucket: 1, country: 1, slug: 1 }, { unique: true });

app.get('/health', (_req, res) => res.json({ ok: true, service: 'keshav-games-telemetry' }));

app.post('/api/arcade/events', rateLimit, async (req, res) => {
  const { slug, event } = req.body || {};
  if (!slug || !SLUG_RE.test(slug) || !VALID_EVENTS.has(event)) {
    return res.status(400).json({ error: 'Invalid slug or event' });
  }

  const buckets = getTimeBuckets();
  const visitorCountry = getVisitorCountry(req);
  const inc = {};
  if (event === 'view') inc.views = 1;
  if (event === 'play') inc.plays = 1;
  if (event === 'star') inc.stars = 1;
  if (event === 'unstar') inc.stars = -1;

  // Record across all 4 timeframe buckets (today, week, month, all) + country & ALL rollup!
  const ops = [];
  for (const bucket of Object.values(buckets)) {
    for (const c of ['ALL', visitorCountry]) {
      if (c === 'ZZ') continue;
      ops.push({
        updateOne: {
          filter: { bucket, country: c, slug },
          update: { $inc: inc, $set: { updatedAt: new Date() } },
          upsert: true
        }
      });
    }
  }
  await statsCol.bulkWrite(ops, { ordered: false });
  res.json({ ok: true });
});

app.get('/api/arcade/leaderboard', async (req, res) => {
  const rangeKey = ['today', 'week', 'month', 'all'].includes(req.query.range) ? req.query.range : 'all';
  const country = /^[A-Z]{2}$/.test(String(req.query.country || '').toUpperCase())
    ? String(req.query.country).toUpperCase()
    : 'ALL';
  const bucket = getTimeBuckets()[rangeKey];

  const rows = await statsCol.find({ bucket, country }).toArray();
  const bySlug = {};
  for (const r of rows) {
    const views = Math.max(0, r.views || 0);
    const plays = Math.max(0, r.plays || 0);
    const stars = Math.max(0, r.stars || 0);
    bySlug[r.slug] = { views, plays, stars, score: plays * 3 + stars * 5 + views };
  }

  // Country-wise rollup across this timeframe
  const countryAgg = await statsCol
    .aggregate([
      { $match: { bucket, country: { $ne: 'ALL' } } },
      {
        $group: {
          _id: '$country',
          views: { $sum: '$views' },
          plays: { $sum: '$plays' },
          stars: { $sum: '$stars' },
          games: { $addToSet: '$slug' }
        }
      },
      { $sort: { plays: -1, stars: -1, views: -1 } },
      { $limit: 12 }
    ])
    .toArray();

  const countries = countryAgg.map((c) => ({
    country: c._id,
    views: Math.max(0, c.views || 0),
    plays: Math.max(0, c.plays || 0),
    stars: Math.max(0, c.stars || 0),
    games: c.games.length
  }));

  res.json({ range: rangeKey, country, bySlug, countries });
});

app.listen(PORT, () => console.log(`Telemetry API running on :${PORT}`));
