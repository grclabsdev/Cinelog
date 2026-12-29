# CineLog — PRD e Especificação para Desenvolvimento com IA

**Versão:** 1.3  
**Data:** 13/12/2026  
**Status:** Documento-fonte para implementação  
**Produto:** Aplicação privada para registro e avaliação de filmes e séries  
**Idioma inicial:** Português do Brasil (`pt-BR`)  
**Região inicial:** Brasil (`BR`)  
**Plataforma:** Progressive Web App (PWA)  
**Framework principal:** Next.js (App Router)  

> **Instrução principal para a IA de desenvolvimento:** este documento é a fonte de verdade do produto. Implemente os requisitos descritos aqui, respeitando as decisões já tomadas. Não invente funcionalidades sociais, não exponha dados privados e não substitua a stack definida sem necessidade técnica comprovada. Quando uma integração ou biblioteca tiver mudado, consulte a documentação oficial atual antes de escrever o código e registre a decisão de compatibilidade.

---

## 0. Como usar este documento

Este arquivo foi escrito para ser entregue diretamente a uma IA de desenvolvimento (Cursor, Claude Code, Codex ou ferramenta equivalente).

A IA deverá:

1. Ler o documento integralmente antes de iniciar a implementação.
2. Tratar os requisitos como critérios de produto, não como sugestões visuais.
3. Desenvolver o produto em fases, com código funcional e testável em cada fase.
4. Não simular integrações externas em produção. Mocks são permitidos somente em testes e ambientes de desenvolvimento claramente identificados.
5. Não expor secrets, tokens, códigos de acesso ou dados privados no frontend, logs ou URLs.
6. Criar migrations, seed, documentação de configuração e testes.
7. Não considerar uma funcionalidade concluída apenas porque sua interface foi construída: a regra de negócio deverá funcionar e ser validada no servidor.
8. Não deixar botões, links, filtros ou ações sem comportamento implementado.
9. Manter este documento atualizado quando uma decisão de produto for alterada, registrando a mudança no histórico de decisões.

### 0.1. Linguagem de requisitos

- **MUST / DEVE:** requisito obrigatório para considerar a funcionalidade pronta.
- **MUST NOT / NÃO DEVE:** comportamento proibido.
- **SHOULD / RECOMENDADO:** deve ser implementado, salvo justificativa técnica documentada.
- **MAY / OPCIONAL:** pode ser implementado sem bloquear a entrega.

### 0.2. Decisões já aprovadas

| Tema | Decisão oficial |
|---|---|
| Autenticação | Better Auth com Google OAuth exclusivamente. |
| Controle de acesso inicial | Solicitação analisada pelo administrador e código de 8 caracteres alfanuméricos, vinculado ao e-mail e válido por 7 dias. |
| Banco de dados | Neon PostgreSQL. |
| ORM | Prisma ORM. |
| Framework | Next.js com App Router e TypeScript. |
| Formulários | React Hook Form + Zod. |
| UI | shadcn/ui com Base UI como primitiva, sem Radix UI como base do projeto. |
| PWA | Serwist. |
| Notificações | Web Push + Notifications API, usando recursos PWA. |
| E-mail | Resend. |
| Templates de e-mail | React Email. |
| Hospedagem | Vercel. |
| Catálogo | TMDB API. |
| Região inicial | Brasil (`BR`), alterável pelo usuário futuramente. |
| Compartilhamento | Somente dados do título por padrão; nota e comentário apenas com autorização explícita. |
| Clube do Filme | Uma votação ativa por grupo. |
| Sugestões por usuário | Até duas sugestões ativas por pessoa em cada rodada/grupo. |
| Avaliação de séries | Avaliar episódios; média da série calculada pelo sistema a partir dos episódios avaliados. Não existe nota geral manual da série. |
| Tema | Dark Mode obrigatório na primeira versão. |
| Idioma | Português do Brasil inicialmente. |
| Produto social | Não é uma rede social. Não há seguidores, feed público ou comentários públicos. |

---

# 1. Visão do produto

## 1.1. Resumo

CineLog é um diário pessoal de entretenimento audiovisual. O usuário pesquisa filmes e séries, registra o que assistiu, acompanha episódios, atribui notas, escreve comentários privados, mantém uma lista de desejos e recebe indicações limitadas às suas preferências.

O aplicativo também oferece grupos privados para familiares e amigos decidirem, por votação, o próximo filme ou série para assistir em conjunto.

O produto não deverá se transformar em uma rede social. A prioridade é a experiência individual, com colaboração familiar restrita ao Clube do Filme e compartilhamentos iniciados voluntariamente pelo usuário.

## 1.2. Problema que resolve

- Esquecer quais filmes e séries já foram assistidos.
- Esquecer em qual episódio parou.
- Não ter um histórico centralizado de notas e comentários pessoais.
- Não conseguir organizar títulos para assistir depois.
- Não saber quais conteúdos estão disponíveis nas plataformas de streaming que possui.
- Ter dificuldade para escolher em grupo o próximo conteúdo a assistir.

## 1.3. Objetivos

1. Tornar rápido o registro de um filme ou episódio assistido.
2. Manter uma biblioteca pessoal pesquisável e organizada.
3. Permitir avaliações de filmes e episódios de 0 a 5, em intervalos de 0,5.
4. Calcular automaticamente a média pessoal de cada série com base nos episódios avaliados.
5. Mostrar o próximo episódio pendente de cada série acompanhada.
6. Respeitar as preferências de gêneros e plataformas nas recomendações.
7. Facilitar a escolha de conteúdo em grupos privados.
8. Controlar rigorosamente quem pode solicitar, receber e utilizar acesso ao aplicativo.
9. Oferecer experiência instalável como PWA e notificações quando suportadas pelo dispositivo.

## 1.4. Indicadores de sucesso

- Quantidade de filmes registrados por usuário.
- Quantidade de episódios registrados por usuário.
- Percentual de usuários que concluem o primeiro registro.
- Percentual de registros com avaliação.
- Frequência de uso da lista de próximos episódios.
- Quantidade de títulos na lista de desejos.
- Uso das recomendações.
- Participação em votações do Clube do Filme.

O sucesso não será medido por seguidores, curtidas, comentários públicos ou volume de interação social.

## 1.5. Fora do escopo

O CineLog NÃO deverá implementar:

- Seguir ou deixar de seguir pessoas.
- Feed público ou feed de atividades de amigos.
- Perfis públicos pesquisáveis.
- Comentários públicos em filmes, séries ou episódios.
- Respostas ou discussões públicas sobre avaliações.
- Mensagens privadas ou chat.
- Ranking global de usuários.
- Recomendações baseadas no que outros usuários do CineLog assistiram ou avaliaram.
- Marketplace, assinatura paga ou monetização na primeira versão.
- Login por senha, Facebook, Apple ou outros provedores; somente Google.

---

# 2. Perfis, papéis e permissões

## 2.1. Visitante

Pode:
- Acessar a página inicial pública.
- Solicitar acesso informando um e-mail Google.
- Opcionalmente ativar notificações PWA para receber o código, conforme consentimento.
- Consultar páginas de compartilhamento que tenham sido tornadas públicas por um link válido.
- Consultar a página de créditos.

Não pode:
- Acessar a biblioteca, grupos, perfil ou qualquer área privada.
- Consultar dados privados de outros usuários.
- Consultar o painel administrativo.

## 2.2. Usuário autorizado

Pode:
- Utilizar as funcionalidades pessoais do CineLog.
- Gerenciar apenas sua própria biblioteca, notas, comentários, plataformas e preferências.
- Criar grupos e participar de grupos para os quais recebeu convite.
- Compartilhar títulos e listas por links explícitos.

Não pode:
- Consultar ou alterar dados pessoais de outros usuários fora das informações liberadas dentro de um grupo.
- Acessar funções administrativas.
- Promover a própria conta a administrador.

## 2.3. Administrador global

É o proprietário do CineLog e possui acesso ao painel administrativo.

Pode:
- Consultar solicitações de acesso.
- Aprovar, rejeitar e revogar autorizações.
- Gerar e reenviar códigos.
- Consultar o histórico de acesso.
- Consultar e administrar usuários e grupos.
- Consultar logs administrativos.
- Gerenciar configurações operacionais do catálogo e plataformas, caso essa tela seja implementada.

A permissão de administrador deverá ser atribuída por seed ou configuração segura de servidor. Nunca poderá ser definida a partir de um formulário público ou pelo próprio usuário.

## 2.4. Administrador de grupo

O criador do grupo será seu primeiro administrador. Poderá:
- Editar nome e descrição do grupo.
- Convidar e remover participantes.
- Abrir e encerrar etapas de sugestão e votação.
- Encerrar uma votação empatada e aplicar o critério de desempate definido.
- Arquivar um conteúdo escolhido.

A administração de grupo não concede privilégios no painel global.

---

# 3. Stack técnica obrigatória

| Camada | Tecnologia | Uso |
|---|---|---|
| Framework | Next.js App Router | Aplicação web, renderização, rotas e Server Actions/Route Handlers. |
| Linguagem | TypeScript | Tipagem estática. |
| Autenticação | Better Auth | Google OAuth, sessões e contas. |
| Banco | Neon PostgreSQL | Persistência. |
| ORM | Prisma ORM | Schema, consultas e migrations. |
| Formulários | React Hook Form | Estado e submissão de formulários. |
| Validação | Zod | Schemas compartilhados cliente/servidor. |
| Componentes | shadcn/ui | Componentes visuais customizáveis. |
| Primitivas UI | Base UI | Dialogs, menus, popovers e demais comportamentos acessíveis. |
| PWA | Serwist | Service Worker, precache e estratégia de cache. |
| Push | Web Push API + pacote `web-push` | Inscrição e envio de notificações push. |
| E-mail | Resend | E-mails transacionais. |
| Templates | React Email | Templates React responsivos para e-mail. |
| Catálogo | TMDB API v3 | Metadados, imagens, temporadas, episódios, notas gerais e provedores. |
| Hospedagem | Vercel | Deploy, funções e ambientes. |
| Testes E2E | Playwright (recomendado) | Testes de fluxo completo. |
| Testes unitários | Vitest (recomendado) | Regras de negócio e serviços. |

## 3.1. Compatibilidade de versões

A IA deverá consultar as documentações oficiais no momento da implementação e fixar versões compatíveis no lockfile.

**Atenção especial ao Prisma:** a documentação consultada do adaptador Prisma do Better Auth e o guia do Neon para Prisma indicam Prisma 7 como integração de referência. O adaptador do Better Auth consultado ainda não declara suporte ao Prisma 8. Portanto, iniciar com Prisma 7 e os adaptadores compatíveis indicados nas documentações oficiais; não instalar automaticamente uma versão major prerelease ou incompatível.

Para Neon + Prisma 7:
- `DATABASE_URL`: conexão pooled para as consultas da aplicação.
- `DATABASE_URL_UNPOOLED`: conexão direta para migrations.
- Utilizar o driver adapter Neon compatível com Prisma 7 conforme o guia oficial atual.
- Garantir que `prisma migrate deploy` use a conexão direta.

A IA não deverá trocar Neon por outro banco nem Prisma por outro ORM.

## 3.2. Next.js

- Utilizar App Router.
- Preferir React Server Components para páginas e leituras que não necessitem de interatividade.
- Utilizar Client Components somente quando houver estado/interação no navegador.
- Utilizar Route Handlers para endpoints necessários a OAuth, push, webhooks e compartilhamento quando aplicável.
- Utilizar Server Actions para mutações internas quando forem adequadas.
- Executar operações que dependam de Prisma, Resend, TMDB ou `web-push` em contexto server-only.
- Não utilizar Edge Runtime para serviços que dependam de bibliotecas incompatíveis com Edge; priorizar Node.js Runtime para Prisma e envio de push.

## 3.3. Better Auth

- Provedor social habilitado: Google.
- Não habilitar e-mail/senha.
- Configurar `BETTER_AUTH_URL` corretamente por ambiente.
- Configurar URLs de callback no Google Cloud Console para localhost e domínio de produção.
- Persistir usuários, contas e sessões no banco conforme o schema compatível do Better Auth.
- Utilizar a sessão Better Auth para identificar a pessoa autenticada.
- Implementar uma segunda verificação de autorização do CineLog (`AccessGrant`/status de acesso ativo) para autorizar o uso do produto.
- Aplicar controle de papel `USER`/`ADMIN` no servidor.

**Importante:** estar autenticado no Google não significa que o usuário está autorizado a usar o CineLog. O controle de autorização será aplicado em toda rota privada.

## 3.4. shadcn/ui + Base UI

- Inicializar shadcn/ui escolhendo Base UI como biblioteca de primitivas.
- Não misturar componentes Radix e Base UI sem necessidade documentada.
- Componentes devem seguir os tokens do Design System deste documento.
- Customizar os componentes do projeto; não deixar o tema padrão do shadcn/UI sem adaptação.

## 3.5. Serwist e PWA

- Utilizar `@serwist/next` conforme o guia atual compatível com a versão de Next.js e bundler escolhida.
- Criar Service Worker versionado e controlado pelo Serwist.
- Criar Web App Manifest com nome, ícones, `display: standalone`, `start_url`, `theme_color` e `background_color`.
- Criar página de fallback offline.
- Fazer cache de arquivos estáticos e imagens públicas com estratégia adequada.
- Não fazer cache público de respostas autenticadas, APIs pessoais, e-mails, códigos de acesso, sessões ou dados de grupo.
- Tratar atualização do Service Worker sem perder silenciosamente dados ou ações do usuário.

## 3.6. Notificações push

O envio push deverá ser implementado no servidor usando Web Push/VAPID (por exemplo, pacote Node `web-push`). Serwist gerencia o Service Worker, mas não substitui o servidor responsável por enviar mensagens push.

- Criar chaves VAPID por ambiente.
- Expor ao cliente somente a chave pública.
- Manter a chave privada exclusivamente no servidor.
- Solicitar permissão somente após ação explícita do usuário.
- Criar a `PushSubscription` no navegador e persistir endpoint e chaves no servidor.
- Associar a inscrição de pré-login a uma solicitação de acesso, e não a uma conta inexistente.
- Tratar inscrições expiradas, revogadas e respostas 404/410 do serviço push.
- Permitir múltiplos dispositivos por usuário após o primeiro login.
- Permitir que o usuário remova dispositivos e desative categorias de notificação.

A Notifications API e o Push API exigem ambiente seguro (HTTPS, exceto localhost para desenvolvimento) e consentimento do usuário. A disponibilidade varia por navegador e plataforma. A interface deverá ter fallback para e-mail e nunca bloquear o acesso por ausência de suporte a push.

## 3.7. Resend e React Email

- Enviar e-mails pelo SDK oficial do Resend no servidor.
- Criar templates com React Email.
- Criar versão HTML e texto simples sempre que aplicável.
- Utilizar domínio remetente verificado em produção.
- Registrar ID e status de envio retornados pelo Resend.
- Implementar idempotência para evitar e-mails duplicados em retries.
- Nunca enviar API Key para o cliente.

## 3.8. Vercel

Criar ambientes separados para:
- Development.
- Preview.
- Production.

Variáveis e credenciais deverão ser configuradas por ambiente. Não versionar `.env.local` nem secrets.

---

# 4. Arquitetura de aplicação

## 4.1. Princípio arquitetural

Separar interface, regras de negócio, integrações externas e persistência. Componentes visuais não deverão conter lógica crítica de autorização, cálculo de notas, geração de códigos ou regras de grupo.

## 4.2. Organização sugerida de pastas

A IA poderá adaptar nomes, mas deverá preservar a separação de responsabilidades.

```text
src/
  app/
    (public)/
      page.tsx
      solicitar-acesso/
      entrar/
      ativar/
      compartilhar/[token]/
      creditos/
    (app)/
      app/
        layout.tsx
        page.tsx
        biblioteca/
        titulo/[type]/[tmdbId]/
        proximos-episodios/
        lista-desejos/
        recomendacoes/
        top-10/
        clube/
        clube/[groupId]/
        perfil/
    admin/
      layout.tsx
      page.tsx
      solicitacoes/
      usuarios/
      grupos/
      auditoria/
    api/
      auth/[...all]/
      access/
      push/
      share/
  components/
    ui/
    layout/
    media/
    rating/
    forms/
    pwa/
  features/
    access/
    auth/
    catalog/
    library/
    episodes/
    watchlist/
    recommendations/
    rankings/
    clubs/
    sharing/
    notifications/
    admin/
  lib/
    auth/
    env/
    validation/
    constants/
    utils/
  server/
    authorization/
    services/
    repositories/
    integrations/
      tmdb/
      resend/
      push/
  emails/
  styles/
prisma/
  schema.prisma
  migrations/
public/
  icons/
  images/
  manifest.webmanifest
  sw.js (artefato gerado; não editar manualmente se Serwist controlar a saída)
```

## 4.3. Serviços de domínio

Criar serviços isolados para, no mínimo:

- `AccessRequestService`
- `AccessCodeService`
- `AuthorizationService`
- `TmdbCatalogService`
- `LibraryService`
- `EpisodeProgressService`
- `RatingService`
- `RecommendationService`
- `RankingService`
- `ClubService`
- `SharingService`
- `EmailService`
- `PushNotificationService`

Serviços deverão receber dependências de forma controlada e ser testáveis sem interface.

## 4.4. Proteção de rotas

Criar helpers de servidor equivalentes a:

- `requireAuthenticatedUser()` — exige sessão Better Auth válida.
- `requireActiveAccess()` — exige autorização de acesso ativa.
- `requireAdmin()` — exige papel administrativo.
- `requireGroupMember(groupId)` — exige participação no grupo específico.

Verificar a autorização também nas mutações e consultas. Não confiar exclusivamente em middleware ou proteção visual no cliente.

---

# 5. Fluxo de acesso e onboarding

Esta é uma funcionalidade crítica do produto.

## 5.1. Solicitação inicial

Tela pública `/solicitar-acesso`.

Campos:
- E-mail Google (obrigatório).

Validações:
- Normalizar e-mail (trim e lowercase para comparação).
- Validar formato.
- Bloquear solicitação duplicada conforme as regras abaixo.
- Exibir mensagens de erro sem revelar se um e-mail já pertence a uma conta privada.

Ao enviar:
1. Criar `AccessRequest` com status `PENDING`.
2. Registrar `requestedAt` em UTC.
3. Exibir confirmação de recebimento.
4. Oferecer ativação opcional de notificações PWA para receber o código após aprovação.

Mensagem de confirmação:

> Sua solicitação foi recebida! O administrador analisará seu pedido e você receberá uma notificação quando seu acesso for liberado.

Não é necessário criar uma conta Better Auth antes da aprovação.

## 5.2. Inscrição push antes do login

A inscrição push pode ocorrer antes de existir conta de usuário.

Fluxo:
1. A pessoa envia o e-mail e cria a solicitação.
2. A interface apresenta uma ação explícita: “Ativar notificações para receber meu código”.
3. Após o clique, solicitar `Notification.permission`.
4. Se autorizado, registrar o Service Worker e criar `PushSubscription` com a chave pública VAPID.
5. Enviar a subscription ao servidor e associá-la ao `AccessRequest` recém-criado.
6. Se negar, não insistir; manter o e-mail como canal de entrega.

A interface deverá explicar que o conteúdo da notificação poderá aparecer na tela bloqueada do dispositivo.

O usuário deverá consentir especificamente em receber o código no texto da notificação. Sem essa autorização, a notificação poderá apenas informar que o acesso foi aprovado e direcionar para um fluxo seguro; o código será entregue por e-mail ou manualmente.

## 5.3. Status de solicitação

Enum `AccessRequestStatus`:

- `PENDING`: aguarda análise.
- `APPROVED`: aprovada; código ativo ou aguardando ativação.
- `ACTIVATED`: código utilizado e acesso liberado.
- `EXPIRED`: código expirou sem utilização.
- `REJECTED`: solicitação rejeitada.
- `REVOKED`: autorização anteriormente concedida foi revogada.

A situação de expiração deve ser calculada usando `expiresAt`. Um job periódico pode atualizar o status para apresentação, mas a validação de expiração deverá ocorrer obrigatoriamente no momento do resgate do código, independentemente do job.

## 5.4. Aprovação e geração do código

Ao aprovar uma solicitação:

- Gerar código com exatamente 8 caracteres alfanuméricos.
- Utilizar gerador criptograficamente seguro (`crypto.randomBytes` ou equivalente).
- Alfabeto recomendado sem caracteres ambíguos: `ABCDEFGHJKLMNPQRSTUVWXYZ23456789`.
- Normalizar entrada para maiúsculas; comparação não diferencia caixa.
- Código vinculado ao e-mail normalizado da solicitação.
- Validade de 7 dias corridos (168 horas) a partir de `approvedAt`.
- Uso único.
- Gerar novo código invalida o código anterior ainda não utilizado.
- Um código não poderá ser utilizado por outro e-mail.

Armazenamento:
- Não salvar código em texto puro no banco.
- Armazenar HMAC/hash com segredo adicional do servidor (`ACCESS_CODE_PEPPER`) ou mecanismo criptográfico equivalente.
- Não registrar código em logs, analytics, tracing ou ferramentas de erro.
- Não incluir código em query string, URL ou histórico do navegador.
- Comparar de forma segura.

Tentativas:
- Aplicar rate limit por IP e por solicitação/e-mail.
- Bloquear ou aplicar cooldown após tentativas repetidas.
- Respostas de erro não devem indicar qual parte do código ou e-mail está correta.

## 5.5. Entrega do código

Canais:

1. **Push PWA:** se houver subscription válida e consentimento explícito para o código aparecer na notificação.
2. **E-mail Resend:** canal de fallback e canal recomendado para garantir entrega.
3. **Manual:** administrador poderá copiar o código no momento da geração para enviá-lo diretamente ao familiar.

O administrador poderá escolher os canais de entrega. Recomenda-se enviar por push e e-mail quando ambos estiverem habilitados.

Registrar por canal:
- `PENDING`.
- `SENT`.
- `FAILED`.
- `NOT_AVAILABLE`.

Uma falha de push não deverá invalidar a aprovação nem consumir o código. O e-mail deverá ser tentado conforme a configuração do pedido.

**Exposição do código:** quando o usuário autorizar explicitamente o código no corpo da notificação, deixar claro que a notificação pode ser visível na tela bloqueada. Caso não autorize, enviar push genérico e utilizar e-mail/manual para o código.

## 5.6. Login e ativação

Fluxo:
1. Usuário acessa “Entrar com Google”.
2. Better Auth executa OAuth.
3. O sistema lê o e-mail verificado retornado pelo Google.
4. Se não existir solicitação aprovada e vinculada àquele e-mail, negar acesso ao app.
5. Se existir solicitação aprovada e ainda não ativada, direcionar para `/ativar`.
6. Usuário informa o código.
7. Servidor valida e-mail, hash do código, expiração e uso anterior.
8. Em transação atômica, marcar o código como consumido, ativar o acesso e registrar `firstLoginAt`.
9. Direcionar para onboarding interno do usuário.

O resgate deverá ser atômico para impedir que duas requisições simultâneas utilizem o mesmo código.

## 5.7. Regras adicionais

- Um e-mail poderá ter no máximo uma solicitação pendente ou grant ativo.
- Uma solicitação rejeitada poderá ser reavaliada pelo administrador.
- Uma solicitação expirada poderá receber novo código sem criar outra solicitação, caso o administrador decida aprovar novamente.
- Código expirado não poderá ser renovado sem gerar um novo valor.
- Código já consumido não poderá ser reutilizado.
- Uma conta Google com e-mail diferente não poderá ativar o convite.
- Revogação deverá negar novas requisições protegidas e invalidar sessões ativas do usuário.
- A ausência de push não poderá bloquear solicitação, aprovação ou login.

## 5.8. Onboarding após primeiro acesso

Após ativar a conta, apresentar uma configuração guiada, que pode ser pulada e retomada:

1. Confirmar nome de exibição.
2. Escolher plataformas de streaming às quais possui acesso.
3. Confirmar região (Brasil por padrão).
4. Configurar se aceita recomendações de plataformas que não possui.
5. Selecionar preferências de gêneros (opcional).
6. Oferecer ativação de notificações push, se ainda não ativadas.

---

# 6. Painel administrativo

Rota `/admin`, protegida por `requireAdmin()` no servidor.

## 6.1. Dashboard

Exibir cards com:
- Total de usuários ativos.
- Solicitações pendentes.
- Aprovações aguardando primeiro login.
- Códigos expirados.
- Total de usuários com primeiro login realizado.
- Total de grupos.

## 6.2. Tabela de solicitações

Colunas obrigatórias:

| Coluna | Conteúdo |
|---|---|
| E-mail | E-mail normalizado da solicitação. |
| Status | Status da solicitação. |
| Solicitação | Data/hora do pedido. |
| Aprovação | Data/hora da aprovação. |
| Validade | Data/hora da expiração do código vigente. |
| Tempo restante | Tempo até expirar; se expirado, mostrar “Expirado”. |
| Entrega push | Status da entrega, se aplicável. |
| Entrega e-mail | Status do envio pelo Resend. |
| Primeiro login | Data/hora do primeiro acesso; vazio se ainda não ocorreu. |
| Ações | Aprovar, rejeitar, gerar novamente, reenviar, revogar, visualizar histórico. |

Filtros:
- Todos.
- Pendentes.
- Aprovados.
- Ativos.
- Expirados.
- Rejeitados.
- Revogados.

A tabela deverá permitir pesquisa por e-mail, ordenação por data e paginação.

Não exibir o código completo em consultas comuns. O código poderá ser visualizado somente no momento da geração/reemissão para envio manual; depois, apenas o status e o histórico de entrega ficam visíveis.

## 6.3. Gerenciamento de usuários

Exibir:
- Nome.
- E-mail Google.
- Data da solicitação.
- Data de aprovação.
- Primeiro login.
- Último acesso.
- Status de autorização.
- Papel.
- Grupos dos quais participa.

Ações:
- Consultar perfil.
- Revogar acesso.
- Reativar mediante nova autorização.
- Remover conta e iniciar processo de exclusão dos dados conforme política.

## 6.4. Grupos

Exibir:
- Nome.
- Criador.
- Quantidade de participantes.
- Data de criação.
- Status.

O administrador global poderá suspender ou remover grupos em caso de necessidade administrativa, registrando a ação em auditoria.

## 6.5. Auditoria

Registrar ao menos:
- Aprovação/rejeição de solicitação.
- Geração/reemissão de código.
- Tentativa de ativação bem-sucedida ou bloqueada (sem gravar o código).
- Revogação/reativação de acesso.
- Alteração de papel.
- Criação/remoção de grupo por ação administrativa.
- Reenvio de e-mail ou push.

Cada log contém ator, ação, entidade, entidadeId, timestamp, resultado e metadados não sensíveis.

---

# 7. Catálogo audiovisual — TMDB

## 7.1. Fonte

Utilizar a API oficial TMDB v3:

- Guia: https://developer.themoviedb.org/docs/getting-started
- Referência de API: https://developer.themoviedb.org/reference/intro/getting-started

A API deverá ser consumida exclusivamente pelo servidor. A chave/token nunca poderá aparecer no bundle do navegador.

Configuração inicial:
- Idioma: `pt-BR`.
- Região: `BR`.
- Usar fallback de idioma `en-US` quando algum metadado não existir em português.

## 7.2. Tipos de conteúdo

- `MOVIE`: filme.
- `TV`: série.
- `SEASON`: temporada (entidade subordinada a uma série).
- `EPISODE`: episódio (entidade subordinada a uma temporada/série).

Identificar o conteúdo pelo par `mediaType + tmdbId`, pois IDs numéricos de filme e série não devem ser tratados como globalmente únicos sem o tipo.

## 7.3. Pesquisa

A pesquisa deverá permitir:
- Nome traduzido.
- Nome original.
- Parte do nome.
- Ano (filtro opcional).

Exibir resultados de filmes e séries de forma identificável, com:
- Pôster.
- Título.
- Ano.
- Tipo.
- Sinopse resumida.
- Avaliação geral TMDB.

Usar busca multi quando fizer sentido ou buscas separadas de filme e TV. Implementar debounce na interface, mínimo de caracteres e tratamento de rate limit.

## 7.4. Metadados

Armazenar em cache local apenas os campos úteis à experiência, incluindo quando disponíveis:
- Título e título original.
- Sinopse.
- Data de lançamento/estreia.
- Gêneros e seus IDs.
- Pôster e backdrop.
- Duração.
- Elenco e créditos relevantes.
- Criadores/diretores.
- Temporadas e episódios.
- `vote_average`.
- `vote_count`.
- Status da série.
- IDs e dados de provedores de streaming.

A IA deverá consultar as respostas oficiais e não inventar campos que não existam no endpoint utilizado.

## 7.5. Página de detalhes de filme

Layout:

**Hero:**
- Backdrop com camada de contraste.
- Pôster.
- Título.
- Título original, se diferente.
- Ano.
- Duração.
- Gêneros.
- Classificação indicativa, quando disponível.
- Sinopse.

**Avaliações:**
- Nota geral TMDB e quantidade de votos.
- Nota pessoal do usuário, se já avaliado.
- Estado “Ainda não avaliado” quando não houver nota pessoal.

**Informações adicionais:**
- Diretor.
- Elenco.
- Trailer/vídeos, quando disponíveis.
- Onde assistir no Brasil.

**Ações pessoais:**
- Marcar como assistido.
- Editar registro.
- Avaliar.
- Escrever/editar comentário.
- Adicionar/remover da lista de desejos.
- Compartilhar.

## 7.6. Página de detalhes de série

Exibir:
- Hero e metadados.
- Avaliação geral TMDB (`vote_average` e `vote_count`).
- Média pessoal da série, calculada somente a partir dos episódios avaliados pelo usuário.
- Quantidade de episódios assistidos.
- Quantidade de episódios avaliados.
- Progresso dos episódios lançados.
- Status pessoal.
- Temporadas e episódios expansíveis.

Cada episódio deverá mostrar, quando disponível:
- Número e título.
- Data de lançamento.
- Sinopse.
- Imagem/still.
- Nota geral TMDB e votos.
- Nota pessoal.
- Estado assistido/não assistido.
- Ação para marcar como assistido e avaliar.

## 7.7. Separação das notas

| Tipo | Origem | Escala |
|---|---|---|
| Avaliação geral de filme/série | TMDB | Geralmente 0–10, conforme a API. |
| Avaliação geral do episódio | TMDB | Conforme a API, quando disponível. |
| Avaliação pessoal do filme | Usuário | 0–5, passos de 0,5. |
| Avaliação pessoal do episódio | Usuário | 0–5, passos de 0,5. |
| Média pessoal da série | Calculada pelo CineLog | Média dos episódios pessoais avaliados. |

Não misturar ou substituir a nota TMDB pela nota pessoal.

## 7.8. Imagens

- Utilizar os caminhos de imagem recebidos do TMDB e a configuração oficial de imagens.
- Não montar URLs com tamanhos arbitrários se o endpoint de configuração fornecer os tamanhos suportados.
- Usar `next/image` ou solução compatível para otimização.
- Definir fallback quando não houver pôster/backdrop.
- Não baixar e armazenar cópias locais desnecessárias.

## 7.9. Provedores de streaming

Consultar os endpoints de watch providers para filmes e séries, considerando `BR`.

Exibir provedores e modalidade quando disponível:
- Assinatura (flatrate).
- Gratuito.
- Com anúncios.
- Aluguel.
- Compra.

A lista de plataformas selecionáveis do usuário deverá estar mapeada aos IDs de provedores retornados pelo TMDB. Criar tabela de provedores com `tmdbProviderId`, nome, logo e região.

Dados de disponibilidade podem mudar; exibir informação como “Disponibilidade informada pelo TMDB” e data de atualização. Não afirmar disponibilidade sem resposta válida.

## 7.10. Cache e falhas

- Cachear metadados para reduzir chamadas à API.
- Sugestão inicial: detalhes de títulos por 24 horas; disponibilidade de streaming por 12 horas; buscas por período curto. Tornar TTL configurável.
- Respeitar rate limits e respostas de erro da API.
- Quando TMDB estiver indisponível, permitir acesso aos registros pessoais armazenados.
- Não permitir que uma falha do catálogo apague ou corrompa a biblioteca pessoal.
- Registrar erros técnicos sem incluir token/API Key.

## 7.11. Créditos TMDB

Criar página `/creditos` ou seção “Sobre/Credits” que apresente o logo oficial aprovado do TMDB e o aviso obrigatório:

> This product uses the TMDB API but is not endorsed or certified by TMDB.

O logo TMDB deverá ser menos proeminente que a marca CineLog. Não alterar cores, proporção ou forma do logo fora das permissões oficiais. Verificar os termos e requisitos de atribuição vigentes antes do deploy.

---

# 8. Biblioteca e registros pessoais

## 8.1. Filmes

Um usuário poderá registrar um filme como assistido.

Dados:
- Filme (referência TMDB).
- Status assistido.
- Data/hora em que assistiu (`watchedAt`).
- Nota pessoal opcional.
- Comentário opcional.
- Data de criação e atualização do registro.

Regras:
- Nota entre 0 e 5, em intervalos de 0,5.
- `0` é uma nota válida.
- `null` significa “sem avaliação”.
- O registro pode existir sem nota ou comentário.
- Usuário poderá editar nota, comentário e data assistida.
- Usuário poderá remover seu registro.

**Escopo inicial:** um registro principal por usuário/filme. Reassistências múltiplas não são necessárias na primeira versão; não criar histórico de várias sessões sem decisão futura.

## 8.2. Séries

Status pessoais:
- `WANT_TO_WATCH` (quero assistir).
- `WATCHING` (assistindo).
- `PAUSED` (pausada).
- `COMPLETED` (concluída pelo usuário).
- `DROPPED` (parei de assistir).

Cada série adicionada à biblioteca terá status e progresso derivados dos episódios marcados como assistidos.

Não haverá nota manual geral da série.

## 8.3. Episódios

O usuário poderá marcar cada episódio como assistido e, opcionalmente:
- Dar nota de 0 a 5 em passos de 0,5.
- Escrever comentário.
- Definir data/hora em que assistiu.

Um episódio poderá ser marcado como assistido sem avaliação.

O usuário poderá corrigir o registro ou removê-lo.

## 8.4. Armazenamento de notas

Para evitar problemas de ponto flutuante, armazenar a escala como inteiro de meios pontos:
- `0` = nota 0,0.
- `1` = nota 0,5.
- `2` = nota 1,0.
- ...
- `10` = nota 5,0.

A interface converte `ratingHalfSteps / 2` para exibir a nota. `null` representa sem avaliação.

Aplicar validação também no banco/serviço para impedir valores fora de 0–10.

## 8.5. Média pessoal da série

Média vitalícia da série:

`média = soma das notas dos episódios avaliados / quantidade de episódios avaliados`

- Episódios sem avaliação são ignorados.
- Nota zero participa do cálculo.
- Se não houver episódios avaliados, exibir “Sem avaliação pessoal”.
- A média deverá ser atualizada depois de inserir, editar ou excluir uma nota de episódio.
- Exibir também a quantidade de episódios avaliados para dar contexto.
- Não calcular média a partir da nota geral TMDB.

---

# 9. Progresso e próximos episódios

## 9.1. Regra de progresso

O progresso de uma série será baseado nos episódios lançados e conhecidos no TMDB, excluindo especiais da temporada `0` da navegação principal por padrão.

Um episódio será considerado assistido quando houver registro pessoal correspondente.

## 9.2. Próximo episódio

Para cada série em status `WATCHING`, encontrar o primeiro episódio lançado ainda não marcado como assistido, considerando a ordem de temporada e episódio.

- Se houver lacuna (por exemplo, episódio 4 marcado, mas episódio 3 não), o próximo episódio será o primeiro episódio não assistido na sequência, e não simplesmente o episódio posterior ao de maior número.
- Episódios futuros (data de lançamento posterior ao momento atual) não deverão ser exibidos como disponíveis para assistir.
- Se todos os episódios lançados estiverem assistidos e existir próximo episódio futuro conhecido, mostrar “Aguardando próximo episódio”.
- Se não houver episódio seguinte conhecido, mostrar “Sem próximo episódio disponível”.
- Séries `PAUSED`, `COMPLETED` ou `DROPPED` não entram na lista principal.

## 9.3. Lista centralizada

Rota `/app/proximos-episodios`.

Cada item deve apresentar:
- Pôster e nome da série.
- Temporada e episódio.
- Nome e sinopse curta, quando disponível.
- Data de lançamento, quando disponível.
- Ação rápida “Marcar como assistido”.
- Acesso à avaliação e comentário.

Após marcar como assistido, atualizar a lista e apontar o episódio seguinte.

## 9.4. Concluir, pausar e abandonar série

O usuário poderá alterar status manualmente.

**Pausada:** remove da lista de próximos episódios e não deve ser recomendada como nova série.

**Concluída:** indica conclusão pessoal. Se o TMDB cadastrar temporadas futuras posteriormente, não mudar o status automaticamente; o usuário poderá reativar.

**Parei de assistir (`DROPPED`):**
- Remover dos próximos episódios.
- Excluir das recomendações futuras.
- Manter todos os registros e avaliações.
- Aparecer em filtro de séries abandonadas.
- Permitir reativação manual.

---

# 10. Lista de desejos

Rota `/app/lista-desejos`.

Permitir adicionar filmes e séries para assistir no futuro.

Cada item exibe:
- Pôster.
- Título.
- Ano.
- Tipo.
- Data em que entrou na lista.
- Onde assistir, se conhecido.

Ações:
- Adicionar.
- Remover.
- Pesquisar.
- Filtrar por filme/série.
- Ordenar por data de adição.
- Abrir detalhes.
- Iniciar acompanhamento/registrar como assistido.

Ao registrar filme como assistido, remover automaticamente o item da lista de desejos e criar/atualizar o registro da biblioteca em uma única operação coerente.

Ao iniciar série, substituir `WANT_TO_WATCH` por `WATCHING`; não manter duplicidade na lista e na biblioteca.

---

# 11. Plataformas e preferências

## 11.1. Plataformas

O usuário poderá selecionar múltiplas plataformas às quais possui acesso.

Exemplos iniciais (a lista real deverá ser reconciliada com os provedores retornados pelo TMDB no Brasil):
- Netflix.
- Prime Video.
- Disney+.
- Max.
- Apple TV+.
- Paramount+.
- Globoplay.

Não assumir que uma plataforma está disponível em todos os países ou que todos os títulos estão no catálogo daquela plataforma.

## 11.2. Região

- Padrão inicial: `BR`.
- Idioma: `pt-BR`.
- Permitir alteração futura no perfil.
- A região configurada será usada para watch providers e recomendações.

## 11.3. Preferência de disponibilidade

Opções:

1. `OWN_PLATFORMS_ONLY`: recomendar somente títulos encontrados nas plataformas que o usuário selecionou.
2. `ALLOW_OTHER_PLATFORMS`: permitir recomendações em outras plataformas, identificando claramente a plataforma.

Se `OWN_PLATFORMS_ONLY` estiver ativo e o usuário não tiver plataformas cadastradas, não mostrar recomendações de disponibilidade desconhecida. Apresentar orientação para cadastrar plataformas.

Quando os dados de disponibilidade não forem conhecidos, não assumir que o título está disponível em plataforma selecionada.

---

# 12. Recomendações — “Você pode gostar”

Rota `/app/recomendacoes`.

## 12.1. Princípio

As recomendações serão individuais e baseadas exclusivamente nas preferências e no histórico do próprio usuário.

**É proibido utilizar dados de outros usuários do CineLog**, notas de familiares, popularidade interna, histórico de grupos ou comportamento coletivo para decidir a recomendação pessoal.

Podem ser utilizados metadados e recomendações gerais do TMDB como fonte externa, desde que a seleção inicial e a filtragem respeitem os dados e as preferências do próprio usuário.

## 12.2. Entradas do algoritmo

- Títulos avaliados pelo usuário.
- Notas pessoais.
- Gêneros dos títulos bem avaliados.
- Diretores/criadores e elenco, quando útil.
- Preferências de gênero incluído/excluído.
- Preferência de plataformas.
- Região.
- Títulos marcados “Não tenho interesse”.

## 12.3. Regras iniciais

- Utilizar títulos com nota pessoal igual ou superior a 4,0 como sinais positivos.
- Considerar gêneros presentes em títulos bem avaliados.
- Consultar recomendações/discover do TMDB com sementes derivadas dos títulos bem avaliados, quando suportado.
- Filtrar filmes já assistidos.
- Filtrar filmes/séries já presentes na lista de desejos.
- Filtrar séries em status `DROPPED`.
- Filtrar títulos marcados “Não tenho interesse”.
- Aplicar rigorosamente a região e a preferência de plataformas.
- Excluir gêneros explicitamente bloqueados.
- Não incluir conteúdo adulto fora das preferências padrão.

Se não houver histórico suficiente, exibir estado vazio útil (“Avalie alguns títulos para personalizar suas indicações”), não recomendações aleatórias apresentadas como personalizadas.

## 12.4. Cartão de recomendação

Exibir:
- Pôster.
- Título.
- Ano.
- Gênero.
- Sinopse resumida.
- Nota TMDB.
- Plataforma disponível.
- Motivo (“Porque você avaliou bem outros títulos de drama”, por exemplo).

Ações:
- Ver detalhes.
- Adicionar à lista de desejos.
- Não tenho interesse.

A opção “Não tenho interesse” deverá persistir e impedir que o mesmo título reapareça nas recomendações futuras, salvo se o usuário remover essa exclusão.

---

# 13. Top 10 e retrospectiva

## 13.1. Top 10 da vida

> **Retirado do app em 29/12/2026** por baixo uso. Fica só o Top 10 do ano; as listas salvas continuam no banco e na exportação de dados.

Lista manual do usuário.

- Até 10 títulos.
- Selecionar filmes e séries efetivamente assistidos da própria biblioteca (filme marcado como assistido ou série com pelo menos um episódio assistido). Não permitir incluir conteúdo apenas desejado.
- Reordenar manualmente.
- Remover e adicionar títulos.
- Compartilhar por link.
- A ordenação não será recalculada pelas notas.

## 13.2. Top 10 do ano

Gerado automaticamente com base no que o usuário assistiu no ano selecionado.

**Regra temporal oficial:** utilizar a data `watchedAt`, convertida para o fuso horário do perfil do usuário. Não utilizar a data em que o usuário editou a nota como critério de inclusão do ano.

Filmes:
- Incluir filme com registro assistido no ano e nota pessoal diferente de `null`.
- Ordenar pela nota pessoal.

Séries:
- Para cada série, considerar somente os episódios assistidos e avaliados no ano selecionado.
- Calcular a média das notas desses episódios.
- Exibir quantidade de episódios que compõem a média anual.
- Incluir a série se houver pelo menos um episódio avaliado no ano.

Ordenação:
1. Média/nota decrescente.
2. Quantidade de avaliações no ano decrescente.
3. Data do último registro assistido no ano mais recente.
4. Título em ordem alfabética como último critério determinístico.

O ranking poderá conter menos de 10 títulos se o usuário não tiver 10 títulos avaliados no período.

O usuário poderá selecionar anos anteriores.

## 13.3. Compartilhar Top 10

A página de compartilhamento deverá apresentar:
- Ano.
- Posição.
- Pôster.
- Nome do conteúdo.
- Nota pessoal somente se o usuário marcar essa opção.

Comentários não são incluídos por padrão e não poderão ser incluídos sem autorização explícita.

## 13.4. Retrospectiva anual (evolução prevista)

Pode apresentar:
- Filmes assistidos.
- Episódios assistidos.
- Séries concluídas.
- Título mais bem avaliado.
- Gênero mais frequente.
- Média de notas.
- Top 10 anual.

A retrospectiva deverá usar dados pessoais e respeitar as opções de compartilhamento.

---

# 14. Compartilhamento por link

## 14.1. Tipos

- Filme.
- Série.
- Episódio.
- Top 10 da vida.
- Top 10 do ano.

## 14.2. Padrão de privacidade

Por padrão, compartilhar somente metadados do conteúdo vindos do catálogo:
- Nome.
- Pôster.
- Sinopse.
- Ano.
- Tipo e dados básicos.

Não compartilhar automaticamente:
- Nota pessoal.
- Comentário.
- Data em que assistiu.
- Histórico de episódios.
- Dados da conta.

## 14.3. Inclusão opcional de nota e comentário

Na criação do link, permitir checkboxes separados:
- Incluir minha nota.
- Incluir meu comentário.

Se comentário for marcado, apresentar aviso de que o texto ficará visível a qualquer pessoa que possua o link.

O usuário deverá pré-visualizar o conteúdo compartilhado antes de confirmar.

## 14.4. Segurança dos links

- Utilizar token aleatório de alta entropia (mínimo 128 bits).
- Armazenar hash do token, não token em texto puro, quando possível.
- Permitir revogar o link.
- Permitir validade opcional; sem prazo somente se explicitamente definido.
- Não colocar dados pessoais em query strings.
- Link revogado ou expirado deve apresentar página de indisponibilidade.
- Página de compartilhamento deve conter somente campos autorizados.
- Open Graph deverá usar o pôster/título sem expor nota ou comentário não autorizados.

---

# 15. Clube do Filme

O Clube do Filme é um espaço privado e focado na escolha de filmes e séries para assistir em conjunto.

## 15.1. Grupos

Um usuário poderá criar grupo com:
- Nome.
- Descrição opcional.
- Criador/administrador.
- Participantes.
- Data de criação.

Convite:
- Por link privado, com token aleatório e revogável.
- Somente usuário com acesso ativo poderá aceitar.
- Criador poderá remover participantes.
- Participante poderá sair do grupo.

## 15.2. Sugestões

Em cada rodada, cada participante poderá manter no máximo duas sugestões ativas.

Sugestão contém:
- Título TMDB.
- Tipo (filme ou série).
- Autor da sugestão.
- Data de inclusão.

Não permitir duplicar o mesmo título na mesma rodada.

## 15.3. Rodada e estados

Cada grupo poderá ter somente uma rodada ativa por vez.

Estados recomendados da rodada:
- `SUGGESTIONS_OPEN`: participantes adicionam sugestões.
- `VOTING_OPEN`: votação habilitada.
- `CLOSED`: votação encerrada sem seleção (cancelada/arquivada).
- `SELECTED`: conteúdo vencedor definido.

O administrador do grupo controla a abertura da votação. Só poderá existir uma rodada nos estados `SUGGESTIONS_OPEN` ou `VOTING_OPEN` por grupo.

A unicidade deverá ser garantida no banco por índice único parcial ou mecanismo equivalente, não apenas pela interface.

## 15.4. Votos

- Um voto por usuário em cada rodada.
- O usuário poderá alterar o próprio voto enquanto `VOTING_OPEN`.
- Não poderá votar depois de a rodada ser encerrada.
- Mostrar resultado da votação aos participantes.
- O voto e o resultado são privados ao grupo.
- Não utilizar voto como sinal para recomendação pessoal.

## 15.5. Empate

Se houver empate:
1. O administrador poderá iniciar uma nova votação restrita aos títulos empatados; ou
2. O administrador poderá selecionar manualmente um dos empatados.

Toda resolução de empate deverá ficar registrada no histórico da rodada.

## 15.6. Conteúdo escolhido

Após a seleção, o grupo verá:
- Título.
- Pôster.
- Sinopse.
- Quem sugeriu.
- Resultado da votação.
- Status da seleção.

## 15.7. Registro de quem assistiu

Cada membro registra individualmente que assistiu ao título escolhido.

Após esse registro, os outros membros poderão visualizar:
- Que aquela pessoa assistiu.
- A nota pessoal do filme, se existente.
- Para série, a média pessoal dos episódios avaliados, se houver.
- Se não houver nota, exibir “Sem avaliação”.

Antes de registrar como assistido, a pessoa não terá nota revelada aos outros integrantes por meio do Clube do Filme.

Comentários pessoais não serão exibidos aos integrantes por padrão, mesmo após marcar como assistido.

Se a pessoa já havia assistido antes da escolha do grupo, poderá marcar “Já assisti” e liberar a visualização da nota conforme as mesmas regras.

## 15.8. Histórico

Exibir:
- Rodadas anteriores.
- Sugestões.
- Resultado.
- Conteúdo selecionado.
- Participantes que registraram que assistiram.
- Notas liberadas.

Não implementar chat, mural, feed ou comentários públicos.

---

# 16. Perfil e preferências

Rota `/app/perfil`.

Campos:
- Nome de exibição.
- E-mail Google (somente leitura).
- Região (padrão BR).
- Fuso horário (padrão `America/Sao_Paulo`).
- Plataformas de streaming.
- Preferência `OWN_PLATFORMS_ONLY` ou `ALLOW_OTHER_PLATFORMS`.
- Gêneros preferidos/bloqueados.
- Categorias de notificações.
- Gerenciamento de dispositivos push.

Permitir:
- Exportar dados pessoais (CSV/JSON).
- Solicitar exclusão de conta.
- Encerrar sessões/dispositivos, conforme suporte Better Auth.

---

# 17. Notificações

## 17.1. Categorias

- Acesso aprovado/código disponível.
- Novo episódio de série acompanhada.
- Nova votação do grupo.
- Resultado da votação.
- Conteúdo escolhido.
- Recomendações relevantes (opcional).

## 17.2. Preferências

O usuário poderá ligar/desligar categorias após entrar no app. A permissão global de notificações do navegador prevalece: se bloqueada, não enviar push.

## 17.3. Tipos

- Push nativo (quando disponível e autorizado).
- E-mail (para eventos transacionais e preferências habilitadas).

Não enviar notificações em excesso. Implementar deduplicação e idempotência.

## 17.4. Clique da notificação

O evento `notificationclick` do Service Worker deverá abrir a rota interna adequada, com validação de sessão e autorização. Não inserir códigos, tokens secretos ou dados sensíveis em URLs.

## 17.5. Verificação de novos episódios

Para suportar notificações de novos episódios, implementar uma rotina agendada diária (por exemplo, Vercel Cron) que: 

1. Consulte séries com status `WATCHING` e notificações de novos episódios habilitadas.
2. Atualize metadados/temporadas/episódios relevantes no TMDB.
3. Identifique episódios novos ou recém-lançados que ainda não tenham sido notificados ao usuário.
4. Crie um evento de notificação com chave idempotente (usuário + série + episódio + categoria).
5. Envie push e/ou e-mail conforme as preferências.
6. Registre sucesso ou falha e evite duplicidade em execuções repetidas.

A rotina deverá validar `CRON_SECRET` no servidor. Falhas do TMDB não podem disparar notificações falsas. A frequência diária poderá ser alterada futuramente.

---

# 18. Design System — CineLog

## 18.1. Direção visual

Dark Mode obrigatório, inspirado em salas de cinema.

A interface deve transmitir imersão e organização, com fundos grafite, superfícies em cinza chumbo e cores semânticas para avaliação e ações. Os pôsteres devem ser o foco visual dos cards.

## 18.2. Tokens de cor

### Fundo e superfícies

| Token CSS | Valor | Uso |
|---|---|---|
| `--bg-primary` | `#0D0E12` | Fundo geral. |
| `--bg-surface` | `#181A20` | Cards, modais, bottom navigation. |
| `--bg-elevated` | `#22252E` | Hover, inputs, badges, superfícies elevadas. |
| `--border-subtle` | `#272A34` | Bordas e divisores, inclusive contorno de pôsteres. |

### Texto

| Token CSS | Valor | Uso |
|---|---|---|
| `--text-primary` | `#F4F4F6` | Títulos e textos de alto contraste. |
| `--text-secondary` | `#9BA1A6` | Ano, duração, gênero, sinopse e metadados. |
| `--text-muted` | `#5C626A` | Placeholder e ícones inativos. |

### Ações e destaques

| Token CSS | Valor | Uso |
|---|---|---|
| `--accent-rating` | `#F5C518` | Estrelas, notas e favoritos. |
| `--status-watched` | `#00E054` | Assistido, checkmarks e barras de progresso. |
| `--status-watchlist` | `#3B82F6` | Lista de desejos e links ativos. |
| `--status-danger` | `#EF4444` | Exclusões, erros e ações destrutivas. |

## 18.3. Regras visuais

- Aplicar Dark Mode como tema padrão e único na primeira versão.
- Cards de conteúdo devem destacar o pôster e limitar metadados a informações essenciais.
- Contorno padrão dos pôsteres: `1px solid var(--border-subtle)`.
- Não usar gradientes fortes ou brilho exagerado.
- Dourado deve ser reservado à avaliação/favoritos.
- Verde deve indicar estado assistido/concluído.
- Azul deve indicar lista de desejos/ação de assistir depois.
- Vermelho deve ficar restrito a ações destrutivas e erros.

## 18.4. Estados de botão

**Assistido:**
- Inativo: contorno discreto.
- Ativo: preenchimento verde sólido ou translúcido.
- Ícone de check.
- Rótulo acessível que não dependa somente da cor.

**Quero assistir:**
- Inativo: contorno discreto.
- Ativo: azul sólido ou translúcido.
- Ícone de bookmark/plus.

**Avaliação:**
- Estrelas douradas.
- Seleção de meio ponto.
- Permitir teclado e leitores de tela.
- Mostrar valor numérico além das estrelas.

**Remover:**
- Vermelho e confirmação para ações irreversíveis.

## 18.5. Tipografia e espaçamento

- Estabelecer escala tipográfica consistente para cabeçalho, título, corpo, metadados e rótulos.
- Priorizar legibilidade sobre compactação extrema.
- Usar espaçamento consistente baseado em múltiplos de 4 px.
- Manter foco visual nos pôsteres, sem sobrecarregar cards com texto.

## 18.6. Responsividade

Mobile-first.

Desktop:
- Sidebar ou navegação superior.
- Grades de pôsteres com múltiplas colunas.
- Layout de detalhes com hero e colunas de conteúdo.

Mobile:
- Bottom navigation para as áreas principais.
- Cards compactos.
- Ações de registro próximas ao conteúdo.
- Bottom sheets/drawers para ações rápidas quando fizer sentido.
- Alvos de toque adequados.

## 18.7. Acessibilidade

- Contraste de texto conforme WCAG AA sempre que possível.
- Não usar apenas cor para transmitir status.
- Foco visível.
- Navegação por teclado.
- Labels e descrições acessíveis.
- Imagens com alt apropriado; pôster pode usar título como descrição.
- Respeitar `prefers-reduced-motion`.
- Validar o contraste das cores definidas, especialmente `text-muted` sobre os fundos escuros; se não atingir o contraste mínimo, manter o token original apenas para elementos decorativos/inativos e usar uma variante acessível para texto informativo sem alterar a paleta semântica principal.

---

# 19. Modelo de dados conceitual

A IA deverá produzir o schema Prisma completo e migrations. A lista abaixo define as entidades e regras necessárias; não é necessário copiar literalmente os nomes se houver justificativa, mas os relacionamentos e invariantes devem ser mantidos.

## 19.1. Modelos de autenticação

Better Auth gerencia os modelos necessários, como:
- `User`.
- `Account`.
- `Session`.
- `Verification` (se exigido pela configuração/versão).

Não duplicar tabelas de autenticação manualmente sem necessidade.

Adicionar campos de perfil e papel ao usuário conforme integração oficial.

## 19.2. Acesso

### `AccessRequest`
- `id`.
- `emailNormalized` (único enquanto houver solicitação ativa, conforme regra de domínio).
- `emailOriginal`.
- `status`.
- `requestedAt`.
- `approvedAt`.
- `rejectedAt`.
- `activatedAt`.
- `firstLoginAt`.
- `revokedAt`.
- `createdAt`.
- `updatedAt`.

### `AccessCode`
- `id`.
- `accessRequestId`.
- `codeHash`.
- `createdAt`.
- `expiresAt`.
- `consumedAt`.
- `invalidatedAt`.
- `createdByAdminId`.

Garantir somente um código vigente não consumido por solicitação.

## 19.3. Push e notificações

### `PushSubscription`
- `id`.
- `userId` opcional.
- `accessRequestId` opcional.
- `endpoint` único.
- `p256dh`.
- `auth`.
- `consentCodeInNotification` boolean.
- `createdAt`.
- `lastUsedAt`.
- `revokedAt`.

Uma subscription pré-login terá `accessRequestId`; após ativação poderá ser vinculada ao usuário. Uma subscription nunca deverá ficar vinculada a dois usuários simultaneamente.

### `NotificationPreference`
- `userId`.
- `category`.
- `pushEnabled`.
- `emailEnabled`.

### `NotificationDelivery`
- `id`.
- `userId` ou `accessRequestId`.
- `channel` (`PUSH`, `EMAIL`).
- `category`.
- `status`.
- `providerMessageId`.
- `errorCode` não sensível.
- `createdAt`.
- `sentAt`.

Não persistir o payload secreto do código em logs de entrega.

## 19.4. Catálogo

### `Media`
- `id` interno.
- `tmdbId`.
- `mediaType` (`MOVIE`, `TV`).
- campos de metadados cacheados.
- `voteAverage`.
- `voteCount`.
- `metadataFetchedAt`.
- `createdAt`.
- `updatedAt`.

Unique composto: (`mediaType`, `tmdbId`).

### `Season`
- referência à série.
- `tmdbId` quando disponível.
- `seasonNumber`.
- metadados.

Unique: (`seriesMediaId`, `seasonNumber`).

### `Episode`
- referência à série e temporada.
- `tmdbId`.
- `seasonNumber`.
- `episodeNumber`.
- título, sinopse, data, imagem, notas TMDB.

Unique por identificador TMDB quando disponível e/ou por série/temporada/episódio.

### `StreamingProvider`
- `tmdbProviderId`.
- nome.
- logo.
- região.
- ativo.

## 19.5. Biblioteca

### `UserMedia`
Relaciona usuário e `Media`.

Campos conceituais:
- `userId`.
- `mediaId`.
- `status` (para filme: `WATCHED` ou `WANT_TO_WATCH`; para série: status de acompanhamento).
- `watchedAt` (filme).
- `startedAt` (série, opcional).
- `completedAt` (série, opcional).
- `ratingHalfSteps` (filme, nullable; séries devem manter null).
- `review` (comentário pessoal de filme; para séries não é nota geral nem comentário global nesta versão).
- timestamps.

Unique (`userId`, `mediaId`).

### `EpisodeWatch`
- `userId`.
- `episodeId`.
- `watchedAt`.
- `ratingHalfSteps` nullable.
- `review` nullable.
- timestamps.

Unique (`userId`, `episodeId`).

A IA deverá assegurar que a média da série seja calculada a partir de `EpisodeWatch.ratingHalfSteps`, ignorando null.

## 19.6. Preferências e lista

### `UserPlatform`
- `userId`.
- `streamingProviderId`.

Unique (`userId`, `streamingProviderId`).

### `UserPreference`
- `userId`.
- `region`.
- `locale`.
- `timezone`.
- `availabilityMode`.

### `UserGenrePreference`
- `userId`.
- `genreId` TMDB.
- `preferenceType` (`INCLUDE`, `EXCLUDE`).

### `UserNotInterested`
- `userId`.
- `mediaId`.
- `createdAt`.

Unique (`userId`, `mediaId`).

## 19.7. Rankings

### `TopList`
- `id`.
- `userId`.
- `type` (`LIFETIME`, `YEARLY`).
- `year` nullable.
- `title`.
- `createdAt`.
- `updatedAt`.

### `TopListItem`
- `topListId`.
- `mediaId`.
- `position`.

Unique (`topListId`, `position`) e impedir duplicidade de media dentro da mesma lista.

Top 10 anual poderá ser calculado dinamicamente e cacheado; não armazenar como ranking manual sem necessidade.

## 19.8. Clube do Filme

### `ClubGroup`
- `id`.
- `name`.
- `description`.
- `createdByUserId`.
- `createdAt`.
- `status`.

### `ClubMember`
- `groupId`.
- `userId`.
- `role` (`OWNER`, `MEMBER`).
- `joinedAt`.
- `leftAt`.

Unique de associação ativa por grupo/usuário.

### `ClubInvite`
- `groupId`.
- `tokenHash`.
- `expiresAt` opcional.
- `revokedAt`.
- `createdByUserId`.

### `ClubVotingRound`
- `groupId`.
- `status`.
- `createdByUserId`.
- `openedAt`.
- `votingOpenedAt`.
- `closedAt`.
- `selectedSuggestionId` opcional.

Garantir uma única rodada ativa por grupo usando índice parcial no PostgreSQL ou estratégia equivalente.

### `ClubSuggestion`
- `roundId`.
- `mediaId`.
- `suggestedByUserId`.
- `createdAt`.
- `status`.

Impedir duplicidade de mídia na rodada. Limite de duas sugestões ativas por usuário/rodada deverá ser garantido transacionalmente no servidor.

### `ClubVote`
- `roundId`.
- `userId`.
- `suggestionId`.
- `createdAt`.
- `updatedAt`.

Unique (`roundId`, `userId`) para um voto por participante.

### `ClubPickWatch`
- `groupPickId` ou referência equivalente à sugestão selecionada.
- `userId`.
- `watchedAt`.

Unique (`groupPickId`, `userId`). A nota exibida será buscada na biblioteca pessoal depois que esse registro existir.

## 19.9. Compartilhamento

### `ShareLink`
- `id`.
- `tokenHash`.
- `ownerUserId`.
- tipo de recurso.
- referência do conteúdo/lista.
- `includeRating` boolean.
- `includeReview` boolean.
- `expiresAt` opcional.
- `revokedAt`.
- timestamps.

Não persistir em snapshot comentários ou notas sem necessidade; resolver o dado autorizado no momento da consulta e respeitar a revogação.

## 19.10. Auditoria e rate limit

### `AdminAuditLog`
Armazenar ator, ação, entidade, entidadeId, timestamp, resultado e metadados sem dados secretos.

### `RateLimitAttempt`
Armazenar buckets ou tentativas necessárias para limitar solicitações e tentativas de código em ambiente serverless. Não usar memória local de uma Function como única proteção.

---

# 20. Rotas e telas esperadas

A IA poderá ajustar os caminhos, mas todas as áreas funcionais abaixo precisam existir.

## 20.1. Públicas

| Rota | Tela |
|---|---|
| `/` | Apresentação do CineLog e acesso/solicitação. |
| `/solicitar-acesso` | Formulário de solicitação. |
| `/entrar` | Login Google. |
| `/ativar` | Informar código após autenticação Google. |
| `/compartilhar/[token]` | Página pública controlada por ShareLink. |
| `/creditos` | Créditos TMDB e informações do produto. |

## 20.2. Usuário

| Rota | Tela |
|---|---|
| `/app` | Dashboard pessoal. |
| `/app/biblioteca` | Filmes e séries do usuário. |
| `/app/titulo/[type]/[tmdbId]` | Detalhes e ações do conteúdo. |
| `/app/proximos-episodios` | Próximo episódio de cada série. |
| `/app/lista-desejos` | Lista de desejos. |
| `/app/recomendacoes` | Você pode gostar. |
| `/app/top-10` | Top 10 da vida e do ano. |
| `/app/clube` | Grupos do usuário. |
| `/app/clube/[groupId]` | Detalhe, votação e histórico do grupo. |
| `/app/perfil` | Preferências, plataformas e notificações. |

## 20.3. Administração

| Rota | Tela |
|---|---|
| `/admin` | Dashboard. |
| `/admin/solicitacoes` | Gerenciar pedidos e códigos. |
| `/admin/usuarios` | Gerenciar usuários. |
| `/admin/grupos` | Gerenciar grupos. |
| `/admin/auditoria` | Logs de ações. |

## 20.4. Estados que todas as telas devem contemplar

- Loading/skeleton.
- Erro recuperável.
- Estado vazio com explicação e CTA.
- Sem conexão quando relevante.
- Sem permissão.
- Conteúdo removido/indisponível.
- Paginação ou carregamento incremental quando a coleção crescer.

---

# 21. Regras de negócio consolidadas

| ID | Regra |
|---|---|
| BR-001 | Somente Google OAuth é permitido. |
| BR-002 | Login não significa autorização; é necessário Access Grant ativo. |
| BR-003 | Código tem exatamente 8 caracteres alfanuméricos. |
| BR-004 | Código fica vinculado ao e-mail normalizado aprovado. |
| BR-005 | Código expira em 168 horas após aprovação. |
| BR-006 | Código só pode ser utilizado uma vez. |
| BR-007 | Código expirado ou consumido não pode ativar acesso. |
| BR-008 | Notificação push é opcional e nunca bloqueia o acesso. |
| BR-009 | Entrega do código por push exige consentimento explícito para conteúdo sensível na notificação. |
| BR-010 | Nota pessoal de filme/episódio aceita 0–5 em passos de 0,5. |
| BR-011 | Nota zero é diferente de ausência de nota. |
| BR-012 | Série não possui nota geral manual. |
| BR-013 | Média pessoal da série usa somente episódios avaliados. |
| BR-014 | Próximo episódio é o primeiro episódio lançado não assistido na sequência. |
| BR-015 | Série pausada, concluída ou abandonada não aparece em “Próximos episódios”. |
| BR-016 | Série `DROPPED` não entra em recomendações. |
| BR-017 | Brasil é a região padrão. |
| BR-018 | Recomendações respeitam preferências de gêneros e plataformas. |
| BR-019 | Dados de outros usuários do CineLog não podem influenciar recomendação pessoal. |
| BR-020 | Top 10 anual usa o ano local de `watchedAt`. |
| BR-021 | Compartilhamento não inclui nota/comentário por padrão. |
| BR-022 | Compartilhamento de comentário exige autorização explícita. |
| BR-023 | Grupo é privado e só membros ativos podem acessar seus dados. |
| BR-024 | Uma única rodada de votação pode estar ativa por grupo. |
| BR-025 | Cada participante pode ter até duas sugestões ativas por rodada. |
| BR-026 | Cada participante pode ter um voto por rodada e pode alterar o próprio voto antes do fechamento. |
| BR-027 | Nota do membro no Clube do Filme só aparece depois de registrar que assistiu. |
| BR-028 | Comentário pessoal não é mostrado no Clube do Filme por padrão. |
| BR-029 | Admin global não é concedido pelo cliente. |
| BR-030 | Operações sensíveis devem ser autorizadas no servidor e, quando necessário, executadas em transação. |

---

# 22. Segurança, privacidade e proteção de dados

## 22.1. Controle de autorização

- Validar sessão Better Auth no servidor.
- Validar Access Grant ativo em toda ação privada.
- Validar papel ADMIN em cada ação administrativa.
- Validar membership antes de cada leitura ou mutação de grupo.
- Validar ownerUserId em registros pessoais.
- Validar token e permissões em links de compartilhamento.

## 22.2. Secrets

- Secrets somente em variáveis de ambiente server-side.
- Nunca usar `NEXT_PUBLIC_` em chaves privadas.
- Não enviar token TMDB, Resend API Key, VAPID private key, Better Auth secret ou access-code pepper ao cliente.
- Não commitar `.env` real.
- Criar `.env.example` com nomes e valores placeholder.

## 22.3. Códigos de acesso

- Gerar com CSPRNG.
- Armazenar hash/HMAC.
- Não gravar em logs.
- Não colocar em URL.
- Rate limit.
- Consumo atômico.
- Invalidação de códigos anteriores ao reemitir.

## 22.4. Dados pessoais

- Comentários são privados por padrão.
- Notas são privadas por padrão.
- Não permitir acesso cruzado a registros privados por alteração de IDs no navegador.
- Exportação e exclusão de conta deverão respeitar a propriedade de dados.
- A exclusão de usuário deverá remover ou anonimizar dados pessoais conforme as regras legais e dependências de integridade.

## 22.5. Dados de grupo

- Todas as consultas devem filtrar por membership ativo.
- Convites devem usar token aleatório e revogável.
- Não confiar apenas em IDs de grupo fornecidos pelo cliente.
- Notas individuais só ficam visíveis após ClubPickWatch.

## 22.6. Dados TMDB

- API token somente no servidor.
- Cache e tratamento de rate limit.
- Atribuição visível conforme os termos TMDB.
- Não sugerir endosso do CineLog pelo TMDB.

## 22.7. Auditoria e logs

Logs não devem incluir:
- Códigos de acesso.
- Chaves de API.
- Tokens OAuth.
- VAPID private key.
- Comentários pessoais.
- Conteúdo de notificações sensíveis.

---

# 23. Variáveis de ambiente

Criar `.env.example` com pelo menos os nomes abaixo, sem secrets reais.

```dotenv
# Application
NEXT_PUBLIC_APP_URL=http://localhost:3000
NODE_ENV=development

# Better Auth
BETTER_AUTH_SECRET=replace-with-a-long-random-secret
BETTER_AUTH_URL=http://localhost:3000
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=

# Admin bootstrap (comma-separated normalized e-mails)
ADMIN_BOOTSTRAP_EMAILS=

# Neon / PostgreSQL
DATABASE_URL=
DATABASE_URL_UNPOOLED=

# Access code security
ACCESS_CODE_PEPPER=

# TMDB (server only)
TMDB_API_READ_ACCESS_TOKEN=
TMDB_LANGUAGE=pt-BR
TMDB_REGION=BR

# Resend
RESEND_API_KEY=
EMAIL_FROM=CineLog <no-reply@example.com>

# Web Push / VAPID
NEXT_PUBLIC_VAPID_PUBLIC_KEY=
VAPID_PRIVATE_KEY=
VAPID_SUBJECT=mailto:admin@example.com

# Optional scheduled tasks
CRON_SECRET=
```

A IA deverá validar que variáveis obrigatórias existem na inicialização e apresentar erro de configuração claro sem exibir o valor de secrets.

---

# 24. Testes obrigatórios

A implementação deverá incluir testes unitários, integração e E2E. Os nomes de ferramentas podem ser ajustados, mas a cobertura funcional abaixo é obrigatória.

## 24.1. Autenticação e autorização

- Visitante não acessa rotas privadas.
- Usuário Google sem aprovação não acessa o app.
- Conta com e-mail diferente não usa convite.
- Código válido ativa acesso.
- Código expirado é recusado.
- Código usado é recusado.
- Código antigo é recusado após reemissão.
- Dois resgates simultâneos não conseguem consumir o mesmo código.
- Usuário comum não acessa `/admin` nem endpoints administrativos.
- Usuário revogado perde acesso a novas operações e sessões são invalidadas.

## 24.2. PWA e push

- Manifest é servido corretamente.
- Service Worker é registrado.
- Usuário pode negar permissão sem bloquear o app.
- Subscription válida é persistida.
- Push pré-login fica ligada à solicitação correta.
- Falha de push gera fallback conforme configuração.
- Endpoint 404/410 invalida subscription.
- Código não aparece em URL ou logs.
- Código só é incluído no push se houver consentimento específico.
- A rotina agendada de novos episódios não envia notificações duplicadas.
- Rotina agendada rejeita chamadas sem `CRON_SECRET` válido.

## 24.3. Catálogo

- Pesquisa distingue filme e série.
- IDs com tipos diferentes não colidem.
- Metadados TMDB são cacheados.
- Falha TMDB não remove dados pessoais.
- Nota TMDB é exibida separada da nota pessoal.
- Créditos TMDB estão visíveis.

## 24.4. Biblioteca e avaliações

- Nota 0 é salva corretamente.
- Nota 0,5 é salva corretamente.
- Valores negativos ou acima de 5 são rejeitados.
- Valores que não sejam múltiplos de 0,5 são rejeitados.
- `null` permanece sem avaliação.
- Média de série ignora episódios sem nota.
- Alterar ou remover avaliação recalcula a média.
- Acesso a registro de outro usuário é negado.

## 24.5. Próximos episódios

- Primeiro episódio pendente é mostrado.
- Lacuna em episódio anterior é respeitada.
- Episódio futuro não aparece como disponível.
- Série pausada/concluída/abandonada não aparece na lista principal.
- Marcar episódio avança a lista.

## 24.6. Recomendações

- Filmes já assistidos são excluídos.
- Itens da lista de desejos são excluídos.
- Séries abandonadas são excluídas.
- “Não tenho interesse” persiste.
- `OWN_PLATFORMS_ONLY` não mostra disponibilidade desconhecida como se fosse permitida.
- Nenhum dado de outro usuário CineLog entra no algoritmo.

## 24.7. Top 10

- Top 10 da vida permite no máximo 10 títulos e permite reordenação.
- Top 10 anual usa timezone do usuário e `watchedAt`.
- Média anual de série considera apenas episódios avaliados naquele ano.
- Ranking aceita menos de 10 títulos.
- Critérios de desempate são determinísticos.

## 24.8. Compartilhamento

- Link sem opção de nota não exibe nota.
- Link sem opção de comentário não exibe comentário.
- Link com comentário exibe aviso antes da criação.
- Link revogado deixa de funcionar.
- Link expirado deixa de funcionar.
- Dados privados não aparecem em Open Graph.

## 24.9. Clube do Filme

- Não é possível abrir duas rodadas ativas no mesmo grupo.
- Participante não consegue adicionar terceira sugestão ativa.
- Duplicidade de título na rodada é recusada.
- Um participante só tem um voto por rodada.
- O usuário pode alterar o próprio voto enquanto a votação está aberta.
- Voto após fechamento é recusado.
- Não membro não acessa conteúdo do grupo.
- Nota não é exibida antes do participante registrar que assistiu.
- Comentário pessoal não aparece no grupo por padrão.

---

# 25. Critérios de aceite por módulo

Um módulo só será considerado concluído quando:

1. A interface estiver implementada e responsiva.
2. O estado vazio, loading, erro e sucesso estiverem contemplados.
3. Formulários tiverem validação Zod.
4. Mutação e leitura tiverem proteção de autorização no servidor.
5. As regras de negócio estiverem em serviços testáveis.
6. Houver testes dos caminhos positivos e negativos.
7. Houver tratamento para erros de API/banco.
8. Não houver secrets no client bundle.
9. Não houver botões ou opções sem ação real.
10. O módulo estiver documentado quando depender de configuração externa.

---

# 26. Plano de implementação por fases

Todas as funcionalidades deste PRD fazem parte do escopo completo. As fases representam ordem de construção, não cancelamento de requisitos.

## Fase 0 — Preparação

Entregas:
- Criar projeto Next.js + TypeScript.
- Instalar e configurar stack.
- Configurar lint, format e testes.
- Configurar `.env.example`.
- Configurar Neon e Prisma.
- Criar documentação de setup local.
- Criar pipeline de build/teste.

Critério de saída:
- Aplicação sobe localmente.
- Banco conecta.
- Prisma gera client e executa migration inicial.
- Build Vercel-compatible passa.

## Fase 1 — Autenticação e acesso

Entregas:
- Better Auth + Google OAuth.
- Papéis USER/ADMIN.
- Bootstrap seguro do primeiro admin.
- Solicitação de acesso.
- Código de 8 caracteres e validade de 7 dias.
- Ativação.
- Revogação.
- Painel admin de solicitações.
- Resend + React Email.
- Auditoria.

Critério de saída:
- Fluxo de solicitação, aprovação, código, primeiro login, expiração e revogação passa nos testes E2E.

## Fase 2 — Catálogo e biblioteca

Entregas:
- Cliente TMDB server-side.
- Busca de filme/série.
- Cache de metadados.
- Detalhes do título.
- Nota geral TMDB.
- Filmes assistidos.
- Episódios assistidos.
- Notas e comentários.
- Média pessoal da série.
- Lista de desejos.
- Status de séries.
- Próximos episódios.

Critério de saída:
- Fluxo completo de pesquisa, detalhe, registro e edição funcional.

## Fase 3 — PWA e notificações

Entregas:
- Manifest e ícones.
- Serwist/Service Worker.
- Fallback offline.
- Push subscriptions.
- VAPID/web-push.
- Envio de código por push com consentimento.
- E-mail como fallback.
- Preferências e remoção de dispositivos.

Critério de saída:
- Instalação e push testados em navegadores suportados; fallback validado nos não suportados.

## Fase 4 — Plataformas e recomendações

Entregas:
- Plataformas Brasil via TMDB.
- Preferências de plataformas.
- Região.
- Preferências de gênero.
- Recomendação personalizada.
- “Não tenho interesse”.

Critério de saída:
- Regras de exclusão e preferência comprovadas por testes.

## Fase 5 — Top 10 e compartilhamento

Entregas:
- Top 10 da vida.
- Top 10 do ano.
- Links compartilháveis.
- Opções de nota/comentário.
- Revogação/expiração.
- Páginas com Open Graph.

Critério de saída:
- Regras de privacidade e ranking validadas por testes.

## Fase 6 — Clube do Filme

Entregas:
- Criação e gerenciamento de grupos.
- Convites.
- Rodadas.
- Limite de duas sugestões.
- Votação.
- Desempate.
- Conteúdo escolhido.
- Registro de quem assistiu.
- Notas liberadas.
- Histórico.

Critério de saída:
- Fluxo completo validado com múltiplos usuários de teste.

## Fase 7 — Polimento e entrega

Entregas:
- Acessibilidade.
- Responsividade final.
- Testes E2E completos.
- Otimização de performance.
- Logs e monitoramento.
- Backup/exportação.
- Retrospectiva anual.
- Favoritos e filtros avançados, se aprovados para a entrega final.
- Deploy produção.

Critério de saída:
- Checklist de produção completo e documentação de operação entregue.

---

# 27. Instruções específicas para a IA de desenvolvimento

A IA deverá seguir estas regras de execução:

1. **Planejar antes de codificar:** produzir um plano por fase e atualizar o checklist de execução.
2. **Não construir apenas o frontend:** persistência, autorização e regras de negócio são parte do requisito.
3. **Consultar documentação atual:** especialmente Better Auth, Prisma, Neon, Serwist, shadcn/Base UI, TMDB e Resend.
4. **Fixar versões compatíveis:** não usar automaticamente `latest` quando houver incompatibilidade entre versões major.
5. **Não improvisar credenciais:** criar `.env.example` e informar quais credenciais o proprietário deverá configurar.
6. **Não inventar catálogo:** usar TMDB real; mocks somente em testes.
7. **Não simular push:** implementar subscription, VAPID, Service Worker e envio de verdade, ou declarar claramente o bloqueio de configuração.
8. **Não simular e-mail:** usar Resend real quando credenciais estiverem configuradas; em desenvolvimento, permitir modo de teste claramente identificado.
9. **Não desabilitar segurança para facilitar teste:** criar seed de usuário admin e fixtures de teste.
10. **Não expor o código de acesso:** nem em logs, URLs, analytics ou consultas comuns do painel.
11. **Não usar localStorage como banco de dados:** apenas preferências efêmeras não sensíveis podem ficar no navegador.
12. **Não usar cache público para dados privados:** garantir separação por usuário e sessão.
13. **Aplicar transações:** em resgate de código, votos, limite de sugestões e criação de rodada.
14. **Criar índices e constraints:** não depender só de validação na tela.
15. **Não introduzir rede social:** qualquer ideia de feed, seguidores, chat ou comentário público está fora do escopo.
16. **Manter design tokens centralizados:** não espalhar hex codes arbitrários em componentes.
17. **Finalizar cada fase com testes e resumo:** arquivos criados, variáveis necessárias, migrations, testes e pendências reais.
18. **Não declarar concluído sem comprovação:** se um provedor exige credencial que ainda não foi fornecida, marcar como bloqueio de integração e entregar o restante funcional.
19. **Manter este PRD como fonte de verdade:** qualquer divergência deve ser registrada e justificada antes de alterar comportamento.

## 27.1. Entregáveis que a IA deve produzir

- Código-fonte completo.
- `README.md` com setup local e deploy.
- `.env.example`.
- Schema Prisma e migrations.
- Seed do administrador inicial por meio seguro.
- Documentação do fluxo de acesso.
- Documentação de integração TMDB.
- Documentação de configuração PWA/VAPID.
- Templates React Email.
- Testes unitários, integração e E2E.
- Instruções de deploy Vercel.
- Checklist de produção.

---

# 28. Checklist de configuração externa

O proprietário precisará fornecer ou configurar:

- [ ] Projeto/conta Neon e URLs de conexão.
- [ ] Projeto Google Cloud com OAuth Client ID e Client Secret.
- [ ] Lista de e-mails administrativos iniciais.
- [ ] TMDB API Read Access Token.
- [ ] Conta Resend e domínio remetente verificado.
- [ ] Chaves VAPID para Web Push.
- [ ] Projeto Vercel e domínio de produção.
- [ ] Variáveis de ambiente em Development, Preview e Production.

A IA deverá documentar cada passo sem solicitar que o proprietário envie secrets diretamente no chat.

---

# 29. Referências oficiais

As referências abaixo são a fonte de consulta técnica. A IA deverá conferir se houve mudanças antes de implementar.

## Next.js e Vercel
- Next.js: https://nextjs.org/docs
- Vercel Environments: https://vercel.com/docs/deployments/environments
- Vercel Environment Variables: https://vercel.com/docs/environment-variables

## Better Auth
- Better Auth: https://better-auth.com/docs
- Google OAuth: https://better-auth.com/docs/authentication/google
- Next.js integration: https://better-auth.com/docs/integrations/next
- Prisma adapter: https://better-auth.com/docs/adapters/prisma
- Admin plugin: https://better-auth.com/docs/plugins/admin

## Neon e Prisma
- Neon + Prisma: https://neon.com/docs/guides/prisma
- Prisma ORM: https://www.prisma.io/docs

## UI e formulários
- shadcn/ui: https://ui.shadcn.com/docs
- shadcn Base UI: https://ui.shadcn.com/docs/changelog/2026-07-base-ui-default
- Base UI: https://base-ui.com/
- React Hook Form: https://react-hook-form.com/
- Zod: https://zod.dev/

## PWA e notificações
- Serwist: https://serwist.pages.dev/docs
- Serwist Next.js: https://serwist.pages.dev/docs/next
- MDN Push API: https://developer.mozilla.org/en-US/docs/Web/API/Push_API
- MDN Notifications API: https://developer.mozilla.org/en-US/docs/Web/API/Notifications_API

## E-mail
- Resend com Next.js: https://resend.com/nextjs
- Resend API: https://resend.com/docs
- React Email: https://react.email/docs

## TMDB
- Getting Started: https://developer.themoviedb.org/docs/getting-started
- API Reference: https://developer.themoviedb.org/reference/intro/getting-started
- Append to Response: https://developer.themoviedb.org/docs/append-to-response
- FAQ e atribuição: https://developer.themoviedb.org/docs/faq

---

# 30. Definição final do produto

CineLog é uma biblioteca pessoal de filmes e séries, com acompanhamento de episódios, avaliações privadas, recomendações controladas pelo usuário e grupos familiares para escolher o próximo conteúdo.

A experiência principal deve ser rápida e agradável:

**Encontrar → Assistir → Registrar → Avaliar → Acompanhar → Descobrir o próximo.**

A privacidade é o padrão. O compartilhamento é uma decisão explícita do usuário. O Clube do Filme é uma colaboração privada, não uma rede social.

O documento define o escopo funcional e técnico para a IA construir o produto ponta a ponta, fase por fase, com segurança, persistência, testes e integração real dos serviços escolhidos.

---

## Histórico de versões

| Versão | Alterações |
|---|---|
| 1.0 | Visão inicial, funcionalidades pessoais, painel admin e Clube do Filme. |
| 1.1 | Decisões: região Brasil; compartilhamento de dados do título por padrão; uma votação ativa por grupo; séries avaliadas por episódio e média calculada automaticamente. |
| 1.2 | Stack Better Auth, Neon, Prisma, React Hook Form, Zod, shadcn/Base UI, Serwist, Resend, React Email, Vercel; TMDB; PWA e design system Dark Mode. |
| 1.3 | Especificação pronta para IA: fluxos detalhados, regras de negócio, modelo conceitual de dados, rotas, segurança, testes, critérios de aceite, compatibilidade Prisma/Neon e instruções de implementação. |
