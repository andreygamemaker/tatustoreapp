// TatuStore — Aplicação Principal (UI, Navegação, Publicação, Moderação, Admin e Sandbox)
const STORAGE_KEY = 'tatustore_state_v1';
const SESSION_KEY = 'tatustore_session_user_id';
const API_BASE = '/api';

let state = loadState();
let currentUser = resolveSessionUser();
let currentRoute = 'home';
let routeParam = null;
let adminActiveTab = 'overview';
let tempUploadedFile = null; // { fileType, fileName, fileSizeBytes, dataUrlOrText }

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const fresh = structuredClone(INITIAL_STATE);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
      return fresh;
    }
    return JSON.parse(raw);
  } catch (e) {
    return structuredClone(INITIAL_STATE);
  }
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    showToast('Aviso: limite de armazenamento local atingido. Reduza o tamanho dos arquivos de teste.', 'error');
  }
}

function resolveSessionUser() {
  const uid = localStorage.getItem(SESSION_KEY);
  if (!uid) return null;
  const found = state.users.find(u => u.id === uid && u.status !== 'banned');
  return found || null;
}

function setSessionUser(user) {
  currentUser = user;
  if (user) {
    localStorage.setItem(SESSION_KEY, user.id);
    if (!state.library[user.id]) {
      state.library[user.id] = { favorites: [], downloaded: [], following: [] };
      saveState();
    }
  } else {
    localStorage.removeItem(SESSION_KEY);
  }
  syncAuthGate();
  syncHeader();
  renderRoute(currentRoute, routeParam);
}

function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  const el = document.createElement('div');
  el.className = `toast ${type === 'error' ? 'error' : ''}`;
  el.textContent = message;
  container.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transition = 'opacity .25s';
    setTimeout(() => el.remove(), 260);
  }, 3400);
}

function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function formatBytes(bytes) {
  if (!bytes || bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function isShortenerUrl(urlStr) {
  if (!urlStr) return false;
  const shorteners = ['bit.ly', 'tinyurl.com', 'cutt.ly', 't.co', 'goo.gl', 'ow.ly', 'adf.ly', 'ouo.io', 'encurtador.com.br', 'shrtco.de'];
  try {
    const host = new URL(urlStr).hostname.toLowerCase();
    return shorteners.some(s => host === s || host.endsWith('.' + s));
  } catch {
    return true;
  }
}

function extractYoutubeId(urlStr) {
  if (!urlStr) return null;
  const match = urlStr.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([A-Za-z0-9_-]{11})/);
  return match ? match[1] : null;
}

// MASCOTE TATU EM SVG
function renderMascotSvgs() {
  const svg = `<svg width="28" height="28" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <path d="M8 22C8 14.268 13.373 9 20 9C25.5 9 29 12.6 29 17.5V25H11C9.3 25 8 23.7 8 22Z" fill="#a3e635"/>
    <path d="M12 12C15 10 21 10 25 13" stroke="#141022" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M11 16.5C15 14.5 22 14.5 27 17" stroke="#141022" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M10 21C15 19 23 19 28 21.5" stroke="#141022" stroke-width="2.2" stroke-linecap="round"/>
    <circle cx="24.5" cy="14" r="1.8" fill="#0b0912"/>
    <path d="M29 18L33 19.5L29 21.5" fill="#fb923c"/>
    <path d="M8 21L4 22L8 24" fill="#fb923c"/>
  </svg>`;
  ['auth-mascot', 'header-mascot', 'footer-mascot'].forEach(id => {
    const node = document.getElementById(id);
    if (node) node.innerHTML = svg;
  });
}

function syncAuthGate() {
  const gate = document.getElementById('auth-gate');
  const shell = document.getElementById('app-shell');
  if (!currentUser) {
    gate.classList.remove('hidden');
    shell.classList.add('hidden');
  } else {
    gate.classList.add('hidden');
    shell.classList.remove('hidden');
  }
}

function syncHeader() {
  if (!currentUser) return;
  document.getElementById('topbar-username').textContent = `@${currentUser.username}`;
  document.getElementById('topbar-avatar').textContent = currentUser.username[0].toUpperCase();

  const adminBtn = document.getElementById('btn-admin-nav');
  if (currentUser.role === 'admin') adminBtn.classList.remove('hidden');
  else adminBtn.classList.add('hidden');

  const unread = getUserNotifications().filter(n => !n.read).length;
  const badge = document.getElementById('notif-badge');
  badge.textContent = unread;
  badge.classList.toggle('hidden', unread === 0);

  const annBar = document.getElementById('global-announcement');
  if (state.announcement && !sessionStorage.getItem('tatustore_ann_closed')) {
    annBar.classList.remove('hidden');
    document.getElementById('announcement-text').textContent = state.announcement;
  } else {
    annBar.classList.add('hidden');
  }
}

function getUserNotifications() {
  if (!currentUser) return [];
  return state.notifications.filter(n => n.userId === 'ALL' || n.userId === currentUser.id);
}

function pushNotification({ userId = 'ALL', type = 'info', title, body, projectId = null }) {
  state.notifications.unshift({
    id: 'n-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
    userId,
    type,
    title,
    body,
    projectId,
    read: false,
    createdAt: new Date().toISOString().slice(0, 10)
  });
}

function popularityScore(p) {
  const projReviews = state.reviews.filter(r => r.projectId === p.id);
  const avg = projReviews.length ? projReviews.reduce((a, b) => a + b.rating, 0) / projReviews.length : 0;
  return (p.downloads || 0) * 3 + (p.views || 0) * 0.4 + avg * 20;
}

function isProjectPubliclyListed(p) {
  return p.visibility === 'Público' && ['Aprovado', 'Atualização em análise'].includes(p.moderationStatus);
}

// NAVEGAÇÃO
function navigate(route, param = null) {
  if (!currentUser && !['guidelines', 'terms', 'privacy'].includes(route)) {
    syncAuthGate();
    return;
  }
  currentRoute = route;
  routeParam = param;
  document.querySelectorAll('[data-nav]').forEach(el => {
    el.classList.toggle('active', el.dataset.nav === route);
  });
  renderRoute(route, param);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function renderRoute(route, param) {
  if (!currentUser) return;
  const main = document.getElementById('main-view');
  if (currentUser.status === 'suspended' && route !== 'support' && route !== 'guidelines') {
    main.innerHTML = `<div class="container section-block"><div class="panel-box">
      <span class="pill pill-danger">Conta Suspensa</span>
      <h2 class="mt-2">Sua conta está temporariamente suspensa</h2>
      <p class="muted-text">Durante uma suspensão, ações de publicação e interação ficam pausadas. Você pode consultar as Diretrizes ou falar com o Suporte.</p>
      <div class="hero-actions mt-3">
        <button class="btn btn-primary" data-nav="support">Abrir Suporte</button>
        <button class="btn btn-ghost" data-nav="guidelines">Ver Diretrizes</button>
      </div>
    </div></div>`;
    return;
  }

  switch (route) {
    case 'home': renderHome(main); break;
    case 'catalog': renderCatalog(main, param); break;
    case 'project': renderProjectDetail(main, param); break;
    case 'publish': renderPublish(main, param); break;
    case 'library': renderLibrary(main); break;
    case 'notifications': renderNotifications(main); break;
    case 'account': renderAccount(main); break;
    case 'admin': renderAdmin(main); break;
    case 'reports': renderReportsPortal(main); break;
    case 'support': renderSupport(main); break;
    case 'guidelines': renderLegalPage(main, 'Diretrizes e Regras da TatuStore', state.guidelinesText); break;
    case 'terms': renderLegalPage(main, 'Termos de Uso', `A TatuStore oferece distribuição gratuita de Jogos e Projetos independentes, sem cobranças, assinaturas ou anúncios. Ao utilizar a plataforma, você concorda em respeitar os direitos autorais, não enviar arquivos maliciosos ou encurtadores de link, e aceitar as decisões de moderação.`); break;
    case 'privacy': renderLegalPage(main, 'Política de Privacidade (LGPD)', `Em conformidade com a Lei Geral de Proteção de Dados (Lei nº 13.709/2018), coletamos apenas os dados estritamente necessários para autenticação, segurança, moderação e funcionamento da sua biblioteca. Não vendemos dados pessoais e não exibimos informações privadas de outros usuários.`); break;
    case 'about': renderAbout(main); break;
    default: render404(main);
  }
}

// 1. PÁGINA INICIAL
function renderHome(main) {
  const publicProjects = state.projects.filter(isProjectPubliclyListed);
  const featured = publicProjects.filter(p => p.featured);
  const popular = [...publicProjects].sort((a, b) => popularityScore(b) - popularityScore(a)).slice(0, 6);
  const recent = [...publicProjects].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6);
  const updated = [...publicProjects].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 6);
  const playableHtml = publicProjects.filter(p => p.fileType === 'HTML').slice(0, 4);

  main.innerHTML = `
    <section class="hero-section">
      <div class="container">
        <div class="hero-box">
          <div>
            <span class="pill pill-lime">100% Gratuito • Sem Anúncios • Curadoria Manual</span>
            <h1 class="hero-title">Onde <span class="accent-lime">Jogos</span> e <span style="color:var(--orange)">Projetos</span> independentes ganham espaço de verdade.</h1>
            <p class="hero-subtitle">Descubra criações da comunidade, jogue títulos HTML direto no navegador com isolamento seguro ou publique seu próprio trabalho sem complicação.</p>
            <div class="hero-actions">
              <button type="button" class="btn btn-lime" data-nav="catalog">Explorar Catálogo</button>
              <button type="button" class="btn btn-primary" data-nav="publish">Publicar Projeto</button>
            </div>
          </div>
          <div class="hero-stats">
            <div>
              <span class="hero-stat-num">${publicProjects.length}</span>
              <span class="hero-stat-label">Publicações Ativas</span>
            </div>
            <div>
              <span class="hero-stat-num">${publicProjects.filter(p => p.category === 'Jogos').length}</span>
              <span class="hero-stat-label">Jogos</span>
            </div>
            <div>
              <span class="hero-stat-num">${publicProjects.filter(p => p.category === 'Projetos').length}</span>
              <span class="hero-stat-label">Projetos</span>
            </div>
          </div>
        </div>
      </div>
    </section>

    ${renderSectionGrid('Destaques da Curadoria', featured.length ? featured : publicProjects.slice(0, 4), 'ver-destaques')}
    ${renderSectionGrid('Mais Populares', popular, 'ver-populares')}
    ${renderSectionGrid('Mais Recentes', recent, 'ver-recentes')}
    ${renderSectionGrid('Atualizados Recentemente', updated, 'ver-atualizados')}
    ${playableHtml.length ? renderSectionGrid('Jogue Agora no Navegador (HTML)', playableHtml, 'ver-html') : ''}
  `;
}

function renderSectionGrid(title, list, seeAllId) {
  return `
    <section class="section-block">
      <div class="container">
        <div class="section-head">
          <h2 class="section-title">${escapeHtml(title)}</h2>
          <button type="button" class="btn btn-ghost btn-xs" data-nav="catalog">Ver catálogo</button>
        </div>
        ${list.length ? `<div class="cards-grid">${list.map(renderProjectCard).join('')}</div>` : `<div class="empty-state">Nenhum projeto disponível nesta seção no momento.</div>`}
      </div>
    </section>
  `;
}

function renderProjectCard(p) {
  const reviews = state.reviews.filter(r => r.projectId === p.id);
  const avg = reviews.length ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1) : 'Novo';
  return `
    <article class="project-card" data-open-project="${escapeHtml(p.id)}">
      <div class="card-cover-wrap">
        <img src="${escapeHtml(p.coverUrl)}" alt="Capa de ${escapeHtml(p.title)}" loading="lazy" />
        <div class="card-badges-top">
          <span class="pill ${p.category === 'Jogos' ? 'pill-lime' : 'pill-purple'}">${escapeHtml(p.category)}</span>
          <span class="pill pill-orange">${escapeHtml(p.compatibility)}</span>
        </div>
      </div>
      <div class="card-body">
        <span class="card-author">@${escapeHtml(p.authorName)} • ${escapeHtml(p.genre)}</span>
        <h3 class="card-title">${escapeHtml(p.title)}</h3>
        <p class="card-summary">${escapeHtml(p.summary)}</p>
        <div class="card-meta-row">
          <span>★ ${avg}</span>
          <span>⬇ ${p.downloads || 0}</span>
          <span>${escapeHtml(p.engine)}</span>
        </div>
      </div>
    </article>
  `;
}

// 2. CATÁLOGO E PESQUISA
function renderCatalog(main, presetCategory = null) {
  const initialCat = presetCategory && TATUSTORE_CONFIG.categories.includes(presetCategory) ? presetCategory : '';
  main.innerHTML = `
    <section class="section-block">
      <div class="container">
        <div class="section-head">
          <h1 class="section-title">Catálogo TatuStore</h1>
        </div>
        <div class="panel-box mb-2">
          <div class="form-grid-2">
            <label class="field">
              <span>Pesquisar pelo nome ou palavra-chave</span>
              <input type="search" id="cat-search" placeholder="Digite o nome do jogo ou projeto..." />
            </label>
            <label class="field">
              <span>Ordenar por</span>
              <select id="cat-sort">
                <option value="popular">Mais populares</option>
                <option value="recent">Mais recentes</option>
                <option value="updated">Atualizados recentemente</option>
                <option value="rating">Melhor avaliados</option>
                <option value="name">Ordem alfabética (A-Z)</option>
              </select>
            </label>
          </div>
          <div class="form-grid-2 mt-2">
            <label class="field">
              <span>Categoria principal</span>
              <select id="cat-category">
                <option value="">Todas (Jogos e Projetos)</option>
                <option value="Jogos" ${initialCat === 'Jogos' ? 'selected' : ''}>Jogos</option>
                <option value="Projetos" ${initialCat === 'Projetos' ? 'selected' : ''}>Projetos</option>
              </select>
            </label>
            <label class="field">
              <span>Gênero</span>
              <select id="cat-genre">
                <option value="">Todos os gêneros</option>
                ${state.genres.map(g => `<option value="${escapeHtml(g.name)}">${escapeHtml(g.name)} (${escapeHtml(g.category)})</option>`).join('')}
              </select>
            </label>
          </div>
          <div class="mt-2">
            <span class="field-hint" style="display:block;margin-bottom:6px;">Tags oficiais (administradas pela TatuStore):</span>
            <div class="chips-wrap" id="cat-tags">
              ${state.tags.map(t => `<button type="button" class="chip-btn" data-filter-tag="${escapeHtml(t.slug)}">#${escapeHtml(t.name)}</button>`).join('')}
            </div>
          </div>
        </div>
        <div id="cat-results" class="cards-grid"></div>
      </div>
    </section>
  `;

  let selectedTag = null;
  const applyFilters = () => {
    const q = (document.getElementById('cat-search').value || '').trim().toLowerCase();
    const cat = document.getElementById('cat-category').value;
    const genre = document.getElementById('cat-genre').value;
    const sort = document.getElementById('cat-sort').value;

    let list = state.projects.filter(p => {
      if (!isProjectPubliclyListed(p)) return false;
      if (cat && p.category !== cat) return false;
      if (genre && p.genre !== genre) return false;
      if (selectedTag && !(p.tags || []).includes(selectedTag)) return false;
      if (q && !p.title.toLowerCase().includes(q) && !p.summary.toLowerCase().includes(q) && !p.authorName.toLowerCase().includes(q)) return false;
      return true;
    });

    if (sort === 'popular') list.sort((a, b) => popularityScore(b) - popularityScore(a));
    else if (sort === 'recent') list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    else if (sort === 'updated') list.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    else if (sort === 'name') list.sort((a, b) => a.title.localeCompare(b.title));
    else if (sort === 'rating') {
      const avgOf = id => {
        const rs = state.reviews.filter(r => r.projectId === id);
        return rs.length ? rs.reduce((s, r) => s + r.rating, 0) / rs.length : 0;
      };
      list.sort((a, b) => avgOf(b.id) - avgOf(a.id));
    }

    const resBox = document.getElementById('cat-results');
    if (!list.length) {
      resBox.innerHTML = `<div class="empty-state" style="grid-column:1/-1">Nenhum resultado encontrado com esses filtros.</div>`;
    } else {
      resBox.innerHTML = list.map(renderProjectCard).join('');
    }
  };

  ['cat-search', 'cat-category', 'cat-genre', 'cat-sort'].forEach(id => {
    document.getElementById(id).addEventListener('input', applyFilters);
    document.getElementById(id).addEventListener('change', applyFilters);
  });
  document.querySelectorAll('[data-filter-tag]').forEach(btn => {
    btn.addEventListener('click', () => {
      const slug = btn.dataset.filterTag;
      selectedTag = selectedTag === slug ? null : slug;
      document.querySelectorAll('[data-filter-tag]').forEach(b => b.classList.toggle('selected', b.dataset.filterTag === selectedTag));
      applyFilters();
    });
  });
  applyFilters();
}

// 3. PÁGINA DO PROJETO + AVALIAÇÕES + COMENTÁRIOS
function renderProjectDetail(main, projectId) {
  const p = state.projects.find(item => item.id === projectId);
  if (!p) return render404(main);

  const isOwner = p.authorId === currentUser.id || currentUser.role === 'admin';
  if (!isProjectPubliclyListed(p) && !isOwner) {
    return render404(main);
  }

  p.views = (p.views || 0) + 1;
  saveState();

  const lib = state.library[currentUser.id] || { favorites: [], downloaded: [], following: [] };
  const isFav = lib.favorites.includes(p.id);
  const isFollowing = lib.following.includes(p.authorId);
  const ytId = extractYoutubeId(p.youtubeUrl);
  const licenseObj = TATUSTORE_CONFIG.licenses.find(l => l.code === p.licenseCode) || TATUSTORE_CONFIG.licenses[0];
  const reviews = state.reviews.filter(r => r.projectId === p.id);
  const avg = reviews.length ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1) : 'Sem notas';
  const userAlreadyReviewed = reviews.some(r => r.userId === currentUser.id);
  const related = state.projects.filter(x => x.id !== p.id && isProjectPubliclyListed(x) && (x.category === p.category || x.genre === p.genre)).slice(0, 3);

  const gallery = [p.coverUrl, ...(p.screenshots || [])];

  main.innerHTML = `
    <section class="section-block">
      <div class="container">
        <button type="button" class="btn btn-ghost btn-xs mb-2" data-nav="catalog">&larr; Voltar ao Catálogo</button>

        <div class="detail-hero">
          <div class="media-stage">
            <div id="stage-viewport">
              <img id="stage-main-img" src="${escapeHtml(gallery[0])}" alt="Mídia de ${escapeHtml(p.title)}" />
            </div>
            <div class="thumbs-strip">
              ${gallery.map((src, idx) => `
                <button type="button" class="thumb-item ${idx === 0 ? 'active' : ''}" data-thumb-img="${escapeHtml(src)}">
                  <img src="${escapeHtml(src)}" alt="Miniatura ${idx + 1}" />
                </button>
              `).join('')}
              ${ytId ? `<button type="button" class="thumb-item" id="btn-show-yt" style="display:grid;place-items:center;background:#1d1731;font-size:.72rem;font-weight:700;">▶ Vídeo</button>` : ''}
            </div>
          </div>

          <div class="panel-box">
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <span class="pill ${p.category === 'Jogos' ? 'pill-lime' : 'pill-purple'}">${escapeHtml(p.category)}</span>
              <span class="pill pill-orange">${escapeHtml(p.projectState)}</span>
              <span class="pill pill-muted">Status: ${escapeHtml(p.moderationStatus)}</span>
            </div>
            <h1 class="hero-title" style="font-size:1.75rem;margin-top:10px;">${escapeHtml(p.title)}</h1>
            <p class="card-author">Criado por @${escapeHtml(p.authorName)}</p>
            <p class="mt-2">${escapeHtml(p.summary)}</p>

            <div class="hero-actions mt-3">
              ${p.fileType === 'HTML' && p.htmlPayload ? `<button type="button" class="btn btn-lime" id="btn-play-html">▶ Jogar Agora (Sandbox)</button>` : ''}
              ${p.fileType === 'APK' ? `<button type="button" class="btn btn-primary" id="btn-download-apk">⬇ Baixar APK</button>` : ''}
              ${p.fileType === 'HTML' ? `<button type="button" class="btn btn-ghost" id="btn-download-html">⬇ Baixar HTML</button>` : ''}
              <button type="button" class="btn btn-ghost" id="btn-fav-proj">${isFav ? '★ Favoritado' : '☆ Favoritar'}</button>
              ${p.authorId !== currentUser.id ? `<button type="button" class="btn btn-ghost" id="btn-follow-dev">${isFollowing ? 'Acompanhando' : '+ Acompanhar'}</button>` : ''}
              ${p.authorId === currentUser.id ? `<button type="button" class="btn btn-orange" data-edit-project="${escapeHtml(p.id)}">Editar / Nova Versão</button>` : ''}
            </div>

            <div class="specs-list">
              <div class="spec-item"><span class="spec-label">Gênero</span><span class="spec-val">${escapeHtml(p.genre)}</span></div>
              <div class="spec-item"><span class="spec-label">Engine</span><span class="spec-val">${escapeHtml(p.engine)}</span></div>
              <div class="spec-item"><span class="spec-label">Compatibilidade</span><span class="spec-val">${escapeHtml(p.compatibility)}</span></div>
              <div class="spec-item"><span class="spec-label">Avaliação Média</span><span class="spec-val">★ ${avg} (${reviews.length})</span></div>
            </div>

            <div class="spec-item">
              <span class="spec-label">Licença — ${escapeHtml(licenseObj.name)}</span>
              <small class="field-hint">${escapeHtml(licenseObj.summary)}</small>
            </div>

            <div class="spec-item mt-2">
              <span class="spec-label">Uso de Inteligência Artificial</span>
              ${p.aiUsed
                ? `<small class="field-hint"><b>Sim</b> — Ferramenta: ${escapeHtml(p.aiTool || 'Não informada')} | Áreas: ${escapeHtml((p.aiAreas || []).join(', ') || 'Não especificadas')}${p.aiNotes ? ` | Obs: ${escapeHtml(p.aiNotes)}` : ''}</small>`
                : `<small class="field-hint">Não utilizou inteligência artificial.</small>`}
            </div>

            <div class="mt-2">
              <span class="spec-label mb-2">Tags</span>
              <div class="chips-wrap">
                ${(p.tags || []).map(slug => {
                  const tObj = state.tags.find(t => t.slug === slug);
                  return `<span class="pill pill-purple">#${escapeHtml(tObj ? tObj.name : slug)}</span>`;
                }).join('')}
              </div>
            </div>

            <div class="mt-3" style="display:flex;justify-content:flex-end;">
              <button type="button" class="btn btn-danger btn-xs" data-open-report="project" data-report-id="${escapeHtml(p.id)}">Denunciar Projeto</button>
            </div>
          </div>
        </div>

        <div class="panel-box mt-3">
          <h3>Descrição Completa</h3>
          <p class="muted-text" style="white-space:pre-line;">${escapeHtml(p.description)}</p>
        </div>

        <!-- AVALIAÇÕES E COMENTÁRIOS -->
        <div class="panel-box mt-3">
          <h3>Avaliações e Comentários (${reviews.length})</h3>
          ${!userAlreadyReviewed ? `
            <form id="form-review" class="stack-form mt-2 mb-2" style="border-bottom:1px solid var(--border-subtle);padding-bottom:16px;">
              <span class="field-hint">Limite de 1 avaliação por conta neste projeto.</span>
              <div class="stars-input" id="stars-selector">
                ${[1,2,3,4,5].map(n => `<button type="button" class="star-btn ${n === 5 ? 'active' : ''}" data-star="${n}">${n} ★</button>`).join('')}
              </div>
              <label class="field">
                <span>Seu comentário</span>
                <textarea id="review-comment" rows="3" required minlength="4" placeholder="Compartilhe sua experiência com este projeto..."></textarea>
              </label>
              <button type="submit" class="btn btn-primary" style="width:max-content;">Publicar Avaliação</button>
            </form>
          ` : `<p class="field-hint mb-2">Você já enviou sua avaliação para este projeto.</p>`}

          <div class="stack-form">
            ${reviews.length ? reviews.map(r => `
              <div class="review-item">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                  <strong>@${escapeHtml(r.username)} • ${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}</strong>
                  <span class="field-hint">${escapeHtml(r.createdAt)}</span>
                </div>
                <p style="margin:0;">${escapeHtml(r.comment)}</p>
                <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
                  <button type="button" class="btn btn-ghost btn-xs" data-like-review="${escapeHtml(r.id)}">👍 Útil (${r.likes || 0})</button>
                  <button type="button" class="btn btn-ghost btn-xs" data-open-report="review" data-report-id="${escapeHtml(r.id)}">Denunciar</button>
                </div>
                ${r.authorReply ? `
                  <div class="author-reply-box">
                    <span class="pill pill-lime">Autor</span>
                    <p style="margin:6px 0 0;font-size:.88rem;">${escapeHtml(r.authorReply)}</p>
                  </div>
                ` : (p.authorId === currentUser.id ? `
                  <form class="author-reply-form mt-1" data-reply-review="${escapeHtml(r.id)}" style="display:flex;gap:8px;">
                    <input type="text" placeholder="Responder como Autor..." required style="flex:1;background:var(--bg-surface);border:1px solid var(--border-subtle);border-radius:8px;padding:6px 10px;" />
                    <button type="submit" class="btn btn-lime btn-xs">Responder</button>
                  </form>
                ` : '')}
              </div>
            `).join('') : `<p class="muted-text">Ainda não há avaliações. Seja o primeiro a comentar!</p>`}
          </div>
        </div>

        ${related.length ? `
          <div class="section-block" style="padding-bottom:0;">
            <h3 class="section-title mb-2">Projetos Relacionados</h3>
            <div class="cards-grid">${related.map(renderProjectCard).join('')}</div>
          </div>
        ` : ''}
      </div>
    </section>
  `;

  // Troca de miniaturas e vídeo YouTube
  document.querySelectorAll('[data-thumb-img]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.thumb-item').forEach(t => t.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById('stage-viewport').innerHTML = `<img id="stage-main-img" src="${escapeHtml(btn.dataset.thumbImg)}" alt="Imagem do projeto" />`;
    });
  });
  const ytBtn = document.getElementById('btn-show-yt');
  if (ytBtn && ytId) {
    ytBtn.addEventListener('click', () => {
      document.querySelectorAll('.thumb-item').forEach(t => t.classList.remove('active'));
      ytBtn.classList.add('active');
      document.getElementById('stage-viewport').innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${escapeHtml(ytId)}" allowfullscreen loading="lazy" style="width:100%;aspect-ratio:16/9;border:0;"></iframe>`;
    });
  }

  // Jogar HTML no Sandbox
  const playBtn = document.getElementById('btn-play-html');
  if (playBtn) {
    playBtn.addEventListener('click', () => openHtmlSandbox(p.title, p.htmlPayload));
  }

  // Download APK / HTML
  const dlHandler = (kind) => {
    p.downloads = (p.downloads || 0) + 1;
    const uLib = state.library[currentUser.id];
    if (!uLib.downloaded.includes(p.id)) uLib.downloaded.push(p.id);
    saveState();
    if (kind === 'HTML' && p.htmlPayload) {
      const blob = new Blob([p.htmlPayload], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = p.fileName || `${p.id}.html`;
      a.click();
      URL.revokeObjectURL(url);
    }
    showToast(`Download iniciado (${kind}) e registrado na sua Biblioteca!`);
    renderProjectDetail(main, p.id);
  };
  document.getElementById('btn-download-apk')?.addEventListener('click', () => dlHandler('APK'));
  document.getElementById('btn-download-html')?.addEventListener('click', () => dlHandler('HTML'));

  // Favoritar e Seguir
  document.getElementById('btn-fav-proj')?.addEventListener('click', () => {
    const uLib = state.library[currentUser.id];
    const idx = uLib.favorites.indexOf(p.id);
    if (idx >= 0) uLib.favorites.splice(idx, 1);
    else uLib.favorites.push(p.id);
    saveState();
    renderProjectDetail(main, p.id);
  });

  document.getElementById('btn-follow-dev')?.addEventListener('click', () => {
    const uLib = state.library[currentUser.id];
    const idx = uLib.following.indexOf(p.authorId);
    if (idx >= 0) uLib.following.splice(idx, 1);
    else uLib.following.push(p.authorId);
    saveState();
    renderProjectDetail(main, p.id);
  });

  // Avaliação 1 a 5 estrelas
  let chosenStar = 5;
  document.querySelectorAll('[data-star]').forEach(b => {
    b.addEventListener('click', () => {
      chosenStar = Number(b.dataset.star);
      document.querySelectorAll('[data-star]').forEach(x => x.classList.toggle('active', Number(x.dataset.star) === chosenStar));
    });
  });
  document.getElementById('form-review')?.addEventListener('submit', e => {
    e.preventDefault();
    const comment = document.getElementById('review-comment').value.trim();
    if (!comment) return;
    state.reviews.unshift({
      id: 'rev-' + Date.now(),
      projectId: p.id,
      userId: currentUser.id,
      username: currentUser.username,
      rating: chosenStar,
      comment,
      likes: 0,
      likedBy: [],
      authorReply: null,
      authorRepliedAt: null,
      createdAt: new Date().toISOString().slice(0, 10)
    });
    if (p.authorId !== currentUser.id) {
      pushNotification({
        userId: p.authorId,
        type: 'review',
        title: `Nova avaliação em ${p.title}`,
        body: `@${currentUser.username} avaliou com ${chosenStar} estrela(s).`,
        projectId: p.id
      });
    }
    saveState();
    showToast('Avaliação publicada!');
    renderProjectDetail(main, p.id);
  });

  // Curtir avaliação
  document.querySelectorAll('[data-like-review]').forEach(btn => {
    btn.addEventListener('click', () => {
      const rev = state.reviews.find(r => r.id === btn.dataset.likeReview);
      if (!rev) return;
      rev.likedBy = rev.likedBy || [];
      if (rev.likedBy.includes(currentUser.id)) {
        rev.likedBy = rev.likedBy.filter(id => id !== currentUser.id);
      } else {
        rev.likedBy.push(currentUser.id);
      }
      rev.likes = rev.likedBy.length;
      saveState();
      renderProjectDetail(main, p.id);
    });
  });

  // Resposta do Autor
  document.querySelectorAll('.author-reply-form').forEach(form => {
    form.addEventListener('submit', e => {
      e.preventDefault();
      const rev = state.reviews.find(r => r.id === form.dataset.replyReview);
      const val = form.querySelector('input').value.trim();
      if (!rev || !val) return;
      rev.authorReply = val;
      rev.authorRepliedAt = new Date().toISOString().slice(0, 10);
      saveState();
      showToast('Resposta adicionada com selo de Autor!');
      renderProjectDetail(main, p.id);
    });
  });
}

function openHtmlSandbox(title, htmlContent) {
  const modal = document.getElementById('sandbox-modal');
  const iframe = document.getElementById('sandbox-iframe');
  document.getElementById('sandbox-title').textContent = title;
  // srcdoc cria origem opaca isolada quando sandbox não contém allow-same-origin
  iframe.srcdoc = htmlContent;
  modal.classList.remove('hidden');
}

// 4. PUBLICAÇÃO E ATUALIZAÇÃO DE JOGOS / PROJETOS
function renderPublish(main, editProjectId = null) {
  const existing = editProjectId ? state.projects.find(p => p.id === editProjectId && p.authorId === currentUser.id) : null;
  tempUploadedFile = null;

  main.innerHTML = `
    <section class="section-block">
      <div class="container">
        <div class="panel-box">
          <span class="pill pill-lime">${existing ? `Editando / Nova Versão (v${existing.internalVersion + 1})` : 'Nova Publicação'}</span>
          <h1 class="hero-title" style="font-size:1.65rem;margin-top:8px;">${existing ? `Atualizar ${escapeHtml(existing.title)}` : 'Publicar Jogo ou Projeto na TatuStore'}</h1>

          <form id="form-publish" class="stack-form mt-2">
            <div class="form-grid-2">
              <label class="field">
                <span>Nome do projeto *</span>
                <input type="text" id="pub-title" required maxlength="80" value="${escapeHtml(existing?.title || '')}" placeholder="Ex: Aventura na Floresta" />
              </label>
              <label class="field">
                <span>Categoria principal *</span>
                <select id="pub-category" required>
                  <option value="Jogos" ${existing?.category === 'Jogos' ? 'selected' : ''}>Jogos</option>
                  <option value="Projetos" ${existing?.category === 'Projetos' ? 'selected' : ''}>Projetos</option>
                </select>
              </label>
            </div>

            <div class="form-grid-2">
              <label class="field">
                <span>Gênero *</span>
                <select id="pub-genre" required></select>
              </label>
              <label class="field">
                <span>Visibilidade *</span>
                <select id="pub-visibility">
                  <option value="Público" ${existing?.visibility === 'Público' ? 'selected' : ''}>Público</option>
                  <option value="Privado" ${existing?.visibility === 'Privado' ? 'selected' : ''}>Privado</option>
                </select>
              </label>
            </div>

            <div class="field">
              <span>Tags oficiais (administradas pela TatuStore)</span>
              <div class="chips-wrap" id="pub-tags-wrap">
                ${state.tags.map(t => {
                  const sel = (existing?.tags || []).includes(t.slug);
                  return `<button type="button" class="chip-btn ${sel ? 'selected' : ''}" data-pub-tag="${escapeHtml(t.slug)}">#${escapeHtml(t.name)}</button>`;
                }).join('')}
              </div>
            </div>

            <label class="field">
              <span>Resumo (máximo de 300 caracteres) *</span>
              <textarea id="pub-summary" rows="2" maxlength="300" required placeholder="Resumo curto e direto do que é o seu projeto...">${escapeHtml(existing?.summary || '')}</textarea>
              <small id="pub-summary-count" class="field-hint">0 / 300 caracteres</small>
            </label>

            <label class="field">
              <span>Descrição completa *</span>
              <textarea id="pub-description" rows="5" required placeholder="Detalhes, mecânicas, controles ou como utilizar o projeto...">${escapeHtml(existing?.description || '')}</textarea>
            </label>

            <div class="form-grid-2">
              <label class="field">
                <span>Imagem de capa (arquivo de imagem ou URL) *</span>
                <input type="file" id="pub-cover-file" accept="image/*" />
                <input type="text" id="pub-cover-url" value="${escapeHtml(existing?.coverUrl || '')}" placeholder="Ou cole uma URL de imagem (opcional se enviar arquivo)" />
              </label>
              <label class="field">
                <span>Capturas de tela adicionais (no mínimo 1 na publicação final)</span>
                <input type="file" id="pub-shots-files" accept="image/*" multiple />
                <small class="field-hint">${existing?.screenshots?.length ? `${existing.screenshots.length} captura(s) já anexada(s).` : 'Selecione pelo menos 1 imagem de tela.'}</small>
              </label>
            </div>

            <div class="form-grid-2">
              <label class="field">
                <span>Link opcional do YouTube</span>
                <input type="url" id="pub-youtube" value="${escapeHtml(existing?.youtubeUrl || '')}" placeholder="https://www.youtube.com/watch?v=..." />
              </label>
              <label class="field">
                <span>Compatibilidade *</span>
                <select id="pub-compat">
                  <option value="PC" ${existing?.compatibility === 'PC' ? 'selected' : ''}>PC</option>
                  <option value="Mobile" ${existing?.compatibility === 'Mobile' ? 'selected' : ''}>Mobile</option>
                  <option value="Ambos" ${existing?.compatibility === 'Ambos' ? 'selected' : ''}>Ambos</option>
                </select>
              </label>
            </div>

            <div class="form-grid-2">
              <label class="field">
                <span>Engine utilizada *</span>
                <select id="pub-engine">
                  ${TATUSTORE_CONFIG.engines.map(eng => `<option value="${escapeHtml(eng)}" ${existing?.engine === eng ? 'selected' : ''}>${escapeHtml(eng)}</option>`).join('')}
                </select>
              </label>
              <label class="field" id="pub-custom-engine-wrap" style="display:none;">
                <span>Qual engine você utilizou? *</span>
                <input type="text" id="pub-custom-engine" placeholder="Nome da engine" />
              </label>
            </div>

            <div class="form-grid-2">
              <label class="field">
                <span>Estado atual do projeto *</span>
                <select id="pub-state">
                  ${TATUSTORE_CONFIG.projectStates.map(st => `<option value="${escapeHtml(st)}" ${existing?.projectState === st ? 'selected' : ''}>${escapeHtml(st)}</option>`).join('')}
                </select>
              </label>
              <label class="field">
                <span>Licença *</span>
                <select id="pub-license">
                  ${TATUSTORE_CONFIG.licenses.map(l => `<option value="${escapeHtml(l.code)}" ${existing?.licenseCode === l.code ? 'selected' : ''}>${escapeHtml(l.name)}</option>`).join('')}
                </select>
              </label>
            </div>
            <div class="spec-item"><small id="license-desc" class="field-hint"></small></div>

            <!-- USO DE IA -->
            <div class="panel-box" style="background:var(--bg-deep);">
              <label class="field">
                <span>Utilizou inteligência artificial? *</span>
                <select id="pub-ai-used">
                  <option value="no" ${!existing?.aiUsed ? 'selected' : ''}>Não</option>
                  <option value="yes" ${existing?.aiUsed ? 'selected' : ''}>Sim</option>
                </select>
              </label>
              <div id="pub-ai-details" class="stack-form mt-2 ${existing?.aiUsed ? '' : 'hidden'}">
                <label class="field">
                  <span>Qual inteligência artificial utilizou?</span>
                  <select id="pub-ai-tool">
                    ${TATUSTORE_CONFIG.aiTools.map(t => `<option value="${escapeHtml(t)}" ${existing?.aiTool === t ? 'selected' : ''}>${escapeHtml(t)}</option>`).join('')}
                  </select>
                </label>
                <div class="field">
                  <span>Onde / como foi utilizada?</span>
                  <div class="chips-wrap">
                    ${TATUSTORE_CONFIG.aiAreas.map(area => {
                      const active = (existing?.aiAreas || []).includes(area);
                      return `<button type="button" class="chip-btn ${active ? 'selected' : ''}" data-ai-area="${escapeHtml(area)}">${escapeHtml(area)}</button>`;
                    }).join('')}
                  </div>
                </div>
                <label class="field">
                  <span>Explicações adicionais (opcional)</span>
                  <textarea id="pub-ai-notes" rows="2" placeholder="Ex: usei apenas para revisão de código ou geração de sprites de fundo...">${escapeHtml(existing?.aiNotes || '')}</textarea>
                </label>
              </div>
            </div>

            <!-- ARQUIVO HTML OU APK (ATÉ 500MB) -->
            <div class="panel-box" style="background:var(--bg-deep);">
              <div class="form-grid-2">
                <label class="field">
                  <span>Tipo de arquivo do projeto (HTML ou APK)</span>
                  <select id="pub-file-type">
                    <option value="HTML" ${existing?.fileType === 'HTML' ? 'selected' : ''}>HTML (Jogo/Projeto Web)</option>
                    <option value="APK" ${existing?.fileType === 'APK' ? 'selected' : ''}>APK (Pacote Android)</option>
                  </select>
                </label>
                <label class="field">
                  <span>Upload do arquivo (até 500 MB)</span>
                  <input type="file" id="pub-project-file" accept=".html,.htm,.apk" />
                  <small id="pub-file-status" class="field-hint">
                    ${existing?.fileName ? `Arquivo atual validado: ${escapeHtml(existing.fileName)} (${formatBytes(existing.fileSizeBytes)})` : 'Obrigatório ao enviar para análise; opcional em Rascunho.'}
                  </small>
                </label>
              </div>
              ${existing?.fileName ? `
                <div class="mt-2">
                  <button type="button" class="btn btn-danger btn-xs" id="btn-remove-project-file">Excluir arquivo atual (requer confirmação)</button>
                </div>
              ` : ''}
            </div>

            <!-- PERGUNTA OBRIGATÓRIA ANTES DE SUBMETER -->
            <div class="panel-box" style="border-color:var(--lime);">
              <label class="field">
                <span>Você acredita que seu projeto está de acordo com as Diretrizes e Regras da TatuStore? *</span>
                <select id="pub-guidelines-answer">
                  <option value="">Selecione...</option>
                  <option value="sim">Sim, está de acordo com as diretrizes</option>
                  <option value="nao">Não tenho certeza / Ainda não revisado</option>
                </select>
              </label>
              <small class="field-hint">Consulte as <a href="#diretrizes" data-nav="guidelines" class="inline-link">Diretrizes e Regras da TatuStore</a> antes de enviar.</small>
            </div>

            <div class="hero-actions">
              <button type="button" class="btn btn-ghost" id="btn-save-draft">Salvar como Rascunho</button>
              <button type="submit" class="btn btn-lime">${existing ? 'Enviar Atualização para Análise' : 'Enviar Projeto para Aprovação'}</button>
            </div>
          </form>
        </div>
      </div>
    </section>
  `;

  // Popular gêneros conforme categoria
  const catEl = document.getElementById('pub-category');
  const genreEl = document.getElementById('pub-genre');
  const syncGenres = () => {
    const list = TATUSTORE_CONFIG.genresByCategory[catEl.value] || [];
    genreEl.innerHTML = list.map(g => `<option value="${escapeHtml(g)}" ${existing?.genre === g ? 'selected' : ''}>${escapeHtml(g)}</option>`).join('');
  };
  catEl.addEventListener('change', syncGenres);
  syncGenres();

  // Contador resumo
  const sumEl = document.getElementById('pub-summary');
  const sumCnt = document.getElementById('pub-summary-count');
  const updateSumCnt = () => { sumCnt.textContent = `${sumEl.value.length} / 300 caracteres`; };
  sumEl.addEventListener('input', updateSumCnt);
  updateSumCnt();

  // Engine personalizada
  const engEl = document.getElementById('pub-engine');
  const customEngWrap = document.getElementById('pub-custom-engine-wrap');
  const syncEng = () => { customEngWrap.style.display = engEl.value === 'Outra' ? 'grid' : 'none'; };
  engEl.addEventListener('change', syncEng);
  syncEng();

  // Descrição licença
  const licEl = document.getElementById('pub-license');
  const licDesc = document.getElementById('license-desc');
  const syncLic = () => {
    const found = TATUSTORE_CONFIG.licenses.find(x => x.code === licEl.value);
    licDesc.textContent = found ? found.summary : '';
  };
  licEl.addEventListener('change', syncLic);
  syncLic();

  // Tags & IA toggle
  const selectedTags = new Set(existing?.tags || []);
  document.querySelectorAll('[data-pub-tag]').forEach(btn => {
    btn.addEventListener('click', () => {
      const slug = btn.dataset.pubTag;
      if (selectedTags.has(slug)) selectedTags.delete(slug);
      else selectedTags.add(slug);
      btn.classList.toggle('selected', selectedTags.has(slug));
    });
  });

  const aiUsedEl = document.getElementById('pub-ai-used');
  aiUsedEl.addEventListener('change', () => {
    document.getElementById('pub-ai-details').classList.toggle('hidden', aiUsedEl.value !== 'yes');
  });
  const selectedAiAreas = new Set(existing?.aiAreas || []);
  document.querySelectorAll('[data-ai-area]').forEach(btn => {
    btn.addEventListener('click', () => {
      const area = btn.dataset.aiArea;
      if (selectedAiAreas.has(area)) selectedAiAreas.delete(area);
      else selectedAiAreas.add(area);
      btn.classList.toggle('selected', selectedAiAreas.has(area));
    });
  });

  // Upload de arquivo HTML ou APK com validação de 500MB e extensão
  const fileInput = document.getElementById('pub-project-file');
  fileInput.addEventListener('change', () => {
    const f = fileInput.files?.[0];
    if (!f) return;
    const maxBytes = TATUSTORE_CONFIG.maxUploadMB * 1024 * 1024;
    if (f.size > maxBytes) {
      showToast(`Arquivo excede o limite de ${TATUSTORE_CONFIG.maxUploadMB} MB.`, 'error');
      fileInput.value = '';
      return;
    }
    const chosenType = document.getElementById('pub-file-type').value;
    const lower = f.name.toLowerCase();
    if (chosenType === 'APK' && !lower.endsWith('.apk')) {
      showToast('Selecione um arquivo .apk válido.', 'error');
      fileInput.value = '';
      return;
    }
    if (chosenType === 'HTML' && !lower.endsWith('.html') && !lower.endsWith('.htm')) {
      showToast('Selecione um arquivo .html válido.', 'error');
      fileInput.value = '';
      return;
    }

    if (chosenType === 'HTML') {
      const reader = new FileReader();
      reader.onload = () => {
        tempUploadedFile = { fileType: 'HTML', fileName: f.name, fileSizeBytes: f.size, htmlPayload: String(reader.result || '') };
        document.getElementById('pub-file-status').textContent = `Pronto: ${f.name} (${formatBytes(f.size)})`;
        showToast('Arquivo HTML validado e pronto!');
      };
      reader.readAsText(f);
    } else {
      tempUploadedFile = { fileType: 'APK', fileName: f.name, fileSizeBytes: f.size, htmlPayload: null };
      document.getElementById('pub-file-status').textContent = `Pronto: ${f.name} (${formatBytes(f.size)})`;
      showToast('Arquivo APK validado e pronto!');
    }
  });

  // Excluir arquivo mediante confirmação (sem apagar versão ativa antes de validar nova)
  let fileRemovedExplicitly = false;
  document.getElementById('btn-remove-project-file')?.addEventListener('click', () => {
    if (!confirm('Tem certeza que deseja remover o arquivo atual deste projeto?')) return;
    fileRemovedExplicitly = true;
    tempUploadedFile = null;
    document.getElementById('pub-file-status').textContent = 'Arquivo marcado para remoção ao salvar.';
    showToast('Arquivo marcado para exclusão.');
  });

  const readImageFile = (file) => new Promise(resolve => {
    if (!file) return resolve(null);
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.readAsDataURL(file);
  });

  const persistProject = async (asDraft) => {
    const title = document.getElementById('pub-title').value.trim();
    const category = document.getElementById('pub-category').value;
    const genre = document.getElementById('pub-genre').value;
    const visibility = document.getElementById('pub-visibility').value;
    const summary = document.getElementById('pub-summary').value.trim();
    const description = document.getElementById('pub-description').value.trim();
    const youtubeUrl = document.getElementById('pub-youtube').value.trim();
    const compatibility = document.getElementById('pub-compat').value;
    const engine = engEl.value === 'Outra' ? (document.getElementById('pub-custom-engine').value.trim() || 'Outra') : engEl.value;
    const projectState = document.getElementById('pub-state').value;
    const licenseCode = document.getElementById('pub-license').value;
    const aiUsed = aiUsedEl.value === 'yes';
    const aiTool = aiUsed ? document.getElementById('pub-ai-tool').value : '';
    const aiAreas = aiUsed ? Array.from(selectedAiAreas) : [];
    const aiNotes = aiUsed ? document.getElementById('pub-ai-notes').value.trim() : '';

    if (!title || !summary || !description) {
      showToast('Preencha nome, resumo e descrição completa.', 'error');
      return;
    }
    if (summary.length > 300) {
      showToast('O resumo deve ter no máximo 300 caracteres.', 'error');
      return;
    }
    if (youtubeUrl && isShortenerUrl(youtubeUrl)) {
      showToast('Encurtadores de link não são permitidos na TatuStore.', 'error');
      return;
    }

    const coverFile = document.getElementById('pub-cover-file').files?.[0];
    const coverUrlInput = document.getElementById('pub-cover-url').value.trim();
    let coverUrl = existing?.coverUrl || makeCoverSvgDataUrl(title, `${category} • ${genre}`, '#3b0764', '#09090b');
    if (coverFile) coverUrl = await readImageFile(coverFile);
    else if (coverUrlInput) {
      if (isShortenerUrl(coverUrlInput)) {
        showToast('Encurtadores de link não são permitidos na imagem de capa.', 'error');
        return;
      }
      coverUrl = coverUrlInput;
    }

    const shotFiles = Array.from(document.getElementById('pub-shots-files').files || []);
    let screenshots = [...(existing?.screenshots || [])];
    for (const sf of shotFiles) {
      screenshots.push(await readImageFile(sf));
    }

    const hasFile = Boolean(tempUploadedFile || (existing?.fileName && !fileRemovedExplicitly));
    const guidelinesAns = document.getElementById('pub-guidelines-answer').value;

    if (!asDraft) {
      if (!hasFile) {
        showToast('O upload do arquivo (HTML ou APK) é obrigatório para enviar para publicação.', 'error');
        return;
      }
      if (!screenshots.length) {
        showToast('Envie pelo menos 1 captura de tela antes de submeter.', 'error');
        return;
      }
      if (guidelinesAns !== 'sim') {
        showToast('Responda "Sim" confirmando que o projeto segue as Diretrizes e Regras antes de enviar.', 'error');
        return;
      }
    }

    const nextModStatus = asDraft
      ? 'Rascunho'
      : (existing && existing.moderationStatus === 'Aprovado' ? 'Atualização em análise' : 'Na fila');

    // Nova versão não destrói versão anterior antes de ser validada
    const activeFileData = tempUploadedFile
      ? (existing && existing.moderationStatus === 'Aprovado'
          ? {
              fileType: existing.fileType,
              fileName: existing.fileName,
              fileSizeBytes: existing.fileSizeBytes,
              htmlPayload: existing.htmlPayload,
              pendingUpdate: tempUploadedFile
            }
          : {
              fileType: tempUploadedFile.fileType,
              fileName: tempUploadedFile.fileName,
              fileSizeBytes: tempUploadedFile.fileSizeBytes,
              htmlPayload: tempUploadedFile.htmlPayload,
              pendingUpdate: null
            })
      : (fileRemovedExplicitly
          ? { fileType: null, fileName: null, fileSizeBytes: 0, htmlPayload: null, pendingUpdate: null }
          : {
              fileType: existing?.fileType || null,
              fileName: existing?.fileName || null,
              fileSizeBytes: existing?.fileSizeBytes || 0,
              htmlPayload: existing?.htmlPayload || null,
              pendingUpdate: existing?.pendingUpdate || null
            });

    const today = new Date().toISOString().slice(0, 10);
    if (existing) {
      existing.title = title;
      existing.category = category;
      existing.genre = genre;
      existing.visibility = visibility;
      existing.tags = Array.from(selectedTags);
      existing.summary = summary;
      existing.description = description;
      existing.coverUrl = coverUrl;
      existing.screenshots = screenshots;
      existing.youtubeUrl = youtubeUrl;
      existing.compatibility = compatibility;
      existing.engine = engine;
      existing.projectState = projectState;
      existing.licenseCode = licenseCode;
      existing.aiUsed = aiUsed;
      existing.aiTool = aiTool;
      existing.aiAreas = aiAreas;
      existing.aiNotes = aiNotes;
      existing.moderationStatus = nextModStatus;
      existing.guidelinesConfirmed = guidelinesAns === 'sim';
      existing.internalVersion = tempUploadedFile ? (existing.internalVersion || 1) + 1 : (existing.internalVersion || 1);
      existing.fileType = activeFileData.fileType;
      existing.fileName = activeFileData.fileName;
      existing.fileSizeBytes = activeFileData.fileSizeBytes;
      existing.htmlPayload = activeFileData.htmlPayload;
      existing.pendingUpdate = activeFileData.pendingUpdate;
      existing.updatedAt = today;
    } else {
      const newId = 'proj-' + Date.now();
      state.projects.unshift({
        id: newId,
        authorId: currentUser.id,
        authorName: currentUser.username,
        title,
        category,
        genre,
        tags: Array.from(selectedTags),
        summary,
        description,
        coverUrl,
        screenshots,
        youtubeUrl,
        engine,
        compatibility,
        projectState,
        licenseCode,
        visibility,
        aiUsed,
        aiTool,
        aiAreas,
        aiNotes,
        moderationStatus: nextModStatus,
        moderationReason: '',
        guidelinesConfirmed: guidelinesAns === 'sim',
        featured: false,
        views: 0,
        downloads: 0,
        internalVersion: 1,
        fileType: activeFileData.fileType,
        fileName: activeFileData.fileName,
        fileSizeBytes: activeFileData.fileSizeBytes,
        htmlPayload: activeFileData.htmlPayload,
        pendingUpdate: null,
        createdAt: today,
        updatedAt: today
      });
      if (!asDraft) {
        pushNotification({
          userId: currentUser.id,
          type: 'submission',
          title: `Projeto enviado: ${title}`,
          body: `Seu envio entrou em "${nextModStatus}" para verificação do administrador.`,
          projectId: newId
        });
      }
    }

    saveState();
    showToast(asDraft ? 'Rascunho salvo com sucesso!' : `Enviado para moderação (${nextModStatus})!`);
    navigate('account');
  };

  document.getElementById('btn-save-draft').addEventListener('click', () => persistProject(true));
  document.getElementById('form-publish').addEventListener('submit', e => {
    e.preventDefault();
    persistProject(false);
  });
}

// 5. BIBLIOTECA PESSOAL
function renderLibrary(main) {
  const lib = state.library[currentUser.id] || { favorites: [], downloaded: [], following: [] };
  const favProjects = state.projects.filter(p => lib.favorites.includes(p.id));
  const dlProjects = state.projects.filter(p => lib.downloaded.includes(p.id));
  const followedProjects = state.projects.filter(p => isProjectPubliclyListed(p) && lib.following.includes(p.authorId));

  main.innerHTML = `
    <section class="section-block">
      <div class="container">
        <h1 class="section-title mb-2">Minha Biblioteca</h1>

        <div class="panel-box mb-2">
          <h3>Favoritos (${favProjects.length})</h3>
          <div class="cards-grid mt-2">${favProjects.length ? favProjects.map(renderProjectCard).join('') : `<div class="empty-state" style="grid-column:1/-1">Você ainda não favoritou nenhum projeto.</div>`}</div>
        </div>

        <div class="panel-box mb-2">
          <h3>Baixados (${dlProjects.length})</h3>
          <div class="cards-grid mt-2">${dlProjects.length ? dlProjects.map(renderProjectCard).join('') : `<div class="empty-state" style="grid-column:1/-1">Nenhum projeto baixado ainda.</div>`}</div>
        </div>

        <div class="panel-box">
          <h3>Atualizações de Criadores Acompanhados (${followedProjects.length})</h3>
          <div class="cards-grid mt-2">${followedProjects.length ? followedProjects.map(renderProjectCard).join('') : `<div class="empty-state" style="grid-column:1/-1">Acompanhe criadores nas páginas dos projetos para ver novidades aqui.</div>`}</div>
        </div>
      </div>
    </section>
  `;
}

// 6. NOTIFICAÇÕES
function renderNotifications(main) {
  const list = getUserNotifications();
  list.forEach(n => { n.read = true; });
  saveState();
  syncHeader();

  main.innerHTML = `
    <section class="section-block">
      <div class="container">
        <h1 class="section-title mb-2">Notificações</h1>
        <div class="stack-form">
          ${list.length ? list.map(n => `
            <div class="panel-box">
              <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;">
                <span class="pill pill-purple">${escapeHtml(n.type)}</span>
                <span class="field-hint">${escapeHtml(n.createdAt)}</span>
              </div>
              <h3 class="mt-1" style="margin-bottom:4px;">${escapeHtml(n.title)}</h3>
              <p class="muted-text" style="margin:0;">${escapeHtml(n.body)}</p>
              ${n.projectId ? `<button type="button" class="btn btn-lime btn-xs mt-2" data-open-project="${escapeHtml(n.projectId)}">Abrir Projeto</button>` : ''}
            </div>
          `).join('') : `<div class="empty-state">Nenhuma notificação por enquanto.</div>`}
        </div>
      </div>
    </section>
  `;
}

// 7. CONTA DO USUÁRIO & ESTATÍSTICAS DO CRIADOR
function renderAccount(main) {
  const myProjects = state.projects.filter(p => p.authorId === currentUser.id);
  const totalViews = myProjects.reduce((s, p) => s + (p.views || 0), 0);
  const totalDownloads = myProjects.reduce((s, p) => s + (p.downloads || 0), 0);
  const myProjectIds = new Set(myProjects.map(p => p.id));
  const myReviews = state.reviews.filter(r => myProjectIds.has(r.projectId));
  const avgStars = myReviews.length ? (myReviews.reduce((s, r) => s + r.rating, 0) / myReviews.length).toFixed(1) : '—';

  main.innerHTML = `
    <section class="section-block">
      <div class="container">
        <div class="panel-box mb-2" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;">
          <div>
            <span class="pill pill-lime">${currentUser.role === 'admin' ? 'Administrador' : 'Membro'}</span>
            <h1 class="hero-title" style="font-size:1.6rem;margin-top:6px;">@${escapeHtml(currentUser.username)}</h1>
            <p class="muted-text" style="margin:0;">${escapeHtml(currentUser.bio || 'Sem biografia definida.')}</p>
          </div>
          <button type="button" class="btn btn-danger btn-xs" id="btn-logout">Encerrar Sessão</button>
        </div>

        <div class="hero-stats mb-2" style="grid-template-columns:repeat(auto-fit,minmax(140px,1fr));">
          <div><span class="hero-stat-num">${totalViews}</span><span class="hero-stat-label">Visualizações</span></div>
          <div><span class="hero-stat-num">${totalDownloads}</span><span class="hero-stat-label">Downloads</span></div>
          <div><span class="hero-stat-num">${myReviews.length}</span><span class="hero-stat-label">Avaliações</span></div>
          <div><span class="hero-stat-num">${avgStars}</span><span class="hero-stat-label">Média de Estrelas</span></div>
        </div>

        <div class="panel-box mb-2">
          <h3>Personalizar Perfil</h3>
          <form id="form-bio" class="stack-form mt-2">
            <label class="field">
              <span>Biografia curta</span>
              <textarea id="acc-bio" rows="2" maxlength="220">${escapeHtml(currentUser.bio || '')}</textarea>
            </label>
            <button type="submit" class="btn btn-primary btn-xs" style="width:max-content;">Salvar Perfil</button>
          </form>
        </div>

        <div class="panel-box">
          <div class="section-head">
            <h3 class="section-title">Meus Jogos e Projetos (${myProjects.length})</h3>
            <button type="button" class="btn btn-lime btn-xs" data-nav="publish">+ Novo</button>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr><th>Nome</th><th>Categoria</th><th>Moderação</th><th>Views / Downloads</th><th>Ações</th></tr>
              </thead>
              <tbody>
                ${myProjects.length ? myProjects.map(p => `
                  <tr>
                    <td><b>${escapeHtml(p.title)}</b></td>
                    <td>${escapeHtml(p.category)}</td>
                    <td>
                      <span class="pill pill-orange">${escapeHtml(p.moderationStatus)}</span>
                      ${p.moderationReason ? `<div class="field-hint">${escapeHtml(p.moderationReason)}</div>` : ''}
                    </td>
                    <td>${p.views || 0} / ${p.downloads || 0}</td>
                    <td style="display:flex;gap:6px;flex-wrap:wrap;">
                      <button type="button" class="btn btn-ghost btn-xs" data-open-project="${escapeHtml(p.id)}">Ver</button>
                      <button type="button" class="btn btn-primary btn-xs" data-edit-project="${escapeHtml(p.id)}">Editar</button>
                    </td>
                  </tr>
                `).join('') : `<tr><td colspan="5">Você ainda não criou nenhum projeto.</td></tr>`}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  `;

  document.getElementById('btn-logout').addEventListener('click', () => {
    setSessionUser(null);
    showToast('Sessão encerrada.');
  });
  document.getElementById('form-bio').addEventListener('submit', e => {
    e.preventDefault();
    const u = state.users.find(x => x.id === currentUser.id);
    u.bio = document.getElementById('acc-bio').value.trim();
    currentUser.bio = u.bio;
    saveState();
    showToast('Perfil atualizado!');
  });
}

// 8. PAINEL ADMINISTRATIVO (12 SEÇÕES + AUDITORIA)
function renderAdmin(main) {
  if (currentUser.role !== 'admin') {
    showToast('Acesso restrito a administradores.', 'error');
    return navigate('home');
  }

  const tabs = [
    ['overview', 'Visão geral'],
    ['publications', 'Publicações'],
    ['updates', 'Atualizações'],
    ['users', 'Usuários'],
    ['reports', 'Denúncias'],
    ['support', 'Suporte'],
    ['notifications', 'Notificações'],
    ['taxonomy', 'Categorias e tags'],
    ['featured', 'Destaques'],
    ['guidelines', 'Diretrizes'],
    ['settings', 'Configurações'],
    ['logs', 'Histórico de ações']
  ];

  main.innerHTML = `
    <section class="section-block">
      <div class="container">
        <span class="pill pill-lime">Painel Administrativo • TatuStore</span>
        <h1 class="hero-title" style="font-size:1.65rem;margin-top:8px;">Controle e Moderação</h1>

        <div class="admin-tabs mt-2">
          ${tabs.map(([id, label]) => `<button type="button" class="chip-btn ${adminActiveTab === id ? 'selected' : ''}" data-admin-tab="${id}">${label}</button>`).join('')}
        </div>

        <div id="admin-tab-content" class="panel-box"></div>
      </div>
    </section>
  `;

  document.querySelectorAll('[data-admin-tab]').forEach(btn => {
    btn.addEventListener('click', () => {
      adminActiveTab = btn.dataset.adminTab;
      renderAdmin(main);
    });
  });

  renderAdminTabContent(document.getElementById('admin-tab-content'), main);
}

function logAdminAction(action, targetType, targetId, details = '') {
  state.adminLogs.unshift({
    id: 'log-' + Date.now(),
    adminName: currentUser.username,
    action,
    targetType,
    targetId,
    details,
    createdAt: new Date().toISOString().slice(0, 10)
  });
}

function renderAdminTabContent(box, main) {
  if (adminActiveTab === 'overview') {
    const pending = state.projects.filter(p => ['Na fila', 'Em revisão', 'Necessita de alterações', 'Atualização em análise'].includes(p.moderationStatus));
    const openReports = state.reports.filter(r => r.status !== 'Resolvida' && r.status !== 'Arquivada');
    box.innerHTML = `
      <div class="hero-stats" style="grid-template-columns:repeat(auto-fit,minmax(150px,1fr));">
        <div><span class="hero-stat-num">${state.users.length}</span><span class="hero-stat-label">Usuários</span></div>
        <div><span class="hero-stat-num">${state.projects.length}</span><span class="hero-stat-label">Projetos Totais</span></div>
        <div><span class="hero-stat-num">${pending.length}</span><span class="hero-stat-label">Na Fila de Análise</span></div>
        <div><span class="hero-stat-num">${openReports.length}</span><span class="hero-stat-label">Denúncias Abertas</span></div>
      </div>
    `;
    return;
  }

  if (adminActiveTab === 'publications' || adminActiveTab === 'updates') {
    const list = adminActiveTab === 'updates'
      ? state.projects.filter(p => p.moderationStatus === 'Atualização em análise' || p.pendingUpdate)
      : state.projects;

    box.innerHTML = `
      <h3>${adminActiveTab === 'updates' ? 'Atualizações Enviadas' : 'Moderação de Publicações'}</h3>
      <div class="stack-form mt-2">
        ${list.map(p => `
          <div class="review-item">
            <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;">
              <strong>${escapeHtml(p.title)}</strong>
              <span class="pill pill-orange">${escapeHtml(p.moderationStatus)}</span>
            </div>
            <small class="field-hint">Autor: @${escapeHtml(p.authorName)} | Categoria: ${escapeHtml(p.category)} | Diretrizes confirmadas: ${p.guidelinesConfirmed ? 'Sim' : 'Não'}</small>
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px;">
              <select id="mod-status-${escapeHtml(p.id)}" style="background:var(--bg-surface);border:1px solid var(--border-subtle);border-radius:8px;padding:6px;">
                ${TATUSTORE_CONFIG.moderationStatuses.filter(s => s !== 'Rascunho').map(st => `<option value="${st}" ${p.moderationStatus === st ? 'selected' : ''}>${st}</option>`).join('')}
              </select>
              <input type="text" id="mod-reason-${escapeHtml(p.id)}" value="${escapeHtml(p.moderationReason || '')}" placeholder="Motivo ou justificativa..." style="flex:1;min-width:180px;background:var(--bg-surface);border:1px solid var(--border-subtle);border-radius:8px;padding:6px 10px;" />
              <button type="button" class="btn btn-lime btn-xs" data-apply-mod="${escapeHtml(p.id)}">Aplicar</button>
            </div>
          </div>
        `).join('')}
      </div>
    `;

    box.querySelectorAll('[data-apply-mod]').forEach(btn => {
      btn.addEventListener('click', () => {
        const pid = btn.dataset.applyMod;
        const proj = state.projects.find(x => x.id === pid);
        const st = document.getElementById(`mod-status-${pid}`).value;
        const reason = document.getElementById(`mod-reason-${pid}`).value.trim();

        // Se havia atualização pendente e foi aprovada, promove a nova versão agora
        if (st === 'Aprovado' && proj.pendingUpdate) {
          proj.fileType = proj.pendingUpdate.fileType;
          proj.fileName = proj.pendingUpdate.fileName;
          proj.fileSizeBytes = proj.pendingUpdate.fileSizeBytes;
          proj.htmlPayload = proj.pendingUpdate.htmlPayload;
          proj.pendingUpdate = null;
        }

        proj.moderationStatus = st;
        proj.moderationReason = reason;
        proj.updatedAt = new Date().toISOString().slice(0, 10);

        pushNotification({
          userId: proj.authorId,
          type: 'moderation',
          title: `Status da publicação: ${proj.title}`,
          body: `Novo estado: ${st}${reason ? ` — Motivo: ${reason}` : ''}.`,
          projectId: proj.id
        });
        logAdminAction(`MOD_${st}`, 'project', proj.id, reason);
        saveState();
        showToast('Decisão de moderação aplicada e notificação enviada!');
        renderAdmin(main);
      });
    });
    return;
  }

  if (adminActiveTab === 'users') {
    box.innerHTML = `
      <h3>Gerenciar Usuários</h3>
      <div class="table-wrap mt-2">
        <table class="data-table">
          <thead><tr><th>Usuário</th><th>Papel</th><th>Estado</th><th>Advertências</th><th>Ações</th></tr></thead>
          <tbody>
            ${state.users.map(u => `
              <tr>
                <td>@${escapeHtml(u.username)}</td>
                <td>${escapeHtml(u.role)}</td>
                <td><span class="pill pill-purple">${escapeHtml(u.status)}</span></td>
                <td>${u.warnings || 0}</td>
                <td style="display:flex;gap:6px;flex-wrap:wrap;">
                  <button class="btn btn-ghost btn-xs" data-user-act="warn" data-uid="${u.id}">Advertir</button>
                  <button class="btn btn-orange btn-xs" data-user-act="suspend" data-uid="${u.id}">Suspender</button>
                  <button class="btn btn-lime btn-xs" data-user-act="active" data-uid="${u.id}">Ativar</button>
                  <button class="btn btn-danger btn-xs" data-user-act="ban" data-uid="${u.id}">Banir</button>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
    box.querySelectorAll('[data-user-act]').forEach(btn => {
      btn.addEventListener('click', () => {
        const u = state.users.find(x => x.id === btn.dataset.uid);
        if (!u || u.id === currentUser.id) return showToast('Não é possível alterar sua própria conta admin aqui.', 'error');
        const act = btn.dataset.userAct;
        if (act === 'warn') {
          u.warnings = (u.warnings || 0) + 1;
          u.status = 'warned';
          pushNotification({ userId: u.id, type: 'warning', title: 'Advertência Administrativa', body: 'Você recebeu uma advertência por conduta na plataforma.' });
        } else if (act === 'suspend') {
          u.status = 'suspended';
        } else if (act === 'active') {
          u.status = 'active';
        } else if (act === 'ban') {
          u.status = 'banned';
        }
        logAdminAction(`USER_${act.toUpperCase()}`, 'user', u.id, `@${u.username}`);
        saveState();
        showToast('Ação aplicada ao usuário.');
        renderAdmin(main);
      });
    });
    return;
  }

  if (adminActiveTab === 'reports') {
    box.innerHTML = `
      <h3>Denúncias</h3>
      <div class="stack-form mt-2">
        ${state.reports.map(r => `
          <div class="review-item">
            <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;">
              <strong>Protocolo ${escapeHtml(r.trackingCode)} • ${escapeHtml(r.category)}</strong>
              <span class="pill pill-orange">${escapeHtml(r.status)}</span>
            </div>
            <p style="margin:0;">${escapeHtml(r.explanation)}</p>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <select id="rep-st-${r.id}" style="background:var(--bg-surface);border:1px solid var(--border-subtle);border-radius:8px;padding:6px;">
                ${['Aberta', 'Em análise', 'Resolvida', 'Arquivada'].map(s => `<option value="${s}" ${r.status === s ? 'selected' : ''}>${s}</option>`).join('')}
              </select>
              <input type="text" id="rep-ans-${r.id}" value="${escapeHtml(r.adminResponse || '')}" placeholder="Resposta ao denunciante..." style="flex:1;background:var(--bg-surface);border:1px solid var(--border-subtle);border-radius:8px;padding:6px 10px;" />
              <button class="btn btn-lime btn-xs" data-save-rep="${r.id}">Salvar</button>
            </div>
          </div>
        `).join('')}
      </div>
    `;
    box.querySelectorAll('[data-save-rep]').forEach(btn => {
      btn.addEventListener('click', () => {
        const r = state.reports.find(x => x.id === btn.dataset.saveRep);
        r.status = document.getElementById(`rep-st-${r.id}`).value;
        r.adminResponse = document.getElementById(`rep-ans-${r.id}`).value.trim();
        pushNotification({ userId: r.reporterId, type: 'report', title: `Atualização da denúncia ${r.trackingCode}`, body: `Estado: ${r.status}. ${r.adminResponse}` });
        logAdminAction('REPORT_UPDATE', 'report', r.id, r.trackingCode);
        saveState();
        showToast('Denúncia atualizada!');
        renderAdmin(main);
      });
    });
    return;
  }

  if (adminActiveTab === 'support') {
    box.innerHTML = `
      <h3>Tickets de Suporte</h3>
      <div class="stack-form mt-2">
        ${state.tickets.map(t => `
          <div class="review-item">
            <strong>${escapeHtml(t.subject)} (@${escapeHtml(t.username)}) — <span class="pill pill-purple">${escapeHtml(t.status)}</span></strong>
            <p style="margin:0;">${escapeHtml(t.message)}</p>
            <div style="display:flex;gap:8px;">
              <input type="text" id="tck-rep-${t.id}" value="${escapeHtml(t.adminReply || '')}" placeholder="Responder ticket..." style="flex:1;background:var(--bg-surface);border:1px solid var(--border-subtle);border-radius:8px;padding:6px 10px;" />
              <button class="btn btn-lime btn-xs" data-reply-tck="${t.id}">Responder</button>
            </div>
          </div>
        `).join('')}
      </div>
    `;
    box.querySelectorAll('[data-reply-tck]').forEach(btn => {
      btn.addEventListener('click', () => {
        const t = state.tickets.find(x => x.id === btn.dataset.replyTck);
        t.adminReply = document.getElementById(`tck-rep-${t.id}`).value.trim();
        t.status = 'Respondido';
        pushNotification({ userId: t.userId, type: 'support', title: `Resposta ao suporte: ${t.subject}`, body: t.adminReply });
        saveState();
        showToast('Resposta enviada ao usuário!');
        renderAdmin(main);
      });
    });
    return;
  }

  if (adminActiveTab === 'notifications') {
    box.innerHTML = `
      <h3>Enviar Notificação</h3>
      <form id="form-admin-notif" class="stack-form mt-2">
        <label class="field">
          <span>Destino</span>
          <select id="notif-target">
            <option value="ALL">Todos os usuários (Comunicado Geral)</option>
            ${state.users.map(u => `<option value="${u.id}">@${escapeHtml(u.username)}</option>`).join('')}
          </select>
        </label>
        <label class="field">
          <span>Título</span>
          <input type="text" id="notif-title" required />
        </label>
        <label class="field">
          <span>Mensagem</span>
          <textarea id="notif-body" rows="3" required></textarea>
        </label>
        <label class="field">
          <span>Projeto vinculado (opcional)</span>
          <select id="notif-proj">
            <option value="">Nenhum</option>
            ${state.projects.map(p => `<option value="${p.id}">${escapeHtml(p.title)}</option>`).join('')}
          </select>
        </label>
        <button type="submit" class="btn btn-primary" style="width:max-content;">Enviar Notificação</button>
      </form>
    `;
    document.getElementById('form-admin-notif').addEventListener('submit', e => {
      e.preventDefault();
      pushNotification({
        userId: document.getElementById('notif-target').value,
        type: 'admin',
        title: document.getElementById('notif-title').value.trim(),
        body: document.getElementById('notif-body').value.trim(),
        projectId: document.getElementById('notif-proj').value || null
      });
      logAdminAction('SEND_NOTIFICATION', 'notification', 'broadcast', document.getElementById('notif-title').value.trim());
      saveState();
      syncHeader();
      showToast('Notificação enviada!');
    });
    return;
  }

  if (adminActiveTab === 'taxonomy') {
    box.innerHTML = `
      <h3>Administrar Tags Oficiais (Exclusivo do Proprietário)</h3>
      <form id="form-new-tag" class="mt-2" style="display:flex;gap:8px;flex-wrap:wrap;">
        <input type="text" id="new-tag-name" required placeholder="Nome da nova tag..." style="background:var(--bg-deep);border:1px solid var(--border-subtle);border-radius:8px;padding:8px 12px;" />
        <button type="submit" class="btn btn-lime btn-xs">Adicionar Tag</button>
      </form>
      <div class="chips-wrap mt-3">
        ${state.tags.map(t => `<span class="pill pill-purple">#${escapeHtml(t.name)}</span>`).join('')}
      </div>
    `;
    document.getElementById('form-new-tag').addEventListener('submit', e => {
      e.preventDefault();
      const name = document.getElementById('new-tag-name').value.trim();
      const slug = name.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-');
      if (!slug || state.tags.some(t => t.slug === slug)) return showToast('Tag inválida ou já existente.', 'error');
      state.tags.push({ id: Date.now(), slug, name, scope: 'all' });
      logAdminAction('CREATE_TAG', 'tag', slug, name);
      saveState();
      showToast(`Tag #${name} criada!`);
      renderAdmin(main);
    });
    return;
  }

  if (adminActiveTab === 'featured') {
    box.innerHTML = `
      <h3>Projetos em Destaque</h3>
      <div class="stack-form mt-2">
        ${state.projects.map(p => `
          <label class="checkbox-row">
            <input type="checkbox" data-feat-id="${p.id}" ${p.featured ? 'checked' : ''} />
            <span><b>${escapeHtml(p.title)}</b> (@${escapeHtml(p.authorName)}) — ${escapeHtml(p.moderationStatus)}</span>
          </label>
        `).join('')}
      </div>
      <button type="button" class="btn btn-lime mt-3" id="btn-save-featured">Salvar Destaques</button>
    `;
    document.getElementById('btn-save-featured').addEventListener('click', () => {
      box.querySelectorAll('[data-feat-id]').forEach(chk => {
        const proj = state.projects.find(x => x.id === chk.dataset.featId);
        if (proj) proj.featured = chk.checked;
      });
      logAdminAction('UPDATE_FEATURED', 'project', 'home', 'Destaques atualizados');
      saveState();
      showToast('Destaques salvos!');
    });
    return;
  }

  if (adminActiveTab === 'guidelines') {
    box.innerHTML = `
      <h3>Editar Diretrizes da Plataforma</h3>
      <form id="form-edit-guide" class="stack-form mt-2">
        <textarea id="guide-editor" rows="8" required>${escapeHtml(state.guidelinesText)}</textarea>
        <button type="submit" class="btn btn-primary" style="width:max-content;">Salvar Diretrizes</button>
      </form>
    `;
    document.getElementById('form-edit-guide').addEventListener('submit', e => {
      e.preventDefault();
      state.guidelinesText = document.getElementById('guide-editor').value.trim();
      logAdminAction('UPDATE_GUIDELINES', 'guidelines', 'global', 'Diretrizes atualizadas');
      saveState();
      showToast('Diretrizes atualizadas!');
    });
    return;
  }

  if (adminActiveTab === 'settings') {
    box.innerHTML = `
      <h3>Configurações da TatuStore</h3>
      <form id="form-settings" class="stack-form mt-2">
        <label class="field">
          <span>Aviso global / novidade no topo</span>
          <input type="text" id="set-ann" value="${escapeHtml(state.announcement || '')}" />
        </label>
        <label class="field">
          <span>Limite por arquivo (MB)</span>
          <input type="number" id="set-max-mb" value="${TATUSTORE_CONFIG.maxUploadMB}" max="500" min="1" />
        </label>
        <button type="submit" class="btn btn-lime" style="width:max-content;">Salvar Configurações</button>
      </form>
    `;
    document.getElementById('form-settings').addEventListener('submit', e => {
      e.preventDefault();
      state.announcement = document.getElementById('set-ann').value.trim();
      const mb = Math.min(500, Math.max(1, Number(document.getElementById('set-max-mb').value) || 500));
      TATUSTORE_CONFIG.maxUploadMB = mb;
      sessionStorage.removeItem('tatustore_ann_closed');
      logAdminAction('UPDATE_SETTINGS', 'settings', 'global', `Limite ${mb}MB`);
      saveState();
      syncHeader();
      showToast('Configurações salvas!');
    });
    return;
  }

  if (adminActiveTab === 'logs') {
    box.innerHTML = `
      <h3>Histórico de Ações Administrativas</h3>
      <div class="table-wrap mt-2">
        <table class="data-table">
          <thead><tr><th>Data</th><th>Admin</th><th>Ação</th><th>Alvo</th><th>Detalhes</th></tr></thead>
          <tbody>
            ${state.adminLogs.map(l => `
              <tr>
                <td>${escapeHtml(l.createdAt)}</td>
                <td>@${escapeHtml(l.adminName)}</td>
                <td><b>${escapeHtml(l.action)}</b></td>
                <td>${escapeHtml(l.targetType)}: ${escapeHtml(l.targetId)}</td>
                <td>${escapeHtml(l.details || '')}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }
}

// 9. PORTAL DE DENÚNCIAS & SUPORTE & PÁGINAS LEGAIS
function renderReportsPortal(main) {
  const myReports = state.reports.filter(r => r.reporterId === currentUser.id || currentUser.role === 'admin');
  main.innerHTML = `
    <section class="section-block">
      <div class="container">
        <h1 class="section-title mb-2">Acompanhar Denúncias</h1>
        <div class="panel-box mb-2" style="display:flex;gap:8px;flex-wrap:wrap;">
          <input type="text" id="track-code-input" placeholder="Digite o código (ex: TATU-9041)" style="flex:1;min-width:200px;background:var(--bg-deep);border:1px solid var(--border-subtle);border-radius:8px;padding:10px;" />
          <button type="button" class="btn btn-primary" id="btn-track-search">Consultar Código</button>
        </div>
        <div id="track-result" class="stack-form">
          ${myReports.map(r => `
            <div class="review-item">
              <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;">
                <strong>Código: ${escapeHtml(r.trackingCode)}</strong>
                <span class="pill pill-orange">${escapeHtml(r.status)}</span>
              </div>
              <small class="field-hint">Motivo: ${escapeHtml(r.category)} • Data: ${escapeHtml(r.createdAt)}</small>
              <p style="margin:0;">${escapeHtml(r.explanation)}</p>
              ${r.adminResponse ? `<div class="author-reply-box"><b>Resposta da Moderação:</b> ${escapeHtml(r.adminResponse)}</div>` : ''}
            </div>
          `).join('')}
        </div>
      </div>
    </section>
  `;
  document.getElementById('btn-track-search').addEventListener('click', () => {
    const code = document.getElementById('track-code-input').value.trim().toUpperCase();
    const found = state.reports.find(r => r.trackingCode.toUpperCase() === code);
    if (!found) return showToast('Código de denúncia não encontrado.', 'error');
    document.getElementById('track-result').innerHTML = `
      <div class="review-item">
        <strong>Código: ${escapeHtml(found.trackingCode)} — <span class="pill pill-orange">${escapeHtml(found.status)}</span></strong>
        <p style="margin:0;">${escapeHtml(found.explanation)}</p>
        ${found.adminResponse ? `<div class="author-reply-box"><b>Resposta:</b> ${escapeHtml(found.adminResponse)}</div>` : ''}
      </div>
    `;
  });
}

function renderSupport(main) {
  const myTickets = state.tickets.filter(t => t.userId === currentUser.id || currentUser.role === 'admin');
  main.innerHTML = `
    <section class="section-block">
      <div class="container">
        <h1 class="section-title mb-2">Suporte Direto da TatuStore</h1>
        <div class="panel-box mb-2">
          <form id="form-support" class="stack-form">
            <label class="field">
              <span>Assunto</span>
              <input type="text" id="sup-subject" required placeholder="Ex: Dúvida, contestação de decisão ou ajuda técnica" />
            </label>
            <label class="field">
              <span>Mensagem</span>
              <textarea id="sup-msg" rows="4" required placeholder="Explique seu pedido com detalhes..."></textarea>
            </label>
            <button type="submit" class="btn btn-lime" style="width:max-content;">Enviar ao Suporte</button>
          </form>
        </div>
        <div class="stack-form">
          ${myTickets.map(t => `
            <div class="review-item">
              <strong>${escapeHtml(t.subject)} — <span class="pill pill-purple">${escapeHtml(t.status)}</span></strong>
              <p style="margin:0;">${escapeHtml(t.message)}</p>
              ${t.adminReply ? `<div class="author-reply-box"><b>Resposta:</b> ${escapeHtml(t.adminReply)}</div>` : ''}
            </div>
          `).join('')}
        </div>
      </div>
    </section>
  `;
  document.getElementById('form-support').addEventListener('submit', e => {
    e.preventDefault();
    state.tickets.unshift({
      id: 'tck-' + Date.now(),
      userId: currentUser.id,
      username: currentUser.username,
      subject: document.getElementById('sup-subject').value.trim(),
      message: document.getElementById('sup-msg').value.trim(),
      status: 'Aberto',
      adminReply: '',
      createdAt: new Date().toISOString().slice(0, 10)
    });
    saveState();
    showToast('Mensagem enviada ao suporte!');
    renderSupport(main);
  });
}

function renderLegalPage(main, title, content) {
  main.innerHTML = `
    <section class="section-block">
      <div class="container">
        <div class="panel-box">
          <h1 class="hero-title" style="font-size:1.65rem;">${escapeHtml(title)}</h1>
          <p class="mt-2" style="white-space:pre-line;">${escapeHtml(content)}</p>
        </div>
      </div>
    </section>
  `;
}

function renderAbout(main) {
  main.innerHTML = `
    <section class="section-block">
      <div class="container">
        <div class="panel-box">
          <span class="pill pill-lime">Sobre a TatuStore</span>
          <h1 class="hero-title" style="font-size:1.7rem;margin-top:8px;">Distribuição Indie Gratuita e Sem Anúncios</h1>
          <p class="muted-text">A TatuStore nasceu para dar espaço acessível a desenvolvedores independentes criarem, publicarem e compartilharem seus Jogos e Projetos com clareza, segurança e respeito.</p>
        </div>
      </div>
    </section>
  `;
}

function render404(main) {
  main.innerHTML = `
    <section class="section-block">
      <div class="container">
        <div class="empty-state">
          <h2>Página não encontrada (404)</h2>
          <p>O conteúdo procurado não existe ou não está disponível.</p>
          <button type="button" class="btn btn-primary mt-2" data-nav="home">Voltar ao Início</button>
        </div>
      </div>
    </section>
  `;
}

// EVENTOS GLOBAIS (AUTH, MODAIS, DELEGAÇÃO)
function bindGlobalEvents() {
  // Tabs Auth
  document.querySelectorAll('[data-auth-tab]').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('[data-auth-tab]').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      const target = tab.dataset.authTab;
      document.getElementById('form-login').classList.toggle('hidden', target !== 'login');
      document.getElementById('form-register').classList.toggle('hidden', target !== 'register');
      document.getElementById('form-recover').classList.toggle('hidden', target !== 'recover');
    });
  });

  // Login rápido de teste
  document.querySelectorAll('[data-quick-login]').forEach(btn => {
    btn.addEventListener('click', () => {
      const mode = btn.dataset.quickLogin;
      const user = mode === 'admin'
        ? state.users.find(u => u.role === 'admin')
        : state.users.find(u => u.id === 'u-dev1');
      if (user) {
        setSessionUser(user);
        showToast(`Conectado como @${user.username}!`);
      }
    });
  });

  // Login
  document.getElementById('form-login').addEventListener('submit', e => {
    e.preventDefault();
    const idVal = document.getElementById('login-identifier').value.trim().toLowerCase();
    const found = state.users.find(u => u.username.toLowerCase() === idVal || u.email.toLowerCase() === idVal);
    if (!found) return showToast('Conta não encontrada. Crie uma conta ou use o acesso rápido.', 'error');
    if (found.status === 'banned') return showToast('Esta conta está banida.', 'error');
    setSessionUser(found);
    showToast(`Bem-vindo de volta, @${found.username}!`);
  });

  // Google Auth
  document.getElementById('btn-google-auth').addEventListener('click', () => {
    let gUser = state.users.find(u => u.username === 'google_indie');
    if (!gUser) {
      gUser = { id: 'u-google-' + Date.now(), username: 'google_indie', email: 'google.indie@tatustore.local', role: 'user', status: 'active', warnings: 0, bio: 'Conta conectada via Google.' };
      state.users.push(gUser);
      saveState();
    }
    setSessionUser(gUser);
    showToast('Conectado via Google!');
  });

  // Verificação de nome de usuário único no cadastro
  const regUserInput = document.getElementById('reg-username');
  regUserInput.addEventListener('input', () => {
    const val = regUserInput.value.trim();
    const msg = document.getElementById('username-check-msg');
    if (!val) {
      msg.textContent = 'Letras, números e underline (_). Não pode ser repetido.';
      msg.style.color = '';
      return;
    }
    const taken = state.users.some(u => u.username.toLowerCase() === val.toLowerCase());
    if (taken) {
      msg.textContent = 'Este nome de usuário já está em uso. Escolha outro.';
      msg.style.color = 'var(--danger)';
    } else {
      msg.textContent = 'Nome de usuário disponível!';
      msg.style.color = 'var(--lime)';
    }
  });

  // Cadastro
  document.getElementById('form-register').addEventListener('submit', e => {
    e.preventDefault();
    const username = document.getElementById('reg-username').value.trim();
    const email = document.getElementById('reg-email').value.trim();
    const accepted = document.getElementById('reg-terms').checked;
    if (!accepted) return showToast('Você precisa concordar com as Diretrizes, Termos e Privacidade.', 'error');
    if (!/^[a-zA-Z0-9_]{3,20}$/.test(username)) return showToast('Nome de usuário inválido.', 'error');
    if (state.users.some(u => u.username.toLowerCase() === username.toLowerCase())) {
      return showToast('Nome de usuário já existe!', 'error');
    }
    const newUser = {
      id: 'u-' + Date.now(),
      username,
      email,
      role: 'user',
      status: 'active',
      warnings: 0,
      bio: ''
    };
    state.users.push(newUser);
    saveState();
    setSessionUser(newUser);
    showToast(`Conta @${username} criada com sucesso!`);
  });

  // Recuperar senha
  document.getElementById('form-recover').addEventListener('submit', e => {
    e.preventDefault();
    showToast('Se o e-mail estiver cadastrado, enviamos as instruções de recuperação.');
    e.target.reset();
  });

  // Fechar banner de novidade
  document.getElementById('close-announcement').addEventListener('click', () => {
    sessionStorage.setItem('tatustore_ann_closed', '1');
    document.getElementById('global-announcement').classList.add('hidden');
  });

  // Sandbox HTML
  document.getElementById('btn-close-sandbox').addEventListener('click', () => {
    document.getElementById('sandbox-modal').classList.add('hidden');
    document.getElementById('sandbox-iframe').srcdoc = '';
  });
  document.getElementById('btn-sandbox-fullscreen').addEventListener('click', () => {
    const win = document.querySelector('.sandbox-window');
    if (win.requestFullscreen) win.requestFullscreen().catch(() => {});
  });

  // Modal de Denúncia
  const reportModal = document.getElementById('report-modal');
  document.getElementById('close-report-modal').addEventListener('click', () => reportModal.classList.add('hidden'));
  document.getElementById('form-report').addEventListener('submit', e => {
    e.preventDefault();
    const evUrl = document.getElementById('report-evidence').value.trim();
    if (evUrl && isShortenerUrl(evUrl)) {
      return showToast('Não use encurtadores de link no campo de evidência.', 'error');
    }
    const code = 'TATU-' + Math.floor(1000 + Math.random() * 9000);
    state.reports.unshift({
      id: 'rep-' + Date.now(),
      trackingCode: code,
      reporterId: currentUser.id,
      reporterName: currentUser.username,
      targetType: document.getElementById('report-target-type').value,
      targetId: document.getElementById('report-target-id').value,
      category: document.getElementById('report-category').value,
      explanation: document.getElementById('report-explanation').value.trim(),
      evidenceUrl: evUrl,
      status: 'Aberta',
      adminResponse: '',
      createdAt: new Date().toISOString().slice(0, 10)
    });
    saveState();
    reportModal.classList.add('hidden');
    e.target.reset();
    showToast(`Denúncia enviada! Código de acompanhamento: ${code}`);
  });

  // Delegação de cliques em navegação, cards e denúncias
  document.addEventListener('click', e => {
    const navEl = e.target.closest('[data-nav]');
    if (navEl) {
      e.preventDefault();
      navigate(navEl.dataset.nav);
      return;
    }
    const projCard = e.target.closest('[data-open-project]');
    if (projCard) {
      navigate('project', projCard.dataset.openProject);
      return;
    }
    const editBtn = e.target.closest('[data-edit-project]');
    if (editBtn) {
      navigate('publish', editBtn.dataset.editProject);
      return;
    }
    const repBtn = e.target.closest('[data-open-report]');
    if (repBtn) {
      document.getElementById('report-target-type').value = repBtn.dataset.openReport;
      document.getElementById('report-target-id').value = repBtn.dataset.reportId;
      reportModal.classList.remove('hidden');
    }
  });
}

document.addEventListener('DOMContentLoaded', () => {
  renderMascotSvgs();
  bindGlobalEvents();
  syncAuthGate();
  syncHeader();
  if (currentUser) renderRoute(currentRoute, routeParam);
});
