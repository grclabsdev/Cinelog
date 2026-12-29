# CineLog

Diário pessoal e privado de filmes e séries — PWA em Next.js 16 (App Router), conforme o [PRD](PRD.md).

## Estado da implementação

| Fase do PRD | Situação |
|---|---|
| 0 — Preparação | ✅ Next.js 16 + TS, Prisma 7 + Neon, shadcn/ui (Base UI), Vitest, lint, `.env.example` |
| 1 — Autenticação e acesso | ✅ Better Auth (só Google), solicitação, código de 8 caracteres (HMAC + pepper, 168 h, uso único, resgate atômico), revogação com derrubada de sessões, painel admin, Resend + React Email, auditoria, rate limit em Postgres |
| 2 — Catálogo e biblioteca | ✅ TMDB server-only com cache (`use cache`), busca, detalhes, filmes, episódios, notas em meio-ponto, média da série, lista de desejos, status de série, próximos episódios |
| 3 — PWA e notificações | ✅ Serwist (Turbopack), manifest, ícones, fallback offline, push pré-login e por usuário (VAPID/`web-push`), consentimento para código na notificação, remoção de dispositivos. ⏳ cron de novos episódios e preferências por categoria |
| 4 — Plataformas e recomendações | ✅ plataformas do TMDB (BR), modo de disponibilidade, gêneros incluir/bloquear, fuso, onboarding guiado (`/app/configurar`, pode pular e retomar), “Você pode gostar” com motivo, “Não tenho interesse” reversível |
| 5 — Top 10 e compartilhamento | ✅ Top 10 do ano (fuso do perfil, desempate determinístico), links com nota/comentário opcionais, pré-visualização, validade, revogação no Perfil, página pública com Open Graph sem dados pessoais. Compartilhar episódio ficou de fora |
| 6 — Clube do Filme | ✅ grupos (criar, editar, sair, remover), convites por link revogável, rodadas (uma ativa por grupo, garantida no banco), até 2 sugestões por pessoa, votação com troca de voto, desempate (nova votação ou escolha manual, no histórico), conteúdo escolhido, “Assisti / Já assisti” liberando a nota, histórico; admin suspende/reativa grupos. Notificações do Clube e “arquivar escolhido” ficaram de fora |
| 7 — Polimento e entrega | ✅ retrospectiva anual (no Top 10 do ano), exportação dos dados pessoais (JSON), logs estruturados de erro + `/api/health`, telas de erro/404 em pt-BR com código de suporte, “pular para o conteúdo”, E2E Playwright (público, desktop e mobile), [guia de operação](OPERACAO.md). Fora: favoritos/filtros avançados (não aprovados), E2E dos fluxos logados, deploy (precisa das suas credenciais) |

A navegação só mostra áreas implementadas (nenhum link morto).

## Setup local

```bash
pnpm install            # também roda prisma generate
cp .env.example .env    # preencha os valores (ver abaixo)
pnpm db:migrate         # aplica prisma/migrations no Neon (usa DATABASE_URL_UNPOOLED)
pnpm dev
```

### Ambiente de teste, sem Google nem Neon

Com o Docker aberto e só `TMDB_API_READ_ACCESS_TOKEN` preenchido no `.env`:

```bash
pnpm dev:local               # sobe o Postgres (localhost:5433), aplica as migrations e abre o app
docker compose down          # desliga o banco (com -v, apaga também os dados)
```

Em `/entrar` aparecem três contas de teste no lugar do Google: Admin, Ana e Beto. Os valores vêm de `.env.docker`, por cima do `.env`; nenhum e-mail real é enviado. O login de teste só existe com `next dev` **e** banco nesta máquina (`src/lib/auth/dev-login.ts`): não entra no build de produção nem funciona contra o Neon. `pnpm dev` continua usando o `.env` com Google.

Primeiro admin: coloque seu e-mail em `ADMIN_BOOTSTRAP_EMAILS` e entre com Google em `/entrar` — a conta nasce `ADMIN` (hook de cadastro do Better Auth). Para promover uma conta que já existia: `pnpm db:seed`. O papel nunca é definido por formulário (BR-029).

Scripts: `pnpm test` (Vitest), `pnpm test:e2e` (Playwright, após `pnpm build`), `pnpm typecheck`, `pnpm lint`, `pnpm build`. Operação, monitoramento e backup: [OPERACAO.md](OPERACAO.md).

## Variáveis de ambiente

Validadas em `src/lib/env/server.ts` na primeira requisição; o erro lista os nomes faltando sem mostrar valores. O build não precisa de secrets.

| Variável | Onde obter |
|---|---|
| `DATABASE_URL` / `DATABASE_URL_UNPOOLED` | Neon → Connection details (pooled / direct) |
| `BETTER_AUTH_SECRET`, `ACCESS_CODE_PEPPER` | `openssl rand -base64 48` (um valor diferente para cada) |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Google Cloud → OAuth client (Web). Redirect URI: `{BETTER_AUTH_URL}/api/auth/callback/google` para localhost e produção |
| `TMDB_API_READ_ACCESS_TOKEN` | themoviedb.org → Settings → API → *API Read Access Token* |
| `RESEND_API_KEY`, `EMAIL_FROM` | Resend, com domínio verificado em produção. Vazio = e-mail desligado (modo dev identificado: o admin copia o código manualmente) |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` | `pnpm dlx web-push generate-vapid-keys` (um par por ambiente). Vazio = push indisponível, e-mail continua |

## Arquitetura

```
src/
  app/(public)        landing, solicitar-acesso, entrar, acesso, ativar, creditos (estáticas)
  app/(app)/app       área do usuário (shell estático + conteúdo em streaming)
  app/admin           painel administrativo
  app/sw.ts           service worker (Serwist), servido em /serwist/sw.js
  features/*          Server Actions + componentes cliente por domínio (Zod em toda entrada)
  server/authorization/guards.ts   requireAuthenticatedUser / requireActiveAccess / requireAdmin
  server/services/*   regras de negócio (acesso, biblioteca, segurança/rate limit/auditoria)
  server/integrations TMDB, Resend, web-push — somente servidor (`server-only`)
  lib/domain/*        lógica pura testada: notas, código de acesso, próximo episódio, ranking/disponibilidade de recomendações, Top 10 anual, privacidade de links e regras do Clube
prisma/               schema + migration inicial (com índices parciais e CHECKs)
```

**Autorização em camadas.** `src/proxy.ts` só redireciona quem não tem cookie de sessão. A autorização real está em cada página e em cada Server Action: sessão Better Auth → grant `ACTIVATED` (ou `ADMIN`) → dono do registro. Login Google sem solicitação aprovada é recusado já na criação da conta/sessão (hooks do Better Auth).

**Invariantes no banco** (`prisma/migrations/0001_init`): uma solicitação por e-mail; um código vigente por solicitação (índice parcial); notas 0–10 (CHECK); uma rodada ativa por grupo e um membership ativo por grupo/usuário (índices parciais); Top 10 com posições 1–10.

**Performance.** `cacheComponents` + Partial Prerendering: páginas públicas são estáticas; as privadas servem um shell estático e fazem streaming do conteúdo autenticado. Respostas do TMDB ficam em cache no servidor (`use cache`). Imagens usam um loader que pede ao TMDB só os tamanhos oficiais (sem custo de otimização no Vercel).

**PWA / cache.** O SW só guarda assets estáticos e imagens públicas do TMDB. Páginas, RSC, Server Actions e `/api` são sempre rede — nada autenticado fica em cache. Nova versão do SW espera o usuário clicar em “Atualizar”.

## Clube do Filme (PRD §15)

Toda leitura e mutação passa por `membership()` (membro ativo de grupo ativo); quem não é membro recebe 404. Sugestão, voto e encerramento rodam em transação com `SELECT … FOR UPDATE` na rodada aberta, então o limite de 2 sugestões e “voto depois do encerramento” não escapam por corrida. Índices parciais garantem uma rodada ativa por grupo e um vínculo ativo por pessoa. A nota de alguém só aparece no grupo depois que essa pessoa registra que assistiu ao escolhido; comentários nunca aparecem. Convites usam token de 256 bits (só o hash no banco); quem abre o convite sem estar logado volta a ele depois do login.

## Compartilhamento (PRD §14)

Token aleatório de 256 bits; o banco guarda só o SHA-256. A página `/compartilhar/[token]` resolve os dados na hora (sem snapshot), mostra nota/comentário só se marcados na criação e some quando o link é revogado, expira ou a conta do dono perde o acesso. Open Graph usa apenas título, sinopse e pôster; a página tem `noindex`.

## Recomendações (PRD §12)

Sementes = até 6 títulos do próprio usuário com nota ≥ 4,0 (filmes) ou média de episódios ≥ 4,0 (séries). Candidatos vêm de `/recommendations` do TMDB para cada semente; saem tudo o que já está na biblioteca (assistido, lista de desejos, acompanhando, abandonado), “não tenho interesse”, gêneros bloqueados e conteúdo adulto. Pontuação = sementes que indicam o título + afinidade de gênero + bônus de gênero preferido. Em “só nas minhas plataformas”, disponibilidade desconhecida nunca passa. Nenhum dado de outro usuário entra (BR-019).

## Fluxo de acesso (PRD §5)

1. Visitante pede acesso em `/solicitar-acesso` → `AccessRequest PENDING`. Pode ativar push; um cookie assinado e httpOnly liga a inscrição à solicitação que esse navegador acabou de abrir. Se o e-mail já tinha solicitação, a resposta é igual e o push não é vinculado (não revela estado).
2. Admin aprova em `/admin/solicitacoes`, escolhe canais (e-mail/push). O código aparece **uma vez** no diálogo para envio manual; no banco fica só o HMAC.
3. Antes da aprovação, entrar com Google leva a `/acesso`, que explica se o pedido está em análise, o código venceu ou a conta não tem acesso. Depois dela, leva a `/ativar` → código → configuração inicial em `/app/configurar`. O resgate é um `UPDATE … WHERE consumedAt IS NULL` dentro de transação: dois resgates simultâneos não consomem o mesmo código.
4. Revogar invalida códigos e apaga todas as sessões do usuário.

Decisão: “reenviar” um código = **gerar um novo** (o anterior é invalidado), porque o código em claro não é guardado.

## Créditos TMDB

Baixe o logo oficial aprovado em https://www.themoviedb.org/about/logos-attribution e salve como `public/brand/tmdb.svg`. A página `/creditos` passa a exibi-lo automaticamente (até lá mostra o nome em texto, com o aviso obrigatório).

## Deploy (Vercel)

1. Importe o repositório; framework Next.js. Build command: `pnpm build`.
2. Configure as variáveis por ambiente (Development, Preview, Production) — chaves VAPID e secrets diferentes por ambiente.
3. Rode as migrations contra o banco de cada ambiente: `pnpm db:migrate` (Neon branch por ambiente é o recomendado).
4. Adicione o domínio de produção nas URIs de redirect do Google OAuth e em `BETTER_AUTH_URL` / `NEXT_PUBLIC_APP_URL`.

## Checklist de produção

- [ ] Neon (pooled + direct) por ambiente, migrations aplicadas
- [ ] Google OAuth com redirect URIs de produção
- [ ] `ADMIN_BOOTSTRAP_EMAILS` definido
- [ ] TMDB token e logo oficial em `public/brand/tmdb.svg`
- [ ] Resend com domínio verificado
- [ ] Par VAPID de produção
- [ ] Testar instalação PWA e push no Android/Chrome e iOS (Safari ≥ 16.4, app instalado)
- [ ] Monitor de uptime em `/api/health`
- [ ] Backup: confirmar retenção PITR do Neon e testar uma restauração
- [ ] Rodar o roteiro manual de fluxos logados do [OPERACAO.md](OPERACAO.md#testes)
