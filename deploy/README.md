# Deploy do Kicks na VPS

- Servidor: VPS Hostinger `srv2131926` (1 CPU, 4 GB). Código em `/opt/oferta-crm-vps/app`, montado só leitura em `/work` no container `oferta-crm-vps-oferta-1` (serviço `oferta` de `/opt/oferta-crm-vps/compose.vps.yml`, cópia em `deploy/compose.vps.yml`).
- Node do container: **v24.16.0** (conferido em 08/12/2026).
- Variáveis: `/opt/oferta-crm-vps/runtime.env` (fora do Git). Nunca copiar valores para o repositório ou para o chat.
- Rota pública: `/opt/pulso-vps/payload/Caddyfile` (container `pulso-vps-pulso-web-1`). Depois de editar, **reiniciar o container**; `caddy reload` lê a versão antiga.
- Banco: Neon (Postgres 18). Para `pg_dump`, usar `postgres:18-alpine` (o `pg_dump` 17 do `supabase-db` recusa).

## Mudanças em produção

Toda mudança passa pelo GitHub (`walisouza/kicks`) e chega à VPS por `git pull`. Nada de editar arquivo direto no servidor.

## Deploy em produção

Nunca compilar dentro de `/opt/oferta-crm-vps/app`: o `next build` apaga o `.next` antes de compilar, e essa pasta está montada no container em uso. Se o build falhar ali, o painel e os links `/r/` do grupo caem no próximo reinício. Sempre compilar numa pasta nova e trocar no fim.

Ler a URL do banco sem imprimir e sem `source` (o `&` da URL quebra o shell). Passar para o `docker run` pelo ambiente, não pela linha de comando (senão aparece no `ps`):

```bash
U="$(grep '^CRM_DATABASE_URL=' /opt/oferta-crm-vps/runtime.env | cut -d= -f2- | sed "s/^[\"']//;s/[\"']$//")"
NODE=node@sha256:2c87ef9bd3c6a3bd4b472b4bec2ce9d16354b0c574f736c476489d09f560a203
R=/opt/oferta-crm-vps/release-$(date +%Y%m%d%H%M)
```

1. **Backup:** `tar czf /opt/oferta-crm-vps/backups/app-$(date +%Y%m%d%H%M).tgz -C /opt/oferta-crm-vps app` e uma branch de backup na Neon (pelo painel).
2. **Baixar a versão:** `git clone -b main https://github.com/walisouza/kicks.git $R/app && chown -R 1000:1000 $R/app`
3. **Instalar e compilar fora do lugar** (com as devDependencies, `npm ci` completo). Parar `clyps-app-1` e `clyps-speaches-1` durante o build e religar depois:
   `docker run --rm -m 2800m -e NODE_OPTIONS=--max-old-space-size=2048 -e NEXT_TELEMETRY_DISABLED=1 -e HOME=/tmp -u 1000:1000 -v $R/app:/work -w /work $NODE sh -c "npm ci --no-audit --no-fund && npx next build --webpack"`
   Conferir que existe `$R/app/.next/BUILD_ID`. Se o build falhar, parar aqui: a produção não foi tocada.
4. **Parar o robô:** `systemctl stop oferta-whatsapp.timer`
5. **Migrações** (compatíveis com o código antigo; podem rodar com o app atual no ar):
   - só na primeira vez: `CRM_DATABASE_URL="$U" docker run --rm -e CRM_DATABASE_URL -v $R/app:/work -w /work $NODE node scripts/migrate.mjs --baseline`
   - sempre: `CRM_DATABASE_URL="$U" docker run --rm -e CRM_DATABASE_URL -v $R/app:/work -w /work $NODE node scripts/migrate.mjs`
6. **Criar o admin** (só na primeira vez, depois da migração 0001). Reaproveita a senha atual. O nome "Minha operação" mantém o cabeçalho igual ao de hoje:
   `CRM_DATABASE_URL="$U" docker run --rm -e CRM_DATABASE_URL -v $R/app:/work -w /work $NODE node scripts/create-user.mjs --email <e-mail do Wallie> --name "Minha operação" --from-owner-access`
7. **Trocar:** `mv /opt/oferta-crm-vps/app /opt/oferta-crm-vps/app-anterior-$(date +%Y%m%d%H%M) && mv $R/app /opt/oferta-crm-vps/app && cd /opt/oferta-crm-vps && docker compose -f compose.vps.yml up -d --force-recreate oferta`
8. **Conferir:** container `healthy`, login com e-mail e senha atual, abas iguais, um `/r/` antigo redirecionando.
9. **Religar o robô:** `systemctl start oferta-whatsapp.timer` e acompanhar o próximo envio em `/agendamentos`.

**Voltar atrás:** parar o timer, `mv` da pasta `app-anterior-*` de volta para `app`, `up -d --force-recreate oferta`, religar o timer. O banco novo continua compatível com o código antigo; restaurar a branch da Neon só se a migração em si tiver problema.

## Ambiente de teste (kickst.wallie.site)

- Pasta: `/opt/oferta-crm-vps/staging/` com `app/` (clone do repositório), `compose.staging.yml` (cópia de `deploy/compose.staging.yml`), `staging.env` e `build.sh`.
- Banco: branch `staging` da Neon. O `staging.env` é gerado a partir do `runtime.env` trocando só o endpoint da Neon, com `AUTH_URL=https://kickst.wallie.site`, `AUTH_SECRET` novo, `KICKS_AUTO_OFFERS=false` e sem as variáveis do WAHA e do Pulso.
- Sem robôs: o `oferta-whatsapp.timer` só roda a produção.
- Atualizar: `git -C /opt/oferta-crm-vps/staging/app pull`, `./build.sh`, `docker compose -f compose.staging.yml up -d --force-recreate`.

## Caddy público (atenção)

O Caddy que atende os domínios é o `clyps-caddy-1`. Em 08/12/2026 ele estava rodando com um Caddyfile antigo que não existe mais no disco: o arquivo montado (`/root/clyps/Caddyfile`, do repositório do Clyps) foi sobrescrito em 04/12 e só tem o bloco do Clyps. **Se esse container reiniciar, `ofertas`, `pulso`, `bio` e `kickst` saem do ar.**

A configuração completa (todos os domínios + `kickst`) está em `/var/lib/docker/volumes/clyps_caddy_data/_data/Caddyfile.full` (dentro do container: `/data/Caddyfile.full`) e foi aplicada com `docker exec clyps-caddy-1 caddy reload --config /data/Caddyfile.full --adapter caddyfile`. Para resolver de vez, o container precisa iniciar com esse arquivo (mudar o `command`/volume no compose do Clyps).
