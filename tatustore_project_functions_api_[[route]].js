// Cloudflare Pages Functions API (/api/*) - TatuStore Backend
// Conecta Cloudflare Pages + D1 (SQLite) + R2 (Arquivos até 500MB)

const MAX_UPLOAD_BYTES = 500 * 1024 * 1024; // 500 MB rígido

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      ...headers
    }
  });
}

async function hashPassword(password, saltHex = null) {
  const enc = new TextEncoder();
  const salt = saltHex
    ? new Uint8Array(saltHex.match(/.{1,2}/g).map(b => parseInt(b, 16)))
    : crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations: 100000, hash: 'SHA-256' },
    key,
    256
  );
  const hashArr = Array.from(new Uint8Array(bits)).map(b => b.toString(16).padStart(2, '0')).join('');
  const saltOut = Array.from(salt).map(b => b.toString(16).padStart(2, '0')).join('');
  return `${saltOut}:${hashArr}`;
}

async function verifyPassword(password, stored) {
  if (!stored || !stored.includes(':')) return false;
  const [saltHex] = stored.split(':');
  const candidate = await hashPassword(password, saltHex);
  return candidate === stored;
}

async function getAuthUser(request, env) {
  const authHeader = request.headers.get('Authorization') || '';
  const token = authHeader.replace(/^Bearer\s+/i, '').trim();
  if (!token || !env.DB) return null;
  const row = await env.DB.prepare(
    `SELECT u.id, u.username, u.email, u.role, u.status, u.warnings_count, u.bio, u.created_at
     FROM sessions s JOIN users u ON s.user_id = u.id
     WHERE s.token = ? AND s.expires_at > datetime('now')`
  ).bind(token).first();
  if (!row || row.status === 'banned') return null;
  return row;
}

function validateMagicBytes(buffer, declaredType) {
  const bytes = new Uint8Array(buffer.slice(0, 64));
  if (declaredType === 'APK') {
    // APK é um arquivo ZIP: assinatura PK (0x50 0x4B 0x03 0x04)
    return bytes[0] === 0x50 && bytes[1] === 0x4B && (bytes[2] === 0x03 || bytes[2] === 0x05);
  }
  if (declaredType === 'HTML') {
    // HTML pode ser arquivo .html ou pacote .zip contendo index.html
    const isZip = bytes[0] === 0x50 && bytes[1] === 0x4B;
    const headText = new TextDecoder().decode(bytes).trim().toLowerCase();
    const isHtml = headText.startsWith('<!doctype') || headText.startsWith('<html') || headText.includes('<script') || headText.includes('<body');
    return isZip || isHtml;
  }
  return false;
}

export async function onRequest(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const path = url.pathname.replace(/^\/api/, '');
  const method = request.method.toUpperCase();

  try {
    // 1. AUTENTICAÇÃO: CADASTRO
    if (path === '/auth/register' && method === 'POST') {
      const { username, email, password, acceptedTerms } = await request.json();
      if (!acceptedTerms) return json({ error: 'Você precisa concordar com as Diretrizes e Termos.' }, 400);
      if (!username || !/^[a-zA-Z0-9_]{3,20}$/.test(username)) {
        return json({ error: 'Nome de usuário deve ter 3-20 caracteres (letras, números ou _).' }, 400);
      }
      if (!email || !email.includes('@')) return json({ error: 'E-mail inválido.' }, 400);
      if (!password || password.length < 8) return json({ error: 'A senha precisa ter no mínimo 8 caracteres.' }, 400);

      const exists = await env.DB.prepare(
        'SELECT id FROM users WHERE username = ? OR email = ?'
      ).bind(username, email).first();
      if (exists) return json({ error: 'Nome de usuário ou e-mail já está em uso.' }, 409);

      const id = crypto.randomUUID();
      const passwordHash = await hashPassword(password);
      // O primeiro usuário cadastrado no banco assume papel de admin fundador automaticamente
      const countRow = await env.DB.prepare('SELECT COUNT(*) as total FROM users').first();
      const role = (countRow?.total || 0) === 0 ? 'admin' : 'user';

      await env.DB.prepare(
        `INSERT INTO users (id, username, email, password_hash, role, accepted_terms_at)
         VALUES (?, ?, ?, ?, ?, datetime('now'))`
      ).bind(id, username, email, passwordHash, role).run();

      const token = crypto.randomUUID() + '-' + crypto.randomUUID();
      await env.DB.prepare(
        `INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, datetime('now', '+30 days'))`
      ).bind(token, id).run();

      return json({ token, user: { id, username, role, status: 'active' } }, 201);
    }

    // 2. AUTENTICAÇÃO: LOGIN
    if (path === '/auth/login' && method === 'POST') {
      const { login, password } = await request.json();
      const user = await env.DB.prepare(
        'SELECT * FROM users WHERE username = ? OR email = ?'
      ).bind(login || '', login || '').first();
      if (!user || !(await verifyPassword(password || '', user.password_hash))) {
        return json({ error: 'Credenciais inválidas.' }, 401);
      }
      if (user.status === 'banned') return json({ error: 'Esta conta foi banida por violar as diretrizes.' }, 403);

      const token = crypto.randomUUID() + '-' + crypto.randomUUID();
      await env.DB.prepare(
        `INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, datetime('now', '+30 days'))`
      ).bind(token, user.id).run();

      return json({
        token,
        user: { id: user.id, username: user.username, role: user.role, status: user.status }
      });
    }

    // 3. UPLOAD SEGURO PARA CLOUDFLARE R2 (HTML ou APK até 500MB)
    if (path === '/projects/upload' && method === 'POST') {
      const user = await getAuthUser(request, env);
      if (!user) return json({ error: 'Autenticação necessária.' }, 401);
      if (user.status === 'suspended') return json({ error: 'Conta suspensa temporariamente.' }, 403);

      const formData = await request.formData();
      const file = formData.get('file');
      const fileType = formData.get('fileType'); // 'HTML' ou 'APK'
      const projectId = formData.get('projectId');

      if (!file || typeof file === 'string') return json({ error: 'Arquivo ausente.' }, 400);
      if (!['HTML', 'APK'].includes(fileType)) return json({ error: 'Apenas arquivos HTML ou APK são aceitos.' }, 400);
      if (file.size > MAX_UPLOAD_BYTES) return json({ error: 'Arquivo excede o limite de 500 MB.' }, 413);

      const headBuffer = await file.slice(0, 128).arrayBuffer();
      if (!validateMagicBytes(headBuffer, fileType)) {
        return json({ error: 'Assinatura do arquivo inválida ou potencialmente perigosa.' }, 400);
      }

      const ext = fileType === 'APK' ? 'apk' : (file.name.endsWith('.zip') ? 'zip' : 'html');
      const objectKey = `projects/${user.id}/${projectId}/${Date.now()}.${ext}`;

      await env.BUCKET.put(objectKey, file.stream(), {
        httpMetadata: {
          contentType: fileType === 'APK' ? 'application/vnd.android.package-archive' : 'text/html; charset=utf-8',
          contentDisposition: fileType === 'APK' ? `attachment; filename="${projectId}.apk"` : 'inline'
        },
        customMetadata: { uploaderId: user.id, fileType }
      });

      return json({ objectKey, fileType, size: file.size });
    }

    // 4. EXECUÇÃO ISOLADA DE JOGO HTML (SANDBOX STRICT CSP)
    if (path.startsWith('/play/') && method === 'GET') {
      const projectId = path.replace('/play/', '');
      const project = await env.DB.prepare(
        `SELECT active_file_key, active_file_type, moderation_status FROM projects WHERE id = ?`
      ).bind(projectId).first();
      if (!project || project.moderation_status !== 'Aprovado' || project.active_file_type !== 'HTML') {
        return new Response('Jogo HTML não disponível.', { status: 404 });
      }
      const obj = await env.BUCKET.get(project.active_file_key);
      if (!obj) return new Response('Arquivo não encontrado no storage.', { status: 404 });

      return new Response(obj.body, {
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'Content-Security-Policy': "default-src 'self' 'unsafe-inline' 'unsafe-eval' data: blob:; connect-src 'none'; frame-ancestors 'self';",
          'X-Content-Type-Options': 'nosniff',
          'Referrer-Policy': 'no-referrer'
        }
      });
    }

    // 5. DOWNLOAD SEGURO DE APK
    if (path.startsWith('/download/') && method === 'GET') {
      const user = await getAuthUser(request, env);
      if (!user) return json({ error: 'Faça login para baixar.' }, 401);
      const projectId = path.replace('/download/', '');
      const project = await env.DB.prepare(
        `SELECT slug, active_file_key, active_file_type, moderation_status FROM projects WHERE id = ?`
      ).bind(projectId).first();
      if (!project || project.moderation_status !== 'Aprovado' || !project.active_file_key) {
        return json({ error: 'Arquivo indisponível.' }, 404);
      }

      const obj = await env.BUCKET.get(project.active_file_key);
      if (!obj) return json({ error: 'Arquivo não encontrado.' }, 404);

      await env.DB.prepare('UPDATE projects SET downloads_count = downloads_count + 1 WHERE id = ?').bind(projectId).run();
      await env.DB.prepare(
        `INSERT INTO library_items (user_id, project_id, is_downloaded) VALUES (?, ?, 1)
         ON CONFLICT(user_id, project_id) DO UPDATE SET is_downloaded = 1, updated_at = datetime('now')`
      ).bind(user.id, projectId).run();

      const ext = project.active_file_type === 'APK' ? 'apk' : 'html';
      return new Response(obj.body, {
        headers: {
          'Content-Type': 'application/octet-stream',
          'Content-Disposition': `attachment; filename="${project.slug}-tatustore.${ext}"`,
          'X-Content-Type-Options': 'nosniff'
        }
      });
    }

    // 6. PAINEL ADMINISTRATIVO (VERIFICAÇÃO DE PERMISSÃO NO BACKEND)
    if (path.startsWith('/admin/')) {
      const admin = await getAuthUser(request, env);
      if (!admin || admin.role !== 'admin') {
        return json({ error: 'Acesso negado. Privilégios de administrador exigidos no servidor.' }, 403);
      }
      if (path === '/admin/moderate-project' && method === 'POST') {
        const { projectId, status, reason } = await request.json();
        await env.DB.prepare(
          `UPDATE projects SET moderation_status = ?, moderation_reason = ?, updated_at = datetime('now') WHERE id = ?`
        ).bind(status, reason || null, projectId).run();
        await env.DB.prepare(
          `INSERT INTO admin_logs (id, admin_id, action, target_type, target_id, details)
           VALUES (?, ?, ?, 'project', ?, ?)`
        ).bind(crypto.randomUUID(), admin.id, `MODERATION_${status}`, projectId, reason || '').run();
        return json({ ok: true });
      }
    }

    return json({ error: 'Rota não encontrada.' }, 404);
  } catch (err) {
    return json({ error: 'Erro interno no servidor.', detail: err.message }, 500);
  }
}
