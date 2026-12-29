import { GAMES_CATALOG } from '../catalog/games.catalog.js';
import {
  buildSafeSocialLinks,
  fetchLeaderboardStats,
  getCountryDisplay,
  getCreatorAvatar,
  getStarredSlugs,
  toggleStar,
  trackEvent,
  trackWebsiteVisit
} from './telemetry.js';

const heroEl = document.getElementById('hero-spotlight');
const gridEl = document.getElementById('games-grid');
const pillsEl = document.getElementById('genre-pills');
const searchEl = document.getElementById('game-search');
const modal = document.getElementById('info-modal');
const modalBody = document.getElementById('modal-body');

const rangeTabsEl = document.getElementById('range-tabs');
const countrySelectEl = document.getElementById('country-filter');
const telemetryStatusEl = document.getElementById('telemetry-status');
const lbRangeLabelEl = document.getElementById('lb-range-label');
const lbGamesEl = document.getElementById('lb-games-list');
const lbCreatorsEl = document.getElementById('lb-creators-list');
const lbCountriesEl = document.getElementById('lb-countries-list');

let activeGenre = 'All';
let query = '';
let activeRange = 'all';
let activeCountry = 'ALL';
let latestStats = { mode: 'local', bySlug: {}, countries: [] };

const RANGE_NAMES = { today: 'Today', week: 'This Week', month: 'This Month', all: 'All Time' };

function renderCreatorStrip(creator) {
  const country = getCountryDisplay(creator?.country);
  const avatarUrl = getCreatorAvatar(creator);
  const initials = (creator?.name || 'C').slice(0, 2).toUpperCase();
  const socials = buildSafeSocialLinks(creator?.socials);

  const avatarHtml = avatarUrl
    ? `<img class="creator-avatar" src="${avatarUrl}" alt="${creator.name}" loading="lazy" onerror="this.style.display='none'" />`
    : `<span class="creator-avatar-fallback">${initials}</span>`;

  const socialsHtml = socials
    .map(
      (s) =>
        `<a class="s-badge ${s.platform}" href="${s.href}" target="_blank" rel="noopener" title="${s.label}: @${s.handle}">${s.icon}</a>`
    )
    .join('');

  return `
    <div class="creator-row">
      <div class="creator-id">
        ${avatarHtml}
        <div class="creator-meta">
          <span class="creator-name">${creator?.name || 'Community Creator'}</span>
          <span class="creator-country">${country.flag} ${country.name}</span>
        </div>
      </div>
      <div class="creator-socials">${socialsHtml}</div>
    </div>
  `;
}

function getGameStat(slug) {
  return latestStats.bySlug[slug] || { views: 0, plays: 0, stars: 0, score: 0 };
}

function renderHero() {
  const featured = GAMES_CATALOG.find((g) => g.featured) || GAMES_CATALOG[0];
  const st = getGameStat(featured.slug);
  const starred = getStarredSlugs().has(featured.slug);

  heroEl.innerHTML = `
    <div class="hero-media">
      <img src="${featured.thumbnail}" alt="${featured.title} 3D Screenshot" />
    </div>
    <div class="hero-content">
      <span class="pill-badge">★ FEATURED GAME · ${featured.badge}</span>
      <h1 class="hero-title">${featured.title}</h1>
      <p class="hero-desc">${featured.description}</p>
      ${renderCreatorStrip(featured.creator)}
      <div class="tag-row">
        ${featured.tags.map((t) => `<span class="tag">${t}</span>`).join('')}
      </div>
      <div class="hero-actions">
        <a href="${featured.playUrl}" class="btn-play" data-play="${featured.slug}">▶ PLAY NOW (FULL 3D)</a>
        <button class="btn-secondary ${starred ? 'starred' : ''}" data-star="${featured.slug}">
          ${starred ? '★' : '☆'} STAR (${st.stars})
        </button>
        <button class="btn-secondary" data-info="${featured.slug}">⌨ CONTROLS</button>
      </div>
    </div>
  `;
}

function renderGenres() {
  const genres = ['All', ...new Set(GAMES_CATALOG.map((g) => g.genre))];
  pillsEl.innerHTML = genres
    .map((g) => `<button class="genre-btn ${g === activeGenre ? 'active' : ''}" data-genre="${g}">${g}</button>`)
    .join('');
}

function renderGrid() {
  const q = query.trim().toLowerCase();
  const starredSet = getStarredSlugs();

  const list = GAMES_CATALOG.filter((g) => {
    const matchGenre = activeGenre === 'All' || g.genre === activeGenre;
    const cInfo = getCountryDisplay(g.creator?.country);
    const hay = `${g.title} ${g.subtitle} ${g.genre} ${g.tags.join(' ')} ${g.creator?.name || ''} ${cInfo.name}`.toLowerCase();
    return matchGenre && (!q || hay.includes(q));
  });

  if (!list.length) {
    gridEl.innerHTML = `<p style="color:#9ea8c4;padding:20px 0;">No games matched "${query}". Try clearing your search filter.</p>`;
    return;
  }

  gridEl.innerHTML = list
    .map((g) => {
      const thumbHtml = g.thumbnail
        ? `<img src="${g.thumbnail}" alt="${g.title}" />`
        : `<span class="card-emoji">${g.emoji || '🎮'}</span>`;
      const thumbStyle = g.thumbnail ? '' : `style="background:${g.gradient}"`;
      const isLive = g.status === 'live';
      const st = getGameStat(g.slug);
      const isStarred = starredSet.has(g.slug);
      const fmtLabel = g.format === 'html-dropin' ? '1-FILE HTML' : '3D THREE.JS';

      return `
        <article class="game-card">
          <div class="card-thumb" ${thumbStyle}>
            ${thumbHtml}
            <span class="card-status ${isLive ? 'live' : ''}">${g.badge}</span>
            <span class="card-format">${fmtLabel}</span>
          </div>
          <div class="card-body">
            <div class="card-genre">${g.genre}</div>
            <h3 class="card-title">${g.title}</h3>
            <p class="card-sub">${g.subtitle}</p>
            ${renderCreatorStrip(g.creator)}
            <div class="card-metrics">
              <span>▶ ${st.plays} Plays</span>
              <span>👁 ${st.views} Views</span>
              <span>⭐ ${st.stars} Stars</span>
            </div>
            <div class="card-actions">
              ${
                isLive
                  ? `<a href="${g.playUrl}" class="btn-play" data-play="${g.slug}">▶ PLAY</a>`
                  : `<a href="#contribute" class="btn-disabled">BUILD VIA PR</a>`
              }
              <button class="btn-secondary ${isStarred ? 'starred' : ''}" data-star="${g.slug}" title="Star this game">
                ${isStarred ? '★' : '☆'}
              </button>
              <button class="btn-secondary" data-info="${g.slug}">INFO</button>
            </div>
          </div>
        </article>
      `;
    })
    .join('');
}

function populateCountryDropdown() {
  const codes = new Set(['IN', 'US', 'JP', 'GB', 'DE', 'CA', 'BR']);
  GAMES_CATALOG.forEach((g) => {
    if (g.creator?.country) codes.add(g.creator.country.toUpperCase());
  });
  latestStats.countries.forEach((c) => {
    if (c.country) codes.add(c.country.toUpperCase());
  });

  const currentVal = activeCountry;
  countrySelectEl.innerHTML =
    `<option value="ALL">🌍 All Countries</option>` +
    [...codes]
      .sort()
      .map((code) => {
        const d = getCountryDisplay(code);
        return `<option value="${code}" ${code === currentVal ? 'selected' : ''}>${d.flag} ${d.name}</option>`;
      })
      .join('');
}

function renderLeaderboards() {
  const cLabel = activeCountry === 'ALL' ? 'Global' : `${getCountryDisplay(activeCountry).flag} ${getCountryDisplay(activeCountry).name}`;
  lbRangeLabelEl.textContent = `${RANGE_NAMES[activeRange]} · ${cLabel}`;

  telemetryStatusEl.innerHTML =
    latestStats.mode === 'mongodb'
      ? `<span class="status-dot live"></span> <strong>Live Global MongoDB Telemetry Active</strong> — synced securely via <code>id.keshavsingh.in</code> (zero frontend DB credentials).`
      : `<span class="status-dot"></span> <span>Local session counters active — syncs automatically with <code>id.keshavsingh.in</code> MongoDB API once deployed.</span>`;

  // 1. Top Performing Games (matches creator country OR has player activity from that country)
  const rankedGames = GAMES_CATALOG.filter((g) => g.status === 'live')
    .filter(
      (g) =>
        activeCountry === 'ALL' ||
        (g.creator?.country || '').toUpperCase() === activeCountry ||
        getGameStat(g.slug).score > 0
    )
    .map((g) => ({ game: g, stat: getGameStat(g.slug) }))
    .sort((a, b) => b.stat.score - a.stat.score);

  if (!rankedGames.length) {
    lbGamesEl.innerHTML = `<div class="lb-row"><span class="lb-meta">No live games submitted from ${cLabel} yet — be the first creator to represent ${cLabel} via GitHub PR!</span></div>`;
  } else {
    lbGamesEl.innerHTML = rankedGames
      .map(({ game, stat }, idx) => {
        const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`;
        const c = getCountryDisplay(game.creator?.country);
        return `
          <div class="lb-row">
            <div class="lb-row-left">
              <span class="lb-rank">${medal}</span>
              <div class="lb-info">
                <a class="lb-name" href="${game.playUrl}" data-play="${game.slug}">${game.title}</a>
                <span class="lb-meta">by ${game.creator?.name} ${c.flag} · ${game.genre}</span>
              </div>
            </div>
            <div class="lb-stats">
              <span title="Plays">▶ ${stat.plays}</span>
              <span title="Views">👁 ${stat.views}</span>
              <span title="Stars">⭐ ${stat.stars}</span>
            </div>
          </div>
        `;
      })
      .join('');
  }

  // 2. Top Creators Aggregation
  const creatorMap = new Map();
  for (const g of GAMES_CATALOG) {
    if (g.status !== 'live') continue;
    const key = g.creator?.socials?.github || g.creator?.name || 'community';
    const st = getGameStat(g.slug);
    if (!creatorMap.has(key)) {
      creatorMap.set(key, { creator: g.creator, games: 0, plays: 0, views: 0, stars: 0 });
    }
    const entry = creatorMap.get(key);
    entry.games += 1;
    entry.plays += st.plays;
    entry.views += st.views;
    entry.stars += st.stars;
  }

  const rankedCreators = [...creatorMap.values()].sort(
    (a, b) => b.plays * 3 + b.stars * 5 - (a.plays * 3 + a.stars * 5)
  );

  lbCreatorsEl.innerHTML = rankedCreators
    .map((item, idx) => {
      const av = getCreatorAvatar(item.creator);
      const c = getCountryDisplay(item.creator?.country);
      const socials = buildSafeSocialLinks(item.creator?.socials)
        .map((s) => `<a class="s-badge ${s.platform}" href="${s.href}" target="_blank" rel="noopener">${s.icon}</a>`)
        .join('');
      return `
        <div class="lb-row">
          <div class="lb-row-left">
            <span class="lb-rank">#${idx + 1}</span>
            ${av ? `<img class="creator-avatar" src="${av}" alt="${item.creator?.name}" />` : ''}
            <div class="lb-info">
              <span class="lb-name">${item.creator?.name} ${c.flag}</span>
              <span class="lb-meta">${item.games} Live Game${item.games > 1 ? 's' : ''} · ▶ ${item.plays} · ⭐ ${item.stars}</span>
            </div>
          </div>
          <div class="creator-socials">${socials}</div>
        </div>
      `;
    })
    .join('');

  // 3. Country-Wise Chips
  lbCountriesEl.innerHTML = latestStats.countries
    .map((row) => {
      const c = getCountryDisplay(row.country);
      const gamesBadge = row.games ? `${row.games} game${row.games === 1 ? '' : 's'} · ` : '';
      return `
        <button class="country-chip" data-pick-country="${row.country}">
          <span>${c.flag} <strong>${c.name}</strong></span>
          <span style="color:#9ea8c4;">${gamesBadge}▶ ${row.plays} · 👁 ${row.views} · ⭐ ${row.stars}</span>
        </button>
      `;
    })
    .join('');
}

async function refreshTelemetry() {
  latestStats = await fetchLeaderboardStats(GAMES_CATALOG, activeRange, activeCountry);
  populateCountryDropdown();
  renderHero();
  renderGrid();
  renderLeaderboards();
}

function openInfoModal(slug) {
  const g = GAMES_CATALOG.find((x) => x.slug === slug);
  if (!g) return;
  modalBody.innerHTML = `
    <span class="pill-badge">${g.genre} · ${g.badge}</span>
    <h2 style="font-family:'Chakra Petch',sans-serif;font-size:28px;margin-bottom:8px;">${g.title}</h2>
    <p style="color:#b8c0d9;font-size:14px;margin-bottom:14px;">${g.description}</p>
    ${renderCreatorStrip(g.creator)}
    <h4 style="font-family:'Chakra Petch',sans-serif;color:#f7c355;font-size:12.5px;letter-spacing:1.2px;">CONTROLS</h4>
    <table class="ctrl-table">
      ${g.controls.map(([k, v]) => `<tr><td>${k}</td><td>${v}</td></tr>`).join('')}
    </table>
    <div style="display:flex;gap:10px;flex-wrap:wrap;">
      ${
        g.status === 'live'
          ? `<a href="${g.playUrl}" class="btn-play" data-play="${g.slug}" style="flex:1;">▶ LAUNCH GAME</a>`
          : `<a href="https://github.com/keshavsingh3197/keshav-games" target="_blank" rel="noopener" class="btn-gold" style="flex:1;">🚀 BUILD &amp; SUBMIT PR</a>`
      }
      <a href="/skills/build-arcade-game-SKILL.md" download="build-arcade-game-SKILL.md" class="btn-secondary">⬇ AI Skill</a>
    </div>
  `;
  modal.classList.remove('hidden');
}

function openContributeModal() {
  modalBody.innerHTML = `
    <span class="pill-badge">🤝 OPEN-SOURCE CONTRIBUTION GUIDE</span>
    <h2 style="font-family:'Chakra Petch',sans-serif;font-size:26px;margin-bottom:8px;">Publish Your Browser Game in 3 Easy Steps</h2>
    <p style="color:#b8c0d9;font-size:13.5px;margin-bottom:12px;">
      Anyone worldwide can build a 2D or 3D browser game (with AI or by hand) and open a Pull Request. Once reviewed,
      your game goes live on <strong>games.keshavsingh.in</strong> with your avatar, country flag &amp; verified social profiles!
    </p>
    <h4 style="color:#f7c355;font-family:'Chakra Petch',sans-serif;font-size:13px;">Option A — Super Easy Single HTML File</h4>
    <div class="code-block">public/community/my-game/index.html   (drop your HTML/Canvas/Three.js game!)
public/thumbnails/my-game.jpg         (16:9 screenshot)
src/catalog/games.catalog.js          (add your card + creator username!)</div>
    <h4 style="color:#22d3ee;font-family:'Chakra Petch',sans-serif;font-size:13px;">Option B — Pro Modular Vite + Three.js</h4>
    <div class="code-block">play/my-3d-game/index.html + src/     (import 'three' directly!)
vite.config.js                        (register in rollupOptions.input)
npm run validate && npm run build     (auto-checks links, security & build)</div>
    <h4 style="color:#4ade80;font-family:'Chakra Petch',sans-serif;font-size:13px;">Strict Safe Profile Policy (Usernames Only!)</h4>
    <p style="color:#b8c0d9;font-size:13px;margin:6px 0 16px;">
      No arbitrary external URLs are permitted. Provide <strong>usernames only</strong> for
      <code>github</code>, <code>youtube</code>, <code>instagram</code>, <code>facebook</code>, or <code>x</code> plus your 2-letter
      ISO country code (e.g. <code>IN</code>, <code>US</code>, <code>JP</code>).
    </p>
    <div style="display:flex;gap:10px;flex-wrap:wrap;">
      <a href="/skills/build-arcade-game-SKILL.md" download="build-arcade-game-SKILL.md" class="btn-gold" style="flex:1;">⬇ Download AI SKILL.md</a>
      <a href="https://github.com/keshavsingh3197/keshav-games/blob/main/CONTRIBUTING.md" target="_blank" rel="noopener" class="btn-outline" style="flex:1;">🚀 Open GitHub Repo</a>
    </div>
  `;
  modal.classList.remove('hidden');
}

// --- Event Delegation ---
document.addEventListener('click', async (e) => {
  const genreBtn = e.target.closest('[data-genre]');
  if (genreBtn) {
    activeGenre = genreBtn.dataset.genre;
    renderGenres();
    renderGrid();
    return;
  }

  const rangeBtn = e.target.closest('[data-range]');
  if (rangeBtn) {
    activeRange = rangeBtn.dataset.range;
    rangeTabsEl.querySelectorAll('.range-btn').forEach((b) => b.classList.toggle('active', b === rangeBtn));
    await refreshTelemetry();
    return;
  }

  const pickCountry = e.target.closest('[data-pick-country]');
  if (pickCountry) {
    activeCountry = pickCountry.dataset.pickCountry;
    countrySelectEl.value = activeCountry;
    await refreshTelemetry();
    return;
  }

  const starBtn = e.target.closest('[data-star]');
  if (starBtn) {
    await toggleStar(starBtn.dataset.star);
    await refreshTelemetry();
    return;
  }

  const playLink = e.target.closest('[data-play]');
  if (playLink) {
    trackEvent(playLink.dataset.play, 'play');
    return;
  }

  const infoBtn = e.target.closest('[data-info]');
  if (infoBtn) {
    openInfoModal(infoBtn.dataset.info);
    return;
  }

  if (e.target.id === 'btn-copy-ai-prompt') {
    const mode = document.getElementById('skill-format-select')?.value || 'html-dropin';
    const prompts = {
      'html-dropin':
        'Use the build-arcade-game SKILL.md for keshavsingh3197/keshav-games. I choose Option 1: Easy 1-File HTML Web Page (single self-contained index.html in public/community/<slug>/index.html, zero Node/build tools needed). Ask me for my game idea, then let me review before creating the PR entry with my country code and social usernames only.',
      'vite-3d':
        'Use the build-arcade-game SKILL.md for keshavsingh3197/keshav-games. I choose Option 2: Pro Modular 3D Game (Vite + Three.js under play/<slug>/). Ask me for my 3D game idea, self-test visually, and let me review before PR submission.',
      improve:
        'Use the build-arcade-game SKILL.md for keshavsingh3197/keshav-games. I choose Option 3: Improve an Existing Arcade Game (such as Hakone Drift 3D). Ask me what feature, track, car, or fix I want to add, then let me review before opening a PR.',
      standalone:
        'Use the build-arcade-game SKILL.md for keshavsingh3197/keshav-games. I choose Option 4: Standalone Local HTML Preview Only. Give me ONE single self-contained HTML file I can open directly in my browser to play and review first before deciding whether to share via GitHub PR.'
    };
    const text = prompts[mode] || prompts['html-dropin'];
    navigator.clipboard?.writeText(text).then(() => {
      e.target.textContent = '✓ Prompt Copied!';
      setTimeout(() => { e.target.textContent = '📋 Copy AI Prompt'; }, 2200);
    }).catch(() => {
      window.prompt('Copy this prompt into Antigravity, Cursor, ChatGPT, Gemini, or Claude:', text);
    });
    return;
  }

  if (e.target.id === 'btn-open-contrib-guide') {
    openContributeModal();
    return;
  }

  if (e.target.id === 'modal-close' || e.target === modal) {
    modal.classList.add('hidden');
  }
});

countrySelectEl.addEventListener('change', async () => {
  activeCountry = countrySelectEl.value;
  await refreshTelemetry();
});

searchEl.addEventListener('input', () => {
  query = searchEl.value;
  renderGrid();
});

// Record portal visit & flagship game view, then hydrate live leaderboards
renderGenres();
trackWebsiteVisit('/');
trackEvent('hakone-drift', 'view').finally(() => {
  refreshTelemetry();
});
