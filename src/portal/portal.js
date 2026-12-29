import { GAMES_CATALOG } from '../catalog/games.catalog.js';

const heroEl = document.getElementById('hero-spotlight');
const gridEl = document.getElementById('games-grid');
const pillsEl = document.getElementById('genre-pills');
const searchEl = document.getElementById('game-search');
const modal = document.getElementById('info-modal');
const modalBody = document.getElementById('modal-body');

let activeGenre = 'All';
let query = '';

function renderHero() {
  const featured = GAMES_CATALOG.find((g) => g.featured) || GAMES_CATALOG[0];
  heroEl.innerHTML = `
    <div class="hero-media">
      <img src="${featured.thumbnail}" alt="${featured.title} 3D Screenshot" />
    </div>
    <div class="hero-content">
      <span class="pill-badge">★ FEATURED GAME · ${featured.badge}</span>
      <h1 class="hero-title">${featured.title}</h1>
      <p class="hero-desc">${featured.description}</p>
      <div class="tag-row">
        ${featured.tags.map((t) => `<span class="tag">${t}</span>`).join('')}
      </div>
      <div class="hero-actions">
        <a href="${featured.playUrl}" class="btn-play">▶ PLAY NOW (FULL 3D)</a>
        <button class="btn-secondary" data-info="${featured.slug}">⌨ CONTROLS &amp; INFO</button>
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
  const list = GAMES_CATALOG.filter((g) => {
    const matchGenre = activeGenre === 'All' || g.genre === activeGenre;
    const hay = `${g.title} ${g.subtitle} ${g.genre} ${g.tags.join(' ')}`.toLowerCase();
    return matchGenre && (!q || hay.includes(q));
  });

  if (!list.length) {
    gridEl.innerHTML = `<p style="color:#9ea7c2;padding:20px 0;">No games matched "${query}". Try clearing the search filter.</p>`;
    return;
  }

  gridEl.innerHTML = list
    .map((g) => {
      const thumbHtml = g.thumbnail
        ? `<img src="${g.thumbnail}" alt="${g.title}" />`
        : `<span class="card-emoji">${g.emoji || '🎮'}</span>`;
      const thumbStyle = g.thumbnail ? '' : `style="background:${g.gradient}"`;
      const isLive = g.status === 'live';

      return `
        <article class="game-card">
          <div class="card-thumb" ${thumbStyle}>
            ${thumbHtml}
            <span class="card-status ${isLive ? 'live' : ''}">${g.badge}</span>
          </div>
          <div class="card-body">
            <div class="card-genre">${g.genre}</div>
            <h3 class="card-title">${g.title}</h3>
            <p class="card-sub">${g.subtitle}</p>
            <div class="card-actions">
              ${
                isLive
                  ? `<a href="${g.playUrl}" class="btn-play">▶ PLAY</a>`
                  : `<span class="btn-disabled">COMING SOON</span>`
              }
              <button class="btn-secondary" data-info="${g.slug}">INFO</button>
            </div>
          </div>
        </article>
      `;
    })
    .join('');
}

function openInfoModal(slug) {
  const g = GAMES_CATALOG.find((x) => x.slug === slug);
  if (!g) return;
  modalBody.innerHTML = `
    <span class="pill-badge">${g.genre} · ${g.badge}</span>
    <h2 style="font-family:'Chakra Petch',sans-serif;font-size:28px;margin-bottom:8px;">${g.title}</h2>
    <p style="color:#b8c0d9;font-size:14px;margin-bottom:14px;">${g.description}</p>
    <h4 style="font-family:'Chakra Petch',sans-serif;color:#f7c355;font-size:13px;letter-spacing:1.2px;">CONTROLS</h4>
    <table class="ctrl-table">
      ${g.controls.map(([k, v]) => `<tr><td>${k}</td><td>${v}</td></tr>`).join('')}
    </table>
    <div style="display:flex;gap:10px;">
      ${
        g.status === 'live'
          ? `<a href="${g.playUrl}" class="btn-play" style="flex:1;">▶ LAUNCH GAME</a>`
          : `<span class="btn-disabled">IN DEVELOPMENT — CHECK BACK SOON</span>`
      }
    </div>
  `;
  modal.classList.remove('hidden');
}

document.addEventListener('click', (e) => {
  const genreBtn = e.target.closest('[data-genre]');
  if (genreBtn) {
    activeGenre = genreBtn.dataset.genre;
    renderGenres();
    renderGrid();
    return;
  }
  const infoBtn = e.target.closest('[data-info]');
  if (infoBtn) {
    openInfoModal(infoBtn.dataset.info);
    return;
  }
  if (e.target.id === 'modal-close' || e.target === modal) {
    modal.classList.add('hidden');
  }
});

searchEl.addEventListener('input', () => {
  query = searchEl.value;
  renderGrid();
});

renderHero();
renderGenres();
renderGrid();
