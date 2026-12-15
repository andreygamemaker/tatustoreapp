-- TatuStore Cloudflare D1 Schema (SQLite)
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  username TEXT UNIQUE NOT NULL COLLATE NOCASE,
  email TEXT UNIQUE NOT NULL COLLATE NOCASE,
  password_hash TEXT,
  google_sub TEXT UNIQUE,
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'warned', 'suspended', 'banned')),
  warnings_count INTEGER NOT NULL DEFAULT 0,
  bio TEXT DEFAULT '',
  accepted_terms_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS tags (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT UNIQUE NOT NULL,
  name TEXT UNIQUE NOT NULL,
  category_scope TEXT NOT NULL DEFAULT 'all' CHECK (category_scope IN ('all', 'Jogos', 'Projetos')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS genres (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT UNIQUE NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('Jogos', 'Projetos'))
);

CREATE TABLE IF NOT EXISTS projects (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  author_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('Jogos', 'Projetos')),
  genre TEXT NOT NULL,
  summary TEXT NOT NULL CHECK (length(summary) <= 300),
  description TEXT NOT NULL,
  cover_url TEXT NOT NULL,
  screenshots_json TEXT NOT NULL DEFAULT '[]',
  youtube_id TEXT,
  engine TEXT NOT NULL,
  compatibility TEXT NOT NULL CHECK (compatibility IN ('PC', 'Mobile', 'Ambos')),
  project_state TEXT NOT NULL,
  license_code TEXT NOT NULL,
  visibility TEXT NOT NULL DEFAULT 'Público' CHECK (visibility IN ('Público', 'Privado')),
  ai_used INTEGER NOT NULL DEFAULT 0,
  ai_tool TEXT,
  ai_areas_json TEXT DEFAULT '[]',
  ai_notes TEXT,
  moderation_status TEXT NOT NULL DEFAULT 'Na fila' CHECK (
    moderation_status IN (
      'Rascunho', 'Na fila', 'Em revisão', 'Aprovado', 'Recusado',
      'Necessita de alterações', 'Suspenso', 'Removido', 'Atualização em análise'
    )
  ),
  moderation_reason TEXT,
  guidelines_confirmed INTEGER NOT NULL DEFAULT 0,
  is_featured INTEGER NOT NULL DEFAULT 0,
  views_count INTEGER NOT NULL DEFAULT 0,
  downloads_count INTEGER NOT NULL DEFAULT 0,
  rating_avg REAL NOT NULL DEFAULT 0,
  rating_count INTEGER NOT NULL DEFAULT 0,
  active_file_key TEXT,
  active_file_type TEXT CHECK (active_file_type IN ('HTML', 'APK', NULL)),
  active_file_size INTEGER DEFAULT 0,
  pending_file_key TEXT,
  pending_file_type TEXT CHECK (pending_file_type IN ('HTML', 'APK', NULL)),
  pending_file_size INTEGER DEFAULT 0,
  internal_version_seq INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS project_tags (
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  tag_id INTEGER NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
  PRIMARY KEY (project_id, tag_id)
);

CREATE TABLE IF NOT EXISTS reviews (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT NOT NULL,
  helpful_count INTEGER NOT NULL DEFAULT 0,
  author_reply TEXT,
  author_replied_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (project_id, user_id)
);

CREATE TABLE IF NOT EXISTS review_helpful (
  review_id TEXT NOT NULL REFERENCES reviews(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  PRIMARY KEY (review_id, user_id)
);

CREATE TABLE IF NOT EXISTS library_items (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  is_favorite INTEGER NOT NULL DEFAULT 0,
  is_downloaded INTEGER NOT NULL DEFAULT 0,
  is_following INTEGER NOT NULL DEFAULT 0,
  last_seen_version INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (user_id, project_id)
);

CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY,
  user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  project_id TEXT REFERENCES projects(id) ON DELETE SET NULL,
  is_read INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS reports (
  id TEXT PRIMARY KEY,
  tracking_code TEXT UNIQUE NOT NULL,
  reporter_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  target_type TEXT NOT NULL CHECK (target_type IN ('project', 'review', 'user')),
  target_id TEXT NOT NULL,
  category TEXT NOT NULL,
  explanation TEXT NOT NULL,
  evidence_url TEXT,
  status TEXT NOT NULL DEFAULT 'Aberta' CHECK (status IN ('Aberta', 'Em análise', 'Resolvida', 'Arquivada')),
  admin_response TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS support_tickets (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Aberto' CHECK (status IN ('Aberto', 'Respondido', 'Fechado')),
  admin_reply TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS admin_logs (
  id TEXT PRIMARY KEY,
  admin_id TEXT NOT NULL REFERENCES users(id),
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT NOT NULL,
  details TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS site_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

INSERT OR IGNORE INTO site_settings (key, value) VALUES
  ('guidelines_text', 'Diretrizes oficiais da TatuStore: respeito mútuo, autoria comprovada, zero conteúdo sexual, zero encurtadores de link, zero malware.'),
  ('maintenance_mode', 'false'),
  ('max_upload_mb', '500');

INSERT OR IGNORE INTO genres (name, category) VALUES
  ('Ação', 'Jogos'), ('Plataforma', 'Jogos'), ('Terror', 'Jogos'), ('RPG', 'Jogos'),
  ('Puzzle', 'Jogos'), ('Aventura', 'Jogos'), ('Simulação', 'Jogos'), ('Estratégia', 'Jogos'),
  ('Ferramentas', 'Projetos'), ('Engines & Scripts', 'Projetos'), ('Assets & Arte', 'Projetos'), ('Utilitários', 'Projetos');

INSERT OR IGNORE INTO tags (slug, name, category_scope) VALUES
  ('2d', '2D', 'all'), ('3d', '3D', 'all'), ('pixel-art', 'Pixel Art', 'all'),
  ('offline', 'Offline', 'Jogos'), ('multiplayer', 'Multiplayer', 'Jogos'),
  ('codigo-aberto', 'Código Aberto', 'Projetos'), ('brasileiro', 'Feito no Brasil', 'all'),
  ('leve', 'Leve / Baixo Requisito', 'all'), ('html5', 'Jogar no Navegador', 'Jogos'), ('android', 'Android APK', 'all');
