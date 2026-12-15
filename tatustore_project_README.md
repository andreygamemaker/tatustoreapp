# TatuStore — Plataforma Gratuita de Jogos e Projetos Independentes

## Como publicar gratuitamente pelo celular (Cloudflare Pages + D1 + R2)

1. Suba os arquivos deste projeto para um repositório no **GitHub**.
2. No painel do **Cloudflare**, crie:
   - Um banco **D1** chamado `tatustore-db` e execute `migrations/0001_init.sql`.
   - Um bucket **R2** chamado `tatustore-files`.
   - Um projeto **Pages** conectado ao seu repositório do GitHub, configurando os bindings `DB` (D1) e `BUCKET` (R2) e atualizando o `database_id` no `wrangler.toml`.
3. O primeiro usuário que criar conta no banco em produção recebe automaticamente o papel de `admin`.
