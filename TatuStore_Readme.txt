🦔 TatuStore

Sua próxima aventura começa aqui!

A TatuStore é uma plataforma gratuita para descobrir, compartilhar e publicar jogos e projetos independentes. Desenvolvida com foco em dispositivos Android, ela busca dar espaço para desenvolvedores independentes, criadores iniciantes e entusiastas de jogos.

Nossa proposta é simples: tornar a distribuição de projetos mais acessível, sem cobrar dos criadores ou dos jogadores.

100% gratuita. Sem anúncios. Sem mensalidades. Feita para a comunidade.

---

📌 Índice

- "Sobre o projeto" (#-sobre-o-projeto)
- "Principais recursos" (#-principais-recursos)
- "Explorando a loja" (#-explorando-a-loja)
- "Publicação de projetos" (#-publicação-de-projetos)
- "Contas e perfis" (#-contas-e-perfis)
- "Moderação e segurança" (#-moderação-e-segurança)
- "Sistema de armazenamento" (#-sistema-de-armazenamento)
- "Tecnologias utilizadas" (#-tecnologias-utilizadas)
- "Como executar o projeto" (#-como-executar-o-projeto)
- "Configuração do backend" (#-configuração-do-backend)
- "Estrutura do projeto" (#-estrutura-do-projeto)
- "Limitações conhecidas" (#-limitações-conhecidas)
- "Contribuição" (#-contribuição)
- "Licença" (#-licença)

---

🎮 Sobre o projeto

A TatuStore nasceu com o objetivo de criar um espaço onde qualquer pessoa possa compartilhar seus próprios projetos, independentemente da experiência ou da ferramenta utilizada para desenvolvê-los.

A plataforma não é limitada a jogos tradicionais. Também permite compartilhar experiências interativas, protótipos, aplicações e outros projetos independentes.

Nossa filosofia

- Gratuidade: nenhuma cobrança para publicar ou baixar projetos.
- Acessibilidade: interface pensada principalmente para celulares Android.
- Liberdade criativa: espaço para projetos desenvolvidos em diferentes engines e ferramentas.
- Comunidade: incentivo à descoberta de novos criadores.
- Transparência: informações sobre compatibilidade, classificação indicativa e utilização de inteligência artificial.

---

✨ Principais recursos

🏠 Página inicial

- Seção de projetos em destaque.
- Projetos populares.
- Publicações mais recentes.
- Projetos atualizados recentemente.
- Carregamento com animação de esqueleto.
- Estados vazios personalizados.

🔎 Explorar

- Navegação por categorias.
- Sistema de filtros por tags.
- Filtros organizados por grupos.
- Opção de procurar projetos por qualquer uma das tags selecionadas ou por todas elas.
- Identificação visual de plataforma, dimensão e estilo.

📦 Publicação de projetos

- Envio de arquivos APK e HTML.
- Upload direto para o armazenamento externo.
- Barra de progresso com acompanhamento real.
- Detecção automática da engine quando possível.
- Descrição curta e resumo.
- Seleção de categorias e tags.
- Classificação indicativa.
- Declaração de utilização de inteligência artificial.
- Verificação automática de compatibilidade.
- Link opcional de gameplay no YouTube.
- Opções de visibilidade pública ou privada.

👤 Perfil

- Cadastro e login por e-mail e senha.
- Recuperação de senha.
- Visualização dos próprios projetos.
- Histórico de envios.
- Edição de projetos.
- Estatísticas de visualizações e downloads.
- Gerenciamento de avisos.
- Acesso às informações legais.

🛡️ Moderação

- Aprovação e recusa de projetos.
- Justificativa para recusas.
- Gerenciamento de denúncias.
- Análise de atualizações.
- Controle de projetos em destaque.
- Envio de avisos individuais ou gerais.
- Comunicação direta com os criadores.

---

🔎 Explorando a loja

A TatuStore utiliza um sistema de classificação para facilitar a descoberta de projetos.

Categorias

Cada projeto pode possuir de 1 a 3 categorias, sendo a primeira considerada a principal.

Tags

A plataforma conta com aproximadamente 199 tags fixas, organizadas em 11 grupos.

Entre eles:

- Plataforma.
- Dimensão.
- Câmera.
- Estilo visual.
- Modo de jogo.
- Controles.
- Clima.
- Jogabilidade.
- Extras.
- Subgênero.
- Tema.

O sistema evita tags personalizadas desorganizadas e mantém uma classificação padronizada.

Os criadores precisam selecionar as tags obrigatórias de plataforma e dimensão, além de respeitar os limites definidos pelo sistema.

---

📤 Publicação de projetos

A publicação foi desenvolvida para permitir que criadores compartilhem seus trabalhos diretamente pelo aplicativo.

Formatos aceitos

Formato| Descrição
APK| Aplicativos e jogos Android instaláveis.
HTML| Jogos e experiências executados pelo navegador.

Engines e ferramentas

A TatuStore contempla projetos desenvolvidos com diferentes ferramentas, incluindo:

- Godot
- GDevelop
- Max2D
- Sobixel
- Pocket Code
- NewCatroid
- Love2D
- Yop2D
- Builda
- It's Magic
- Construct
- HTML sem engine
- Outras ferramentas compatíveis

Informações da publicação

Cada projeto pode apresentar:

- Nome.
- Descrição curta.
- Resumo.
- Engine utilizada.
- Categorias.
- Tags.
- Formato do arquivo.
- Classificação indicativa.
- Compatibilidade.
- Informações sobre utilização de IA.
- Link opcional de gameplay.

Visibilidade

Existem duas modalidades:

Privado

- Visível somente para o criador dentro da sua área de envios.
- Não aparece nas pesquisas ou na loja.
- Não passa pelo processo de moderação.
- Permite testar a página e o arquivo antes da publicação pública.

Público

- Enviado para análise da moderação.
- Após aprovação, aparece na loja.
- Pode ser encontrado pelas categorias, tags e pesquisas.

O controle de visibilidade é realizado pelo servidor, utilizando políticas de segurança e funções específicas.

«Importante: os arquivos privados utilizam um bucket público com nomes aleatórios. Isso significa que alguém que possua o link direto poderá acessar o arquivo. Portanto, a visibilidade privada não deve ser considerada um mecanismo de proteção para arquivos confidenciais.»

---

👤 Contas e perfis

O sistema de autenticação utiliza o Supabase Auth.

Recursos disponíveis

- Cadastro com e-mail e senha.
- Login.
- Recuperação de senha.
- Opção de mostrar ou ocultar senha.
- Encerramento de sessão.
- Renovação automática da sessão.
- Armazenamento da sessão no espaço privado do aplicativo.

Para publicar projetos, é necessário estar autenticado.

Para explorar, baixar e utilizar os projetos, não é necessário possuir uma conta.

Login com Google

A integração com autenticação por Google possui uma implementação inicial para troca de ID Token por sessão.

Ainda depende da configuração OAuth no Google Cloud, da ativação do provedor no Supabase e de um plugin Android de Google Sign-In.

---

🛡️ Moderação e segurança

A TatuStore possui um sistema de moderação para manter a organização e a segurança da plataforma.

Verificação automática

Antes da publicação, os arquivos passam por verificações estruturais.

APK:

- Estrutura do pacote.
- Manifesto Android.
- Assinatura.
- Arquivos internos.
- Compatibilidade estrutural.
- Detecção da engine quando possível.

HTML:

- Estrutura da página.
- Configuração de viewport.
- Referências a arquivos externos.
- Dependências de CDN.
- Referências HTTP.

A verificação pode classificar o arquivo como aprovado, aprovado com avisos ou não aprovado.

Essa análise não garante que o projeto será executado corretamente. A moderação continua responsável pelos testes finais.

Classificação indicativa

O sistema contempla as seguintes faixas:

- Livre.
- 10 anos.
- 12 anos.
- 14 anos.
- 16 anos.
- 18 anos.

Os criadores também informam a presença de conteúdos como violência, sangue, medo, linguagem, drogas, sexo/nudez, jogos de azar e interação online.

A classificação sugerida pelo aplicativo é uma estimativa automatizada, não substituindo uma avaliação oficial.

Denúncias

Os usuários podem denunciar projetos utilizando motivos predefinidos e uma descrição opcional.

A equipe de moderação pode:

- Analisar denúncias.
- Retirar projetos da loja.
- Entrar em contato com os responsáveis.
- Resolver denúncias.

Comunicação

O sistema permite enviar mensagens diretamente aos criadores, incluindo solicitações de informações, avisos de problemas e notificações sobre decisões da moderação.

---

☁️ Sistema de armazenamento

A TatuStore utiliza uma arquitetura integrada entre Supabase e Filebase.

Supabase

Responsável por:

- Banco de dados.
- Autenticação.
- Políticas de acesso.
- Gerenciamento de usuários.
- Publicações e metadados.
- Moderação.
- Denúncias.
- Estatísticas.
- Funções de backend.

Filebase

Responsável pelo armazenamento dos arquivos enviados pelos criadores.

Os arquivos APK e HTML são enviados diretamente ao Filebase, utilizando assinaturas temporárias geradas pelo backend.

O aplicativo não recebe nem armazena as credenciais secretas do Filebase.

Limites do armazenamento

Recurso| Limite informado
Armazenamento gratuito Filebase| 5 GB
Download gratuito mensal| 5 GB
Tamanho máximo por arquivo| 250 MB
Tamanho dos blocos de upload| 8 MB

O aplicativo também apresenta estimativas de consumo de armazenamento e transferência, com alertas quando o uso se aproxima do limite.

«Os limites são referentes ao plano gratuito informado do Filebase e podem sofrer alterações pelo provedor. O uso acima da franquia pode restringir operações, exigindo atenção ao crescimento da plataforma.»

Segurança das credenciais

As credenciais privadas do Filebase ficam exclusivamente nos Secrets das Supabase Edge Functions.

Nunca coloque chaves secretas em:

- Scripts do Godot.
- Arquivos públicos do GitHub.
- APKs distribuídos.
- Arquivos de configuração enviados aos usuários.

---

🧰 Tecnologias utilizadas

Tecnologia| Finalidade
Godot Engine 4.3+| Desenvolvimento do aplicativo
GDScript| Programação e lógica
Supabase| Backend e banco de dados
PostgreSQL| Banco de dados relacional
Supabase Auth| Autenticação
Supabase Edge Functions| Processamento no servidor
Filebase| Armazenamento de arquivos
SQL| Estrutura e políticas do banco
Python| Ferramentas auxiliares de desenvolvimento

Configurações do aplicativo

- Orientação: retrato.
- Resolução-base: 720 × 1280.
- Renderizador: Compatibility.
- Plataforma principal: Android.
- Interface adaptada para dispositivos móveis.

---

🚀 Como executar o projeto

Requisitos

- Godot Engine 4.3 ou superior.
- Templates de exportação do Godot.
- JDK compatível com a versão de exportação.
- Android SDK para compilar APK.
- Projeto Supabase configurado.

Executar no computador

1. Clone este repositório:
   
   git clone https://github.com/andreygamemaker/tatustore.git

2. Abra o projeto no Godot.

3. Aguarde a importação dos arquivos.

4. Pressione F5 para executar.

Sem a configuração do backend, a loja abre vazia, exibindo a mensagem:

"Não tem nada por aqui."

Não existem jogos de demonstração inseridos automaticamente.

Exportar para Android

1. Instale os templates de exportação.
2. Configure o ambiente Android.
3. Crie um preset de exportação Android.
4. Confira as permissões necessárias, especialmente Internet.
5. Exporte o APK.

---

⚙️ Configuração do backend

A TatuStore utiliza o Supabase como backend principal.

1. Configurar o banco de dados

No painel do Supabase:

1. Acesse SQL Editor.
2. Abra "supabase/schema.sql" no repositório.
3. Copie o conteúdo completo.
4. Cole no editor.
5. Execute o SQL.

O schema foi desenvolvido para permitir reexecução, atualizando ou criando os recursos necessários.

Caso ocorram problemas com o tamanho do SQL, utilize as partes disponíveis em "supabase/partes/", respeitando esta ordem:

1. "schema_1_tabelas"
2. "schema_2_storage"
3. "schema_3_moderacao"
4. "schema_4_regras"
5. "schema_5_permissoes"

2. Configurar autenticação

No Supabase:

- Acesse Authentication → Providers.
- Ative Email.
- Configure a confirmação de e-mail.
- Configure o Site URL em Authentication → URL Configuration.

Para testes, a confirmação de e-mail pode ser desativada temporariamente.

Em produção, recomenda-se mantê-la ativada.

3. Configurar o Filebase

1. Crie um bucket no Filebase.
2. Configure o acesso público necessário para distribuição dos arquivos.
3. Gere as credenciais de acesso.
4. Configure a tabela "uploads" executando o schema.
5. Implante a Edge Function "filebase-sign".
6. Configure os seguintes Secrets:

Secret| Descrição
"FILEBASE_KEY"| Chave de acesso
"FILEBASE_SECRET"| Chave secreta
"FILEBASE_BUCKET"| Nome do bucket
"FILEBASE_PUBLIC_BASE"| Opcional: endereço público personalizado

A função pode ser implantada pela CLI:

supabase functions deploy filebase-sign

4. Configurar administrador

Depois de criar uma conta no aplicativo, execute no SQL Editor:

insert into public.admins (user_id)
select id
from auth.users
where email = 'SEU@EMAIL';

Substitua o endereço pelo e-mail da conta que receberá permissões administrativas.

5. Testar a conexão

Na tela de publicação, utilize a opção Testar conexão e envio.

Ela verifica:

- Comunicação com o servidor.
- Estrutura do banco.
- Autenticação.
- Sessão.
- Permissões.
- Conexão com o armazenamento.
- Funcionamento do envio.

O aplicativo apresenta os problemas encontrados para facilitar a configuração.

---

📂 Estrutura do projeto

A organização principal do repositório segue esta estrutura:

TatuStore/
│
├── assets/
│   └── fonts/
│
├── scripts/
│   ├── store.gd
│   ├── legal.gd
│   ├── tags.gd
│   ├── ratings.gd
│   └── file_check.gd
│
├── supabase/
│   ├── schema.sql
│   ├── functions/
│   │   └── filebase-sign/
│   └── partes/
│       ├── schema_1_tabelas
│       ├── schema_2_storage
│       ├── schema_3_moderacao
│       ├── schema_4_regras
│       └── schema_5_permissoes
│
├── tools/
│   ├── sync_tags.py
│   └── split_schema.py
│
└── project.godot

Estrutura ilustrativa dos principais diretórios. A organização exata pode variar conforme a versão do projeto.

---

🔧 Ferramentas auxiliares

O projeto possui ferramentas para facilitar a manutenção do banco e das classificações.

Sincronizar categorias e tags

python3 tools/sync_tags.py

Verificar se o schema está sincronizado:

python3 tools/sync_tags.py --check

Dividir o schema SQL

python3 tools/split_schema.py

Essas ferramentas ajudam a manter a estrutura do banco consistente com as definições utilizadas pelo aplicativo.

---

⚠️ Limitações conhecidas

Alguns recursos ainda possuem limitações técnicas ou dependem de integrações adicionais.

- A instalação de APKs diretamente dentro do aplicativo depende de uma integração Android com PackageInstaller.
- O login com Google depende da configuração OAuth e do plugin Android.
- A verificação automática de arquivos não garante a execução correta de um projeto.
- Projetos HTML podem depender de arquivos externos e serviços de terceiros.
- A contagem de visualizações e downloads utiliza identificadores anônimos por aparelho e não é totalmente resistente a fraudes.
- O armazenamento e a transferência do Filebase estão sujeitos às franquias do plano gratuito.
- O seletor de arquivos e a exportação precisam ser testados nas diferentes versões e dispositivos Android.

---

🤝 Contribuição

A TatuStore é um projeto independente que busca incentivar a criação e a distribuição de projetos.

Contribuições, sugestões, correções e melhorias são bem-vindas.

Se você deseja contribuir:

1. Faça um fork do repositório.
2. Crie uma branch para sua alteração.
3. Desenvolva e teste suas modificações.
4. Envie um Pull Request explicando o que foi alterado.

Procure manter a compatibilidade com as versões do Godot utilizadas pelo projeto e respeitar as regras de segurança do backend.

---

📜 Licença

A licença do projeto deve ser consultada no arquivo "LICENSE" deste repositório.

O uso de bibliotecas, fontes, plugins e recursos de terceiros deve respeitar suas respectivas licenças.

---

🦔 TatuStore — Feita para quem cria.

Não importa se você está desenvolvendo seu primeiro jogo ou trabalhando em um grande projeto. Aqui, sua criatividade tem espaço.

🌐 Repositório oficial: https://github.com/andreygamemaker/tatustore

TatuStore — Descubra. Crie. Compartilhe.