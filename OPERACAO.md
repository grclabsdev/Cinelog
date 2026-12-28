# CineLog — Operação

Guia para quem mantém o CineLog em produção (Vercel + Neon). Setup e variáveis estão no [README](README.md).

## Deploy

1. `main` (ou a branch de produção configurada na Vercel) recebe o merge → a Vercel roda `pnpm build` (`prisma generate && next build`).
2. **Migrations antes do deploy que depende delas:** `pnpm db:migrate` com `DATABASE_URL_UNPOOLED` do ambiente alvo. As migrations são só aditivas até aqui (`0001_init`, `0002_lifetime_top_unique`).
3. Depois do deploy: `GET /api/health` deve responder `200 {"ok":true}`.
4. Usuários com o app aberto recebem o aviso “Nova versão disponível” (service worker não troca sozinho no meio do uso).

Rollback: na Vercel, *Instant Rollback* para o deploy anterior. Migration já aplicada não é revertida automaticamente; como são aditivas, o código anterior continua funcionando.

## Monitoramento

| O quê | Onde |
|---|---|
| Uptime | Monitor externo (UptimeRobot, Better Stack, Vercel Checks) em `GET /api/health` a cada 1–5 min. `503` = app no ar mas banco inacessível ou env faltando. A resposta nunca traz detalhes. |
| Erros de servidor | Vercel → Logs, filtro `level:error`. Cada erro é uma linha JSON (`src/instrumentation.ts`) com `digest`, rota e tipo — sem query string, headers, corpo ou dados de usuário. |
| Erro relatado por usuário | A tela de erro mostra “Código para suporte”. Procure esse valor no campo `digest` dos logs. |
| Banco | Neon → Monitoring (conexões, CPU, armazenamento). |
| Envios | Admin → Solicitações mostra o status por canal; tabela `NotificationDelivery` guarda o histórico (sem o código). Resend → Logs para e-mails. |
| Ações administrativas | Admin → Auditoria (`AdminAuditLog`). |

Env faltando ou inválida aparece nos logs como `Configuração inválida do CineLog. Verifique o .env (...)`, só com os nomes das variáveis.

## Backup e restauração

- **Banco inteiro:** o Neon guarda histórico (PITR) conforme o plano. Para restaurar: Neon → Branches → criar branch a partir de um ponto no tempo → validar → apontar `DATABASE_URL*` para ela (ou fazer *reset from parent*). Teste uma restauração ao menos uma vez antes de precisar.
- **Cópia lógica periódica (recomendada):** `pg_dump "$DATABASE_URL_UNPOOLED" -Fc -f cinelog-$(date +%F).dump`, guardada fora da Neon. Restaurar com `pg_restore -d <url-vazia> cinelog-AAAA-MM-DD.dump`.
- **Por usuário:** Perfil → “Exportar meus dados” baixa um JSON com biblioteca, notas, comentários, episódios, Top 10, preferências, links e grupos (`/api/exportar`, limite de 10 por hora). Não inclui tokens, códigos nem dados de outras pessoas.
- Dados do TMDB não precisam de backup: `Media`/`Episode` são cópias de catálogo e são recarregadas sob demanda.

## Rotinas e incidentes

| Situação | O que fazer |
|---|---|
| Pessoa não deveria mais ter acesso | Admin → Solicitações → Revogar. Sessões são derrubadas na hora; links compartilhados dela param de funcionar. |
| Código vazou | Admin → “Gerar novo código” (invalida o anterior). |
| Grupo com problema | Admin → Grupos → Suspender (registrado na auditoria). Reativar devolve tudo. |
| `BETTER_AUTH_SECRET` vazou | Gere outro e troque na Vercel: todas as sessões caem (todos entram de novo com Google). |
| `ACCESS_CODE_PEPPER` trocado | Códigos pendentes deixam de valer; reemita os aprovados ainda não ativados. Usuários ativos não são afetados. |
| Par VAPID trocado | Inscrições push antigas deixam de funcionar; cada pessoa reativa notificações no Perfil. |
| TMDB fora do ar / limite | Biblioteca continua com a cópia local; busca, detalhes novos e recomendações mostram estado de erro. Nada a fazer além de aguardar. |
| Resend fora / sem chave | Admin vê “e-mail não enviado” e copia o código manualmente para a pessoa. |
| Tabela `RateLimitAttempt` crescendo | Pode apagar janelas antigas: `DELETE FROM "RateLimitAttempt" WHERE "windowStart" < now() - interval '2 days';` |

## Testes

- `pnpm test` — regras de negócio (Vitest): notas, código de acesso, episódios, recomendações, Top 10/retrospectiva, privacidade de links, Clube.
- `pnpm test:e2e` — Playwright no Chrome instalado contra `next start` (rode `pnpm build` antes): páginas públicas, proteção de rotas, convite após login, acessibilidade básica, PWA, headers, desktop e mobile.
- Não cobertos por automação: fluxos logados. Dá para percorrê-los sem Google com `pnpm dev:local` (contas Admin, Ana e Beto). Roteiro manual antes de cada release grande:
  1. Solicitar acesso → aprovar no admin → entrar com Google → ativar código → configurar.
  2. Registrar filme com nota e comentário; marcar episódios; ver Próximos e média da série.
  3. Top 10 da vida (adicionar, reordenar) e do ano; criar link com e sem nota; abrir em aba anônima; revogar.
  4. Clube com duas contas: convite, 2 sugestões cada (a 3ª é recusada), votar, trocar voto, encerrar, empate, “Já assisti” e nota liberada.
  5. Instalar o PWA (Android e iOS ≥ 16.4), ativar push, receber notificação.
