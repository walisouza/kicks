# Kicks — Fase 1 (Conexões e Gerar link) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** O afiliado conecta Mercado Livre, Shopee e Amazon na aba Conexões (com teste) e, na nova aba **Gerar link**, cola a URL de um produto e recebe o link de afiliado da própria conta, com atalho para virar oferta.

**Architecture:** Funções puras de link em `lib/affiliate-links.mjs` (usadas pelo app e pelos robôs), cliente da API de Afiliados da Shopee em `lib/shopee-affiliate.mjs`, segredos cifrados com AES-256-GCM em `lib/secrets.mjs`. Rotas finas chamam handlers com o `ownerId` da sessão (padrão da fase 0). UI com as classes existentes.

**Tech Stack:** Next.js 16, Postgres (Neon), Zod, `node --test` + PGlite.

**Spec:** `docs/superpowers/specs/2026-12-08-kicks-produto-design.md` — seções 6.4, 6.5 e fase 1 da seção 7.

## Global Constraints

- Telas existentes ficam iguais, exceto: item novo "Gerar link" na barra (logo depois de "Ofertas") e os cartões da aba Conexões (campos por loja e selo de status). O teste de HTML de referência é regravado só depois de conferir que a diferença está restrita a esses dois pontos.
- Segredo da Shopee nunca volta para o navegador, nunca aparece em log e nunca vai pro chat. Na tela: "salvo · ••••1234".
- Chave de cifra `KICKS_SECRETS_KEY` (32 bytes em base64) só em variável de ambiente.
- Mercado Livre: link = URL do produto + `matt_word` + `matt_tool`, sem extensão. Amazon: `https://www.amazon.com.br/dp/{ASIN}?tag={tag}`. Shopee: `generateShortLink` da API oficial.
- Status por loja: `não configurada`, `salva`, `testada`.
- Nada muda no que o grupo recebe.

## Review Focus

1. Link do ML colado com `matt_word`/`matt_tool` antigos de outra pessoa → o link gerado usa só os da conta.
2. URL de produto com parâmetros de rastreio (`?utm_…`, `#…`) → link limpo, só com os parâmetros da conta.
3. Shopee com segredo errado → mensagem clara e status volta para "salva" (não "testada").
4. `GET /api/finance` nunca devolve o segredo nem o texto cifrado.
5. Conta B gerando link → usa só as conexões de B.

---

### Task 1: Funções de link (ML e Amazon)
**Files:** Create `lib/affiliate-links.mjs`, `tests/affiliate-links.test.ts`
**Produces:** `detectPlatform(url: string): 'mercadolivre'|'shopee'|'amazon'|null`; `parseMlAffiliate(url: string): {mattWord: string; mattTool: string}|null`; `mlAffiliateLink(productUrl: string, ids: {mattWord; mattTool}): string`; `amazonAsin(url: string): string|null`; `amazonAffiliateLink(productUrl: string, tag: string): string`; `validAmazonTag(tag: string): boolean`.
- [ ] Testes: detecção por domínio (incl. `meli.la`, `s.shopee.com.br`, `amzn.to`); extração de `matt_word`/`matt_tool`; link ML remove `matt_*`, `utm_*`, `#…` e mantém o caminho; Amazon por `/dp/`, `/gp/product/` e `/produto/.../dp/`; tag inválida recusada. → FAIL → implementar → PASS → commit.

### Task 2: Segredos cifrados
**Files:** Create `lib/secrets.mjs`, `tests/secrets.test.ts`
**Produces:** `encryptSecret(plain: string): string` (formato `v1:<iv>:<tag>:<dados>` base64url), `decryptSecret(box: string): string`, `maskSecret(plain: string): string` (`••••` + 4 últimos). Lê `KICKS_SECRETS_KEY`; sem chave → erro "Cifra não configurada."
- [ ] Testes: ida e volta; texto cifrado não contém o segredo; adulteração → erro; sem chave → erro. → FAIL → implementar → PASS → commit.

### Task 3: Cliente da API de Afiliados da Shopee
**Files:** Create `lib/shopee-affiliate.mjs`, `tests/shopee-affiliate.test.ts`
**Produces:** `shopeeAuthorization(appId, secret, payload, timestamp): string` = `SHA256 Credential={appId}, Timestamp={ts}, Signature={sha256(appId+ts+payload+secret)}`; `generateShopeeShortLink({appId, secret, originUrl, subIds?, fetchImpl?, now?}): Promise<string>` em `https://open-api.affiliate.shopee.com.br/graphql`. Erro da API → `Error` com mensagem em português.
- [ ] Testes com `fetchImpl` falso: cabeçalho e corpo corretos; `shortLink` devolvido; erro de credencial vira "A Shopee recusou o AppID ou o segredo." → FAIL → implementar → PASS → commit.

### Task 4: Conexões por loja (dados e handler)
**Files:** Modify `lib/finance-server.ts`, `lib/handlers/finance.ts`, `lib/sales-import.ts` (tipo `Connection`); Create `tests/connections.test.ts`
**Produces:** ações `connection.save` (ML: `affiliateLink` → `mattWord`/`mattTool`, resolvendo `meli.la` pelo servidor; Amazon: `tag`; Shopee: `appId` + `secret` cifrado, segredo vazio mantém o salvo) e `connection.test` (gera um link real; marca `testedAt`; falha volta status para `saved`). `readFinance` devolve por loja `{platform, account, status, mattWord?, mattTool?, tag?, appId?, secretHint?, testedAt?}` e nunca `secret`/`secretBox`. Helper `loadConnection(owner, platform)` para o servidor.
- [ ] Testes: salvar ML com link longo e com `meli.la` (resolvedor injetado); salvar Shopee e conferir que `GET` não traz segredo (Review Focus 4); teste da Shopee com credencial errada (Review Focus 3); conta A não lê conexão de B. → FAIL → implementar → PASS → commit.

### Task 5: Gerar link (handler e rota)
**Files:** Create `lib/handlers/links.ts`, `app/api/links/route.ts`, `tests/links.test.ts`
**Produces:** `handleLinksPost(owner, request)`: `{action:'generate', url}` → `{platform, link, title?}` (título sugerido a partir do slug do ML); loja não conectada → 409 com mensagem e atalho para Conexões; URL inválida → 400.
- [ ] Testes: ML e Amazon geram com as conexões da conta (Review Focus 1, 2, 5); Shopee usa o cliente com `fetchImpl` falso; sem conexão → 409. → FAIL → implementar → PASS → commit.

### Task 6: Telas
**Files:** Modify `app/finance.tsx` (cartões de Conexões), `app/crm.tsx` (item "Gerar link", view `generator`), Create `app/views/generator.tsx`; regravar `tests/__golden__/*`.
- [ ] Gerar link: campo da URL, botão "Gerar link", resultado com copiar/abrir e "Criar oferta com este link" (abre o formulário de oferta já com loja e link). Classes existentes (`panel`, `form-fields`, `button`, `notice`, `badge`).
- [ ] Conexões: ML "Cole um link de afiliado seu" + etiqueta/ID extraídos; Amazon "Tag"; Shopee "AppID" + "Segredo (Secret)" em campo de senha; selo de status e botão "Testar".
- [ ] Regravar o HTML de referência e conferir com `git diff --stat` + diff textual que só a barra (todas as abas) e a aba Conexões mudaram. `tsc`, `npm test`, `next build`.

### Task 7: Ambiente de teste
- [ ] Gerar `KICKS_SECRETS_KEY` na VPS (`openssl rand -base64 32`) direto no `staging.env`, `git pull`, build, recriar container, conferir `kickst.wallie.site`.
