# Kicks — Fase 0 (Base) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deixar o Kicks pronto para várias contas sem mudar nada que o Wallie vê nem nada que o grupo recebe: código no Git, testes, migrações, login por e-mail, recursos por conta, `crm.tsx` dividido e um ambiente de teste.

**Architecture:** Evolução do app atual (Next.js 16 + Neon + NextAuth v5) rodando no container `oferta-crm-vps-oferta-1`, que monta `/opt/oferta-crm-vps/app` em `/work`. O `owner_id` já existente vira a conta; um usuário (`users`) aponta para uma conta. Testes rodam contra Postgres em memória (PGlite) com as mesmas migrações da produção.

**Tech Stack:** Next.js 16.4, React 19, TypeScript 5.9, NextAuth 5 beta, `@neondatabase/serverless`, Zod 4; testes com `node --test` + `tsx` + `@electric-sql/pglite`.

**Spec:** `docs/superpowers/specs/2026-12-08-kicks-produto-design.md` (seções 6.1, 6.2, 6.11, 6.12, 6.14, 6.15 e fase 0 da seção 7).

## Global Constraints

- Telas existentes ficam idênticas no computador: nenhuma classe, cor, fonte, espaçamento, raio, sombra ou marcação visual muda em `app/globals.css`, `app/redesign.css` ou nos componentes. Única exceção desta fase: o campo de e-mail no login (Task 4), com a mesma classe do campo de senha.
- O que o grupo do WhatsApp recebe não muda: mesmo texto, mesmo link (`whatsappOfferLink` continua devolvendo `affiliateUrl`), mesma cadência.
- O formato JSON de `offers.data` e `groups.data` não muda nesta fase (o Pulso lê e escreve nele).
- Nenhuma rota `/r/{code}` e nenhuma oferta enviada é apagada ou renomeada.
- Nenhum segredo entra no repositório, no chat ou na saída de comandos: `runtime.env`, `.env*`, `~/.git-credentials` e strings de conexão ficam fora.
- Build na VPS sempre com `-m 2800m`, `NODE_OPTIONS=--max-old-space-size=2048`, pausando `clyps-app-1` e `clyps-speaches-1` durante o build.
- Depois de editar `/opt/pulso-vps/payload/Caddyfile`, reiniciar o container `pulso-vps-pulso-web-1` (o `caddy reload` lê a versão antiga).
- Nenhum serviço pago novo.
- Textos de interface em português do Brasil.
- Qualquer passo marcado **[Wallie]** exige o OK explícito dele no chat antes de executar.

## Review Focus

1. O Wallie entra depois do deploy com o e-mail dele e **a mesma senha de hoje** → login funciona (o hash é copiado de `owner_access`). Teste na Task 4.
2. Sessão antiga (JWT da senha única, sem `userId`) depois do deploy → manda para `/login`, nunca abre o painel com dono errado. Teste na Task 4.
3. E-mail digitado com maiúsculas e espaços (`" G2.Walisson@Gmail.com "`) → mesmo usuário. Teste na Task 4.
4. O Pulso continua gravando em `offers` depois das migrações (insert só com as colunas antigas funciona). Teste na Task 3.
5. Conta sem o recurso `auto_whatsapp` nunca tem nada enfileirado nem enviado, mesmo com ofertas prontas e nota ≥ 7. Teste na Task 6.

---

## File Structure

| Arquivo | Responsabilidade |
| --- | --- |
| `.gitignore` | Fora do Git: `node_modules`, `.next`, `.env*`, `*.before-*`, `*.log`, `tsconfig.tsbuildinfo` |
| `deploy/compose.vps.yml` | Cópia do compose de produção (sem segredos) + serviço de teste |
| `deploy/README.md` | Como fazer build, deploy, rollback e aplicar migrações na VPS |
| `migrations/0000_baseline.sql` | Esquema atual da produção (só estrutura) |
| `migrations/0001_users.sql` | `users`, `login_attempts.subject_hash` |
| `migrations/0002_account_flags.sql` | `account_flags` + recursos da conta `owner` |
| `scripts/migrate.mjs` | Aplica migrações pendentes; `--baseline` marca a 0000 sem rodar |
| `lib/db.ts` | Ganha `setDatabaseClient()` para os testes |
| `lib/users.ts` | Busca/criação de usuário e normalização de e-mail |
| `lib/account-flags.mjs` | Leitura de recursos por conta |
| `lib/auth.ts`, `auth.ts` | Login por e-mail; sessão com `userId`, `ownerId`, `role` |
| `lib/handlers/*.ts` | Lógica das rotas de API, recebendo `ownerId` |
| `scripts/create-user.mjs` | Admin cria contas (cadastro fechado) |
| `scripts/queue-automatic-offer.mjs`, `scripts/send-whatsapp-schedule.mjs` | Passam a rodar por conta com `auto_whatsapp` |
| `app/crm.tsx` | Fica só com navegação, estado e diálogos |
| `app/views/*.tsx`, `app/ui/*.tsx` | Abas e peças extraídas de `crm.tsx` |
| `tests/helpers/db.ts` | PGlite com as migrações aplicadas, no formato de `database` |
| `tests/*.test.ts` | Testes |

---

### Task 1: Repositório a partir da produção

**Files:**
- Create (na VPS, em `/opt/oferta-crm-vps/app`): `.gitignore`, `deploy/compose.vps.yml`, `deploy/README.md`
- Create (no workspace): `docs/` (spec, estudo de referência e este plano)

**Interfaces:**
- Produces: repositório privado `walisouza/kicks`, branch `main`, primeiro commit = produção de 08/12/2026. Workspace em `/home/claude/kicks` com push.

- [ ] **Step 1: [Wallie] Pedir OK para criar o repositório privado `walisouza/kicks` usando a credencial do GitHub já salva na VPS.** Sem OK, parar e perguntar outra forma.
- [ ] **Step 2: Conferir a fonte da verdade.** `docker inspect oferta-crm-vps-oferta-1` mostra `/opt/oferta-crm-vps/app -> /work`; registrar a versão do Node do container (`docker exec oferta-crm-vps-oferta-1 node -v`) no `deploy/README.md`.
- [ ] **Step 3: Escrever `.gitignore`** com as entradas da tabela acima e copiar `/opt/oferta-crm-vps/compose.vps.yml` para `deploy/compose.vps.yml` (sem valores de `env_file`).
- [ ] **Step 4: Varredura de segredos antes do commit.**
  Run: `git init && git add -A && git diff --cached --name-only | xargs grep -lE "postgres(ql)?://|sk-ant|ghp_|github_pat_|AUTH_SECRET=|BEGIN (RSA|OPENSSH) PRIVATE" || echo LIMPO`
  Expected: `LIMPO`
- [ ] **Step 5: Commit e push.** `git commit -m "chore: snapshot da produção em 2026-12-08"`; criar o repo pela API do GitHub com a credencial salva (sem imprimir o token); `git push -u origin main`.
- [ ] **Step 6: Clonar no workspace** com `add_repo` (acesso push) em `/home/claude/kicks`, trazer `docs/` para dentro e commitar: `git commit -m "docs: design do produto, estudo de referência e plano da fase 0"`.
- [ ] **Step 7: Verificar.** `git ls-files | grep -cE "node_modules|\.next/|\.env|before-"` → `0`.

---

### Task 2: Base de testes com Postgres em memória

**Files:**
- Modify: `package.json` (devDependencies `tsx@4.23.15`, `@electric-sql/pglite@0.6.3`; script `test` → `node --import tsx --test "tests/**/*.test.ts"`)
- Modify: `lib/db.ts`
- Create: `migrations/0000_baseline.sql`, `tests/helpers/db.ts`, `tests/db.test.ts`

**Interfaces:**
- Produces: `setDatabaseClient(client: { query(sql: string, params: unknown[]): Promise<unknown[]>; transaction(queries: Promise<unknown>[]): Promise<unknown[]> } | null): void` em `lib/db.ts` (null volta ao Neon). `createTestDatabase(): Promise<{ close(): Promise<void> }>` em `tests/helpers/db.ts`: sobe PGlite, aplica `migrations/*.sql` em ordem e chama `setDatabaseClient`.

- [ ] **Step 1: Gerar o baseline na VPS** sem mostrar a string de conexão: `set -a; . /opt/oferta-crm-vps/runtime.env; set +a; docker exec -e U="$CRM_DATABASE_URL" supabase-db sh -c 'pg_dump --schema-only --no-owner --no-privileges "$U"' > /tmp/baseline.sql`. Copiar para `migrations/0000_baseline.sql` (pelo repositório). Conferir que só tem `CREATE`/`ALTER`/`COMMENT` e nenhum `COPY`/`INSERT`.
- [ ] **Step 2: Escrever o teste que falha** em `tests/db.test.ts`:
  ```ts
  test('baseline cria as tabelas usadas pelo Kicks', async () => {
    const t = await createTestDatabase();
    const rows = await database.prepare("SELECT table_name FROM information_schema.tables WHERE table_schema='public'").all<{table_name:string}>();
    const names = rows.results.map(r => r.table_name);
    for (const n of ['offers','groups','publications','clicks','settings','owner_access','login_attempts','affiliate_connections','affiliate_sales','sales_imports','sales_api_keys','whatsapp_schedule','whatsapp_automation']) assert.ok(names.includes(n), n);
    await t.close();
  });
  ```
- [ ] **Step 3: Rodar e ver falhar.** `npm test` → FAIL (`createTestDatabase` não existe).
- [ ] **Step 4: Implementar `setDatabaseClient` em `lib/db.ts` e `createTestDatabase` em `tests/helpers/db.ts`.** O adaptador do PGlite converte `query()` para devolver `rows` e `transaction()` para rodar dentro de `pg.transaction`.
- [ ] **Step 5: Rodar e ver passar.** `npm test` → PASS.
- [ ] **Step 6: Commit.** `git commit -m "test: base de testes com PGlite e baseline do esquema"`

---

### Task 3: Migrações

**Files:**
- Create: `scripts/migrate.mjs`, `tests/migrate.test.ts`
- Modify: `deploy/README.md`

**Interfaces:**
- Consumes: `createTestDatabase()` (Task 2).
- Produces: `runMigrations(client, dir: string, opts?: { baseline?: boolean }): Promise<string[]>` exportada por `scripts/migrate.mjs` (devolve os ids aplicados). Tabela `schema_migrations(id text primary key, applied_at timestamptz not null default now())`. CLI: `npm run db:migrate` e `node scripts/migrate.mjs --baseline` (marca `0000_baseline` como aplicada sem executar). Cada arquivo roda numa transação.

- [ ] **Step 1: Testes que falham** em `tests/migrate.test.ts`:
  - `aplica só o que falta`: rodar duas vezes; a segunda devolve `[]`.
  - `baseline não executa a 0000`: num banco com o esquema já criado, `--baseline` devolve `['0000_baseline']` sem erro de "already exists".
  - `falha numa migração desfaz só ela`: migração com SQL inválido → erro, e `schema_migrations` não tem o id dela.
  - `Pulso continua gravando em offers`: depois de todas as migrações, `INSERT INTO offers (id, owner_id, data) VALUES (...)` com as colunas da baseline funciona (Review Focus 4).
- [ ] **Step 2: Rodar e ver falhar.** `npm test` → FAIL.
- [ ] **Step 3: Implementar `runMigrations` e a CLI** (lê `CRM_DATABASE_URL` só na CLI).
- [ ] **Step 4: Rodar e ver passar.** `npm test` → PASS.
- [ ] **Step 5: Documentar em `deploy/README.md`** a ordem na produção: parar `oferta-whatsapp.timer`, `--baseline` (uma vez), `db:migrate`, religar o timer.
- [ ] **Step 6: Commit.** `git commit -m "feat: runner de migrações com baseline"`

---

### Task 4: Usuários e login por e-mail

**Files:**
- Create: `migrations/0001_users.sql`, `lib/users.ts`, `scripts/create-user.mjs`, `tests/users.test.ts`, `tests/auth.test.ts`
- Modify: `auth.ts`, `lib/auth.ts`, `app/login/page.tsx`, `app/access-form.tsx`, `app/access-actions.ts`, `app/setup/page.tsx`

**Interfaces:**
- Consumes: `runMigrations`, `createTestDatabase`.
- Produces:
  - Tabela `users(id uuid primary key default gen_random_uuid(), email text not null unique, name text not null default '', password_hash text not null, role text not null check (role in ('admin','member')), owner_id text not null unique, created_at timestamptz not null default now(), disabled_at timestamptz)`. `login_attempts` ganha `subject_hash text`.
  - `normalizeEmail(raw: string): string` (trim + minúsculas).
  - `findUserByEmail(email: string): Promise<User | null>`, `createUser(input: { email: string; name: string; password?: string; passwordHash?: string; role: 'admin' | 'member'; ownerId: string }): Promise<User>` em `lib/users.ts`, com `type User = { id: string; email: string; name: string; role: 'admin' | 'member'; ownerId: string; passwordHash: string; disabledAt: string | null }`.
  - `authorizeLogin(email: string, password: string, ip: string): Promise<{ id: string; name: string; ownerId: string; role: 'admin' | 'member' } | null>` em `lib/users.ts` (limite: 10 tentativas por e-mail+IP em 10 minutos, como hoje).
  - Sessão: `session.user = { id, name, ownerId, role }`.
  - `getCrmUser(): Promise<{ userId: string; ownerId: string; role: 'admin' | 'member'; displayName: string } | null>` e `requireCrmUser()` com o mesmo retorno (em `lib/auth.ts`). `workspaceId()` deixa de existir.
  - CLI: `node scripts/create-user.mjs --email <e> --name <n> --role member --owner <id>` (senha lida do terminal, nunca por argumento); `--from-owner-access` copia o hash de `owner_access` para criar o admin `owner`.

- [ ] **Step 1: Testes que falham** em `tests/users.test.ts` e `tests/auth.test.ts`:
  - `normaliza e-mail`: `normalizeEmail(' G2.Walisson@Gmail.com ') === 'g2.walisson@gmail.com'` e login com essa variação acha o mesmo usuário (Review Focus 3).
  - `senha atual continua valendo`: usuário criado com `passwordHash` copiado de `owner_access` → `authorizeLogin(email, senhaDeHoje, ip)` devolve `ownerId: 'owner', role: 'admin'` (Review Focus 1).
  - `senha errada e conta desativada recusam`: ambos `null`.
  - `bloqueio após 10 tentativas`: a 11ª com a senha certa no mesmo e-mail+IP em 10 min → `null`.
  - `sessão antiga não entra`: `getCrmUser` com sessão `{ user: { id: 'owner' } }` sem `ownerId` → `null` (Review Focus 2).
- [ ] **Step 2: Rodar e ver falhar.** `npm test` → FAIL.
- [ ] **Step 3: Implementar a migração, `lib/users.ts`, `auth.ts` (Credentials com `email` e `password`) e `lib/auth.ts`.** `getCrmUser` lê `ownerId` só da sessão no servidor. Substituir todo uso de `workspaceId()` por `user.ownerId`.
- [ ] **Step 4: Campo de e-mail no login.** Em `app/access-form.tsx`, um `input type="email" name="email" autoComplete="username"` com exatamente a mesma classe e estrutura do campo de senha, acima dele. Rótulo "E-mail".
- [ ] **Step 5: `/setup` desligado quando existir usuário.** Se `SELECT 1 FROM users LIMIT 1` retornar linha, a página chama `notFound()`.
- [ ] **Step 6: Rodar e ver passar.** `npm test` → PASS; `npx tsc --noEmit` → sem erros.
- [ ] **Step 7: Commit.** `git commit -m "feat: login por e-mail com tabela de usuários"`

---

### Task 5: Isolamento entre contas nas rotas

**Files:**
- Create: `lib/handlers/crm.ts`, `lib/handlers/finance.ts`, `lib/handlers/whatsapp-schedule.ts`, `lib/handlers/estudio.ts`, `tests/isolation.test.ts`
- Modify: `app/api/crm/route.ts`, `app/api/finance/route.ts`, `app/api/whatsapp-schedule/route.ts`, `app/api/estudio/imagem/route.ts`, `app/api/estudio/pulso/route.ts`, `app/page.tsx`, `app/agendamentos/page.tsx`, `app/estudio/page.tsx`

**Interfaces:**
- Consumes: `requireCrmUser()` (Task 4).
- Produces: para cada rota, `handle<Nome>(ownerId: string, request: Request): Promise<Response>` em `lib/handlers/<nome>.ts`. A rota só faz `const u = await getCrmUser(); if (!u) return 401;` e chama o handler com `u.ownerId`. `/api/v1/sales/import` continua resolvendo o dono pela chave de API; `/r/[code]` continua público.

- [ ] **Step 1: Teste que falha** em `tests/isolation.test.ts`: banco com contas `A` e `B`, cada uma com uma oferta, um grupo, uma publicação, uma venda e um agendamento. Para cada handler e cada ação de leitura, edição e exclusão: `ownerId = A` agindo sobre ids de `B` → não encontra nada e o registro de `B` fica igual ao de antes (comparar `SELECT` antes e depois). Leitura geral de `A` não traz nenhum id de `B`.
- [ ] **Step 2: Rodar e ver falhar.** `npm test` → FAIL.
- [ ] **Step 3: Extrair a lógica das rotas para `lib/handlers/*`** recebendo `ownerId`; toda consulta com `owner_id = ?`. Nenhum handler lê `owner_id` do corpo da requisição.
- [ ] **Step 4: Rodar e ver passar.** `npm test` → PASS; `npx tsc --noEmit` → sem erros.
- [ ] **Step 5: Commit.** `git commit -m "refactor: rotas recebem a conta da sessão e isolamento testado"`

---

### Task 6: Recursos por conta e robôs filtrando por dono

**Files:**
- Create: `migrations/0002_account_flags.sql`, `lib/account-flags.mjs`, `tests/robots.test.ts`
- Modify: `scripts/queue-automatic-offer.mjs`, `scripts/send-whatsapp-schedule.mjs`, `lib/whatsapp-schedule.mjs`, `lib/automatic-offers.mjs`, `app/crm.tsx` (aba Pulso), `app/estudio/studio.tsx` (botão "Stories do dia → Pulso"), `app/api/estudio/pulso/route.ts`

**Interfaces:**
- Consumes: `createTestDatabase`, `runMigrations`.
- Produces:
  - Tabela `account_flags(owner_id text not null, flag text not null check (flag in ('auto_whatsapp','pulso_bridge')), enabled boolean not null default false, primary key (owner_id, flag))`, com `('owner','auto_whatsapp',true)` e `('owner','pulso_bridge',true)` na migração.
  - `hasFlag(ownerId: string, flag: 'auto_whatsapp' | 'pulso_bridge'): Promise<boolean>`, `ownersWithFlag(flag): Promise<string[]>` em `lib/account-flags.mjs`.
  - `queueAutomaticOffers(now: Date): Promise<{ ownerId: string; queued: number }[]>` exportada por `scripts/queue-automatic-offer.mjs` e `sendDueMessages(now: Date): Promise<{ ownerId: string; sent: number }[]>` exportada por `scripts/send-whatsapp-schedule.mjs`; a execução direta pelo timer continua igual (`if (import.meta.url === ...)`).
  - `getCrmUser()` passa a incluir `flags: { autoWhatsapp: boolean; pulsoBridge: boolean }`.

- [ ] **Step 1: Testes que falham** em `tests/robots.test.ts`:
  - `só conta com auto_whatsapp entra na fila`: `A` com o recurso e `B` sem, ambos com ofertas prontas nota 8 → `queueAutomaticOffers` só cria agendamento para `A` (Review Focus 5).
  - `envio respeita a conta`: agendamento vencido de `B` (sem recurso) nunca é enviado; o de `A` é.
  - `mesma regra de nota`: oferta de `A` com nota 6 não entra na fila.
  - `sem recurso pulso_bridge, rota do Pulso recusa`: handler do Pulso com `B` → 403.
- [ ] **Step 2: Rodar e ver falhar.** `npm test` → FAIL.
- [ ] **Step 3: Implementar a migração, `lib/account-flags.mjs` e as funções exportadas dos robôs.** O envio real pelo WAHA fica atrás de uma função injetável para o teste não chamar a rede. `KICKS_AUTO_OFFERS` continua desligando tudo.
- [ ] **Step 4: Esconder a aba Pulso e o botão "Stories do dia → Pulso"** quando `flags.pulsoBridge` for falso (o item some; nenhum estilo muda).
- [ ] **Step 5: Rodar e ver passar.** `npm test` → PASS; `npx tsc --noEmit` → sem erros.
- [ ] **Step 6: Commit.** `git commit -m "feat: recursos por conta e robôs filtrando por dono"`

---

### Task 7: Dividir `crm.tsx` sem mudar o visual

**Files:**
- Create: `app/ui/platform-mark.tsx`, `app/ui/empty.tsx`, `app/ui/modal.tsx`, `app/ui/icon.tsx`, `app/ui/metric.tsx`, `app/views/offers.tsx`, `app/views/groups.tsx`, `app/views/links.tsx`, `app/views/platforms.tsx`, `app/views/connections.tsx`, `app/views/embed.tsx` (Estúdio e Pulso embutidos), `tests/markup.test.tsx`, `tests/fixtures/crm-data.ts`, `tests/__golden__/*.html`
- Modify: `app/crm.tsx`

**Interfaces:**
- Consumes: tipos de `lib/crm-types.ts`.
- Produces: cada view exporta `default function <Nome>View(props: { data: CrmData; ... })`; as props são exatamente o que a view usa hoje de dentro de `Crm`. `Crm` aceita, só para teste, `initialData?: CrmData` e `initialView?: View` (padrão: comportamento atual). `Overview` e `Finance` continuam em `app/overview.tsx` e `app/finance.tsx`.

- [ ] **Step 1: Capturar o HTML de referência ANTES de mexer.** Com `react-dom/server` `renderToStaticMarkup(<Crm initialData={fixture} initialView={v} />)` para cada `v` de `'overview' | 'estudio' | 'pulso' | 'offers' | 'groups' | 'links' | 'platforms' | 'sales' | 'connections'`, salvar em `tests/__golden__/<v>.html`. Fixture com 2 grupos, 3 ofertas (uma por loja, etapas diferentes), 2 publicações e cliques. A única mudança permitida em `crm.tsx` neste passo é aceitar `initialData`/`initialView`.
- [ ] **Step 2: Teste** `markup.test.tsx`: para cada view, o HTML atual é igual ao de `__golden__`. Rodar → PASS (referência gravada).
- [ ] **Step 3: Commit da referência.** `git commit -m "test: HTML de referência das abas do CRM"`
- [ ] **Step 4: Extrair `PlatformMark`, `Empty`, `Modal`, `Icon`, `Metric` para `app/ui/` e cada aba para `app/views/`.** Mover código, sem reescrever marcação nem classes.
- [ ] **Step 5: Rodar.** `npm test` → PASS (HTML idêntico ao de referência em todas as abas); `npx tsc --noEmit` → sem erros; `npx next build` (no workspace) → sucesso.
- [ ] **Step 6: Commit.** `git commit -m "refactor: crm.tsx dividido em views e peças sem mudança visual"`

---

### Task 8: Ambiente de teste na VPS

**Files:**
- Modify: `deploy/compose.vps.yml` (serviço `oferta-staging`), `deploy/README.md`
- Modify (na VPS, fora do repositório): `/opt/pulso-vps/payload/Caddyfile`, `/opt/oferta-crm-vps/staging.env`

**Interfaces:**
- Produces: `https://<subdomínio-de-teste>.wallie.site` servindo a branch `main` do repositório a partir de `/opt/oferta-crm-vps/staging/app`, ligado a uma *branch* da Neon, **sem** `oferta-whatsapp.timer`, com `KICKS_AUTO_OFFERS=false` e sem WAHA.

- [ ] **Step 1: [Wallie] Pedir OK e o nome do subdomínio** (proposta: `teste-ofertas.wallie.site`) e confirmar onde fica o DNS de `wallie.site` antes de criar o registro A para `179.66.135.99`.
- [ ] **Step 2: [Wallie] Branch na Neon.** Ele cria a branch `staging` a partir da produção no painel da Neon e cola a string de conexão direto em `/opt/oferta-crm-vps/staging.env` pelo console (nunca no chat). As outras variáveis vêm de `runtime.env`, com `AUTH_SECRET` novo e `KICKS_AUTO_OFFERS=false`.
- [ ] **Step 3: Clonar o repositório em `/opt/oferta-crm-vps/staging/app`**, `npm ci`, aplicar `--baseline` e `db:migrate` na branch, criar o admin com `scripts/create-user.mjs --from-owner-access`.
- [ ] **Step 4: Build e subir `oferta-staging`** com as regras de memória das Global Constraints.
- [ ] **Step 5: Rota no Caddy.** Bloco do subdomínio de teste apontando para `oferta-staging`; reiniciar `pulso-vps-pulso-web-1`.
- [ ] **Step 6: Verificar.** Login com e-mail + senha atual funciona no teste; cada aba, aberta no Chrome, bate com a captura da mesma aba em `ofertas.wallie.site` (lado a lado); `systemctl list-timers` mostra só o timer de produção.
- [ ] **Step 7: Commit.** `git commit -m "chore: ambiente de teste na VPS"`

---

### Task 9: Fase 0 em produção

**Files:**
- Modify (na VPS): `/opt/oferta-crm-vps/app` passa a ser um checkout do repositório.

**Interfaces:**
- Consumes: tudo acima.
- Produces: `ofertas.wallie.site` com a fase 0, mesma aparência, mesmo envio para o grupo.

- [ ] **Step 1: [Wallie] Pedir OK para atualizar a produção** depois de ele testar o ambiente de teste, com o e-mail que ele vai usar para entrar.
- [ ] **Step 2: Backup.** `tar czf /opt/oferta-crm-vps/backups/app-pre-fase0-$(date +%Y%m%d%H%M).tgz -C /opt/oferta-crm-vps app` e uma branch da Neon `pre-fase0` (pelo Wallie).
- [ ] **Step 3: Trocar o código.** Parar `oferta-whatsapp.timer`; transformar `/opt/oferta-crm-vps/app` em checkout de `main` (preservando `node_modules` para o build); aplicar `--baseline` e `db:migrate`; criar o admin com `--from-owner-access` e o e-mail dele.
- [ ] **Step 4: Build e reinício** com as regras de memória; religar o timer.
- [ ] **Step 5: Verificar.** Login com e-mail + senha de hoje; abas iguais às capturas de antes; na próxima meia hora entre 9h e 23h, um envio aparece como enviado em `/agendamentos` e chega ao grupo com o mesmo formato; um `/r/` antigo ainda redireciona.
- [ ] **Step 6: Rollback, se qualquer verificação falhar:** parar o timer, restaurar o tar, voltar à branch `pre-fase0` da Neon, rebuild, religar o timer.
- [ ] **Step 7: Registrar** em `vault/Plataformas/Kicks.md` (projeto) o que mudou e como fazer deploy dali em diante (só por `git pull`).
