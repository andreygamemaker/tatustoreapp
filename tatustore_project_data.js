// TatuStore — Dados estruturais, catálogos, licenças e sementes iniciais
const TATUSTORE_CONFIG = {
  maxUploadMB: 500,
  categories: ['Jogos', 'Projetos'],
  genresByCategory: {
    Jogos: ['Ação', 'Plataforma', 'Terror', 'RPG', 'Puzzle', 'Aventura', 'Simulação', 'Estratégia'],
    Projetos: ['Ferramentas', 'Engines & Scripts', 'Assets & Arte', 'Utilitários']
  },
  engines: [
    'Godot', 'Unity', 'Unreal Engine', 'GameMaker', 'Construct',
    'GDevelop', 'RPG Maker', "Ren'Py", 'HTML/JavaScript', 'Defold',
    'Scratch', 'Outra'
  ],
  projectStates: [
    'Em desenvolvimento',
    'Demo disponível',
    'Acesso antecipado',
    'Totalmente concluído',
    'Precisa de atualizações',
    'Em manutenção',
    'Descontinuado'
  ],
  moderationStatuses: [
    'Rascunho',
    'Na fila',
    'Em revisão',
    'Aprovado',
    'Recusado',
    'Necessita de alterações',
    'Suspenso',
    'Removido',
    'Atualização em análise'
  ],
  licenses: [
    {
      code: 'ALL_RIGHTS_RESERVED',
      name: 'Todos os Direitos Reservados (Uso Pessoal)',
      summary: 'Você pode jogar ou usar o projeto gratuitamente. Proibido redistribuir, vender ou modificar sem permissão expressa do autor.'
    },
    {
      code: 'MIT',
      name: 'MIT License (Código Aberto Permissivo)',
      summary: 'Livre para usar, copiar, modificar e distribuir, inclusive em projetos comerciais, mantendo o aviso de direitos autorais do criador.'
    },
    {
      code: 'CC_BY_4',
      name: 'Creative Commons Atribuição (CC BY 4.0)',
      summary: 'Permite compartilhar e adaptar livremente, inclusive comercialmente, desde que dê crédito claro ao criador original.'
    },
    {
      code: 'CC_BY_NC_4',
      name: 'Creative Commons Atribuição — Não Comercial (CC BY-NC 4.0)',
      summary: 'Permite compartilhar e adaptar apenas para fins não comerciais, citando o autor original.'
    },
    {
      code: 'CC_BY_SA_4',
      name: 'Creative Commons Atribuição — Compartilha Igual (CC BY-SA 4.0)',
      summary: 'Permite modificar e redistribuir com crédito, exigindo que obras derivadas usem a mesma licença.'
    }
  ],
  aiTools: [
    'ChatGPT / OpenAI', 'Claude / Anthropic', 'Gemini', 'GitHub Copilot',
    'Midjourney / Flux', 'Suno / Udio', 'Outra ferramenta de IA'
  ],
  aiAreas: [
    'Programação', 'Imagens', 'Sons', 'Animações', 'Roteiro / Textos', 'Outras partes'
  ],
  defaultTags: [
    { id: 1, slug: '2d', name: '2D', scope: 'all' },
    { id: 2, slug: '3d', name: '3D', scope: 'all' },
    { id: 3, slug: 'pixel-art', name: 'Pixel Art', scope: 'all' },
    { id: 4, slug: 'offline', name: 'Offline', scope: 'Jogos' },
    { id: 5, slug: 'multiplayer', name: 'Multiplayer', scope: 'Jogos' },
    { id: 6, slug: 'codigo-aberto', name: 'Código Aberto', scope: 'Projetos' },
    { id: 7, slug: 'brasileiro', name: 'Feito no Brasil', scope: 'all' },
    { id: 8, slug: 'leve', name: 'Leve / Baixo Requisito', scope: 'all' },
    { id: 9, slug: 'html5', name: 'Jogar no Navegador', scope: 'Jogos' },
    { id: 10, slug: 'android', name: 'Android APK', scope: 'all' }
  ]
};

function makeCoverSvgDataUrl(title, subtitle, c1, c2) {
  const safeTitle = String(title).slice(0, 28);
  const safeSub = String(subtitle).slice(0, 34);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="450" viewBox="0 0 800 450">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${c1}"/>
        <stop offset="100%" stop-color="${c2}"/>
      </linearGradient>
    </defs>
    <rect width="800" height="450" fill="url(#g)"/>
    <circle cx="670" cy="90" r="130" fill="#ffffff" fill-opacity="0.06"/>
    <circle cx="120" cy="390" r="160" fill="#a3e635" fill-opacity="0.08"/>
    <rect x="44" y="44" width="132" height="30" rx="15" fill="#0b0912" fill-opacity="0.65"/>
    <text x="110" y="64" fill="#a3e635" font-family="sans-serif" font-size="13" font-weight="bold" text-anchor="middle">TATUSTORE INDIE</text>
    <text x="44" y="230" fill="#ffffff" font-family="sans-serif" font-size="42" font-weight="800">${safeTitle}</text>
    <text x="44" y="272" fill="#e2e8f0" font-family="sans-serif" font-size="20" opacity="0.9">${safeSub}</text>
  </svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

const SAMPLE_HTML_GAME = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<style>
  body { margin:0; background:#0d0b14; color:#f5f3ff; font-family:sans-serif; display:flex; flex-direction:column; align-items:center; justify-content:center; height:100vh; user-select:none; }
  canvas { background:#18122b; border:2px solid #8b5cf6; border-radius:12px; max-width:95vw; max-height:72vh; touch-action:none; }
  .hud { margin-bottom:10px; display:flex; gap:18px; font-weight:bold; color:#a3e635; }
</style>
</head>
<body>
  <div class="hud"><span>Pontos: <b id="pts">0</b></span><span>Toque ou Espaço para Pular</span></div>
  <canvas id="c" width="600" height="320"></canvas>
<script>
const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');
const ptsEl = document.getElementById('pts');
let player = { x: 70, y: 240, vy: 0, w: 32, h: 32, grounded: true };
let obs = { x: 600, y: 252, w: 24, h: 28, speed: 5.5 };
let score = 0, alive = true;
function jump() {
  if (!alive) { score = 0; obs.x = 600; alive = true; return; }
  if (player.grounded) { player.vy = -11.5; player.grounded = false; }
}
window.addEventListener('keydown', e => { if (e.code === 'Space' || e.code === 'ArrowUp') { e.preventDefault(); jump(); } });
canvas.addEventListener('pointerdown', jump);
function loop() {
  ctx.clearRect(0,0,canvas.width,canvas.height);
  ctx.fillStyle = '#2a204a'; ctx.fillRect(0, 280, canvas.width, 40);
  if (alive) {
    player.vy += 0.58; player.y += player.vy;
    if (player.y >= 248) { player.y = 248; player.vy = 0; player.grounded = true; }
    obs.x -= obs.speed;
    if (obs.x < -obs.w) { obs.x = canvas.width + Math.random()*140; score++; ptsEl.textContent = score; obs.speed = Math.min(11, 5.5 + score*0.15); }
    if (player.x < obs.x + obs.w && player.x + player.w > obs.x && player.y < obs.y + obs.h && player.y + player.h > obs.y) alive = false;
  }
  ctx.fillStyle = '#a3e635'; ctx.fillRect(player.x, player.y, player.w, player.h);
  ctx.fillStyle = '#fb923c'; ctx.fillRect(obs.x, obs.y, obs.w, obs.h);
  if (!alive) {
    ctx.fillStyle = 'rgba(0,0,0,0.65)'; ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 24px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('Fim de Jogo! Pontos: ' + score, canvas.width/2, 145);
    ctx.font = '15px sans-serif'; ctx.fillStyle = '#a3e635';
    ctx.fillText('Toque ou aperte Espaço para jogar novamente', canvas.width/2, 180);
  }
  requestAnimationFrame(loop);
}
loop();
</script>
</body>
</html>`;

const INITIAL_STATE = {
  announcement: 'Bem-vindo à TatuStore! 100% gratuita, sem anúncios, com curadoria humana e execução segura de jogos HTML.',
  users: [
    { id: 'u-admin', username: 'dono_tatu', email: 'admin@tatustore.local', role: 'admin', status: 'active', warnings: 0, bio: 'Fundador e curador da TatuStore.' },
    { id: 'u-dev1', username: 'pixel_sertao', email: 'sertao@tatustore.local', role: 'user', status: 'active', warnings: 0, bio: 'Criador de jogos 2D e ferramentas leves.' },
    { id: 'u-dev2', username: 'node_oficina', email: 'oficina@tatustore.local', role: 'user', status: 'active', warnings: 0, bio: 'Scripts, utilitários e protótipos independentes.' }
  ],
  tags: TATUSTORE_CONFIG.defaultTags,
  genres: [
    ...TATUSTORE_CONFIG.genresByCategory.Jogos.map((name, i) => ({ id: i + 1, name, category: 'Jogos' })),
    ...TATUSTORE_CONFIG.genresByCategory.Projetos.map((name, i) => ({ id: 100 + i, name, category: 'Projetos' }))
  ],
  projects: [
    {
      id: 'proj-tatu-dash',
      authorId: 'u-dev1',
      authorName: 'pixel_sertao',
      title: 'Tatu Dash: Caatinga Run',
      category: 'Jogos',
      genre: 'Plataforma',
      tags: ['2d', 'pixel-art', 'brasileiro', 'html5', 'leve'],
      summary: 'Corra pelos caminhos iluminados do sertão desviando de obstáculos rápidos em partidas arcade diretas.',
      description: 'Tatu Dash é um jogo de ação rápida pensado para rodar liso tanto no navegador quanto no celular. Controle o salto no tempo certo, aumente sua pontuação e teste seus reflexos sem telas de carregamento demoradas.',
      coverUrl: makeCoverSvgDataUrl('Tatu Dash', 'Arcade de Reflexo • HTML5', '#4c1d95', '#0f172a'),
      screenshots: [
        makeCoverSvgDataUrl('Tatu Dash', 'Pista Principal • 60 FPS', '#5b21b6', '#1e1b4b'),
        makeCoverSvgDataUrl('Tatu Dash', 'Recordes & Velocidade Progressiva', '#7c2d12', '#18181b')
      ],
      youtubeUrl: '',
      engine: 'HTML/JavaScript',
      compatibility: 'Ambos',
      projectState: 'Demo disponível',
      licenseCode: 'CC_BY_4',
      visibility: 'Público',
      aiUsed: true,
      aiTool: 'Gemini',
      aiAreas: ['Programação'],
      aiNotes: 'Auxílio na estrutura de física do salto e ajustes responsivos.',
      moderationStatus: 'Aprovado',
      moderationReason: 'Aprovado na revisão inicial.',
      guidelinesConfirmed: true,
      featured: true,
      views: 420,
      downloads: 95,
      internalVersion: 1,
      fileType: 'HTML',
      fileName: 'tatu-dash.html',
      fileSizeBytes: 3400,
      htmlPayload: SAMPLE_HTML_GAME,
      createdAt: '2026-12-01',
      updatedAt: '2026-12-12'
    },
    {
      id: 'proj-grid-lab',
      authorId: 'u-dev2',
      authorName: 'node_oficina',
      title: 'TileAtlas Inspector 2D',
      category: 'Projetos',
      genre: 'Ferramentas',
      tags: ['2d', 'codigo-aberto', 'leve'],
      summary: 'Utilitário leve para inspecionar grades, espaçamentos e recortes de sprites 16x16 e 32x32 em projetos indie.',
      description: 'Ferramenta criada para desenvolvedores que trabalham com tilesets e precisam conferir alinhamento de células, margens e proporções antes de importar para engines como Godot, Unity ou HTML5.',
      coverUrl: makeCoverSvgDataUrl('TileAtlas Inspector', 'Ferramenta para Devs 2D', '#1e3a8a', '#111827'),
      screenshots: [
        makeCoverSvgDataUrl('TileAtlas Inspector', 'Grade Precisa 16x16 / 32x32', '#1d4ed8', '#090d16')
      ],
      youtubeUrl: '',
      engine: 'HTML/JavaScript',
      compatibility: 'PC',
      projectState: 'Totalmente concluído',
      licenseCode: 'MIT',
      visibility: 'Público',
      aiUsed: false,
      aiTool: '',
      aiAreas: [],
      aiNotes: '',
      moderationStatus: 'Aprovado',
      moderationReason: 'Aprovado.',
      guidelinesConfirmed: true,
      featured: true,
      views: 310,
      downloads: 148,
      internalVersion: 2,
      fileType: 'HTML',
      fileName: 'tile-inspector.html',
      fileSizeBytes: 2100,
      htmlPayload: `<!DOCTYPE html><html lang="pt-BR"><body style="margin:0;background:#111827;color:#f9fafb;font-family:sans-serif;padding:24px;"><h2 style="color:#a3e635">TileAtlas Inspector</h2><p>Tamanho do tile (px): <input id="sz" type="number" value="32" min="8" max="128" style="width:70px;color:#000"></p><div id="grid" style="display:grid;grid-template-columns:repeat(8,1fr);gap:4px;max-width:340px;margin-top:14px;"></div><script>const sz=document.getElementById('sz'),g=document.getElementById('grid');function draw(){g.innerHTML='';const v=sz.value||32;for(let i=0;i<32;i++){const d=document.createElement('div');d.style.cssText='aspect-ratio:1;background:#1f2937;border:1px solid #8b5cf6;display:grid;place-items:center;font-size:11px;';d.textContent=v+'px';g.appendChild(d);}}sz.oninput=draw;draw();</script></body></html>`,
      createdAt: '2026-11-20',
      updatedAt: '2026-12-10'
    },
    {
      id: 'proj-caverna-eco',
      authorId: 'u-dev1',
      authorName: 'pixel_sertao',
      title: 'Eco da Caverna Profunda',
      category: 'Jogos',
      genre: 'Aventura',
      tags: ['2d', 'offline', 'android', 'brasileiro'],
      summary: 'Explore galerias subterrâneas com lanterna limitada e descubra passagens secretas em uma jornada atmosférica.',
      description: 'Uma aventura focada em exploração, observação ambiental e gerenciamento de recursos simples. Disponível como pacote APK para Android.',
      coverUrl: makeCoverSvgDataUrl('Eco da Caverna', 'Aventura Subterrânea • APK', '#311042', '#09090b'),
      screenshots: [
        makeCoverSvgDataUrl('Eco da Caverna', 'Exploração com Visão Limitada', '#581c87', '#09090b')
      ],
      youtubeUrl: '',
      engine: 'Godot',
      compatibility: 'Mobile',
      projectState: 'Em desenvolvimento',
      licenseCode: 'ALL_RIGHTS_RESERVED',
      visibility: 'Público',
      aiUsed: false,
      aiTool: '',
      aiAreas: [],
      aiNotes: '',
      moderationStatus: 'Aprovado',
      moderationReason: 'Aprovado.',
      guidelinesConfirmed: true,
      featured: false,
      views: 265,
      downloads: 74,
      internalVersion: 1,
      fileType: 'APK',
      fileName: 'eco-caverna-demo.apk',
      fileSizeBytes: 18500000,
      htmlPayload: null,
      createdAt: '2026-12-05',
      updatedAt: '2026-12-08'
    }
  ],
  reviews: [
    {
      id: 'rev-1',
      projectId: 'proj-tatu-dash',
      userId: 'u-dev2',
      username: 'node_oficina',
      rating: 5,
      comment: 'Rodou na hora direto na página e os controles de toque responderam muito bem.',
      likes: 4,
      likedBy: [],
      authorReply: 'Valeu demais por testar! Vou deixar os obstáculos ainda mais variados na próxima etapa.',
      authorRepliedAt: '2026-12-13',
      createdAt: '2026-12-12'
    }
  ],
  library: {
    'u-admin': { favorites: ['proj-tatu-dash'], downloaded: [], following: ['u-dev1'] },
    'u-dev1': { favorites: [], downloaded: [], following: [] },
    'u-dev2': { favorites: ['proj-tatu-dash'], downloaded: ['proj-tatu-dash'], following: ['u-dev1'] }
  },
  notifications: [
    {
      id: 'n-1',
      userId: 'ALL',
      type: 'announcement',
      title: 'TatuStore no ar!',
      body: 'Publique seus Jogos e Projetos gratuitos, teste jogos HTML no sandbox e acompanhe tudo pela plataforma.',
      projectId: 'proj-tatu-dash',
      read: false,
      createdAt: '2026-12-14'
    }
  ],
  reports: [
    {
      id: 'rep-1',
      trackingCode: 'TATU-9041',
      reporterId: 'u-dev2',
      reporterName: 'node_oficina',
      targetType: 'project',
      targetId: 'proj-tatu-dash',
      category: 'Violação de Diretrizes',
      explanation: 'Teste de protocolo de denúncia para verificar o fluxo de acompanhamento.',
      evidenceUrl: '',
      status: 'Em análise',
      adminResponse: 'Denúncia recebida e em verificação pela equipe.',
      createdAt: '2026-12-14'
    }
  ],
  tickets: [
    {
      id: 'tck-1',
      userId: 'u-dev1',
      username: 'pixel_sertao',
      subject: 'Dúvida sobre atualização de arquivo',
      message: 'Ao enviar uma nova versão, o arquivo anterior fica seguro até a revisão terminar?',
      status: 'Respondido',
      adminReply: 'Sim! A versão anterior permanece ativa até a nova atualização ser validada.',
      createdAt: '2026-12-13'
    }
  ],
  adminLogs: [
    {
      id: 'log-1',
      adminName: 'dono_tatu',
      action: 'APROVAR_PROJETO',
      targetType: 'project',
      targetId: 'proj-tatu-dash',
      details: 'Aprovado após verificação das diretrizes.',
      createdAt: '2026-12-12'
    }
  ],
  guidelinesText: `1. Respeito e convivência: Proibido conteúdo sexual explícito, discurso de ódio, racismo, discriminação, assédio ou excesso de linguagem ofensiva.
2. Direitos autorais e autenticidade: Proibido plágio, roubo de projetos, uso indevido de materiais protegidos ou falsificação de informações.
3. Segurança e links: Proibido malware, fraudes, golpes, divulgação indevida de dados pessoais, tentativas de acesso não autorizado e uso de encurtadores de link.
4. Transparência: Declare com honestidade o uso de inteligência artificial quando aplicável e cumpra as regras de cada licença.
5. Moderação e contestação: A administração pode recusar, solicitar alterações, suspender ou remover conteúdos e contas que violem estas regras. Caso discorde de uma decisão, utilize o Suporte Direto com o identificador do item para solicitar revisão.`
};
