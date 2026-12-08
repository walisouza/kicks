# Deploy do Kicks na VPS

- Servidor: VPS Hostinger `srv2131926` (1 CPU, 4 GB). Código em `/opt/oferta-crm-vps/app`, montado só leitura em `/work` no container `oferta-crm-vps-oferta-1` (serviço `oferta` de `/opt/oferta-crm-vps/compose.vps.yml`, cópia em `deploy/compose.vps.yml`).
- Node do container: **v24.16.0** (conferido em 08/12/2026).
- Variáveis: `/opt/oferta-crm-vps/runtime.env` (fora do Git). Nunca copiar valores para o repositório ou para o chat.
- Rota pública: `/opt/pulso-vps/payload/Caddyfile` (container `pulso-vps-pulso-web-1`). Depois de editar, **reiniciar o container**; `caddy reload` lê a versão antiga.
- Banco: Neon (Postgres 18). Para `pg_dump`, usar `postgres:18-alpine` (o `pg_dump` 17 do `supabase-db` recusa).

## Mudanças em produção

Toda mudança passa pelo GitHub (`walisouza/kicks`) e chega à VPS por `git pull`. Nada de editar arquivo direto no servidor.

## Build

Pausar `clyps-app-1` e `clyps-speaches-1`, rodar o build num container com `-m 2800m` e `NODE_OPTIONS=--max-old-space-size=2048`, religar os dois e reiniciar `oferta-crm-vps-oferta-1`.

## Migrações

Ler a URL do banco sem imprimir e sem `source` (o `&` da URL quebra o shell):

```bash
U="$(grep '^CRM_DATABASE_URL=' /opt/oferta-crm-vps/runtime.env | cut -d= -f2- | sed "s/^[\"']//;s/[\"']$//")"
```

Ordem na produção:

1. `systemctl stop oferta-whatsapp.timer`
2. Só na primeira vez: `docker run --rm -e CRM_DATABASE_URL="$U" -v /opt/oferta-crm-vps/app:/work -w /work node:24-alpine node scripts/migrate.mjs --baseline` (marca `0000_baseline` sem executar; o esquema já existe).
3. `docker run --rm -e CRM_DATABASE_URL="$U" -v /opt/oferta-crm-vps/app:/work -w /work node:24-alpine node scripts/migrate.mjs`
4. `systemctl start oferta-whatsapp.timer`

Cada migração roda numa transação: se falhar, nada dela fica no banco e o comando para com o nome do arquivo.

## Ambiente de teste (kickst.wallie.site)

- Pasta: `/opt/oferta-crm-vps/staging/` com `app/` (clone do repositório), `compose.staging.yml` (cópia de `deploy/compose.staging.yml`), `staging.env` e `build.sh`.
- Banco: branch `staging` da Neon. O `staging.env` é gerado a partir do `runtime.env` trocando só o endpoint da Neon, com `AUTH_URL=https://kickst.wallie.site`, `AUTH_SECRET` novo, `KICKS_AUTO_OFFERS=false` e sem as variáveis do WAHA e do Pulso.
- Sem robôs: o `oferta-whatsapp.timer` só roda a produção.
- Atualizar: `git -C /opt/oferta-crm-vps/staging/app pull`, `./build.sh`, `docker compose -f compose.staging.yml up -d --force-recreate`.

## Caddy público (atenção)

O Caddy que atende os domínios é o `clyps-caddy-1`. Em 08/12/2026 ele estava rodando com um Caddyfile antigo que não existe mais no disco: o arquivo montado (`/root/clyps/Caddyfile`, do repositório do Clyps) foi sobrescrito em 04/12 e só tem o bloco do Clyps. **Se esse container reiniciar, `ofertas`, `pulso`, `bio` e `kickst` saem do ar.**

A configuração completa (todos os domínios + `kickst`) está em `/var/lib/docker/volumes/clyps_caddy_data/_data/Caddyfile.full` (dentro do container: `/data/Caddyfile.full`) e foi aplicada com `docker exec clyps-caddy-1 caddy reload --config /data/Caddyfile.full --adapter caddyfile`. Para resolver de vez, o container precisa iniciar com esse arquivo (mudar o `command`/volume no compose do Clyps).
