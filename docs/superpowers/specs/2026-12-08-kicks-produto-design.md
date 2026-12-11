# Kicks como produto para afiliados — design

**Data** · 8 de dezembro de 2026
**Dono** · Wallie (Walisson Souza)
**Sistema** · Kicks, hoje em `ofertas.wallie.site` (código em `/opt/oferta-crm-vps/app` na VPS da Hostinger)
**Referência funcional** · `docs/referencias/estudo-catalogo-viral-mva.md` (estudo do Catálogo Viral / MVA)

Legenda usada no documento:
- **[Wallie]**: decidido pelo Wallie na conversa.
- **[Proposta]**: decisão minha, com o motivo. O Wallie pode corrigir.
- **[Builder]**: fica para quem for construir decidir.

---

## 1. Intenção

O Kicks nasceu como o CRM do grupo Achadinhos do Wallie. **[Wallie]** O Achadinhos foi um protótipo: o Kicks vai virar um produto para outros afiliados usarem.

**[Wallie]** A referência do que o produto precisa fazer é o Catálogo Viral (ferramenta do curso MVA). O estudo anexo descreve tudo o que ele faz: vitrine de ofertas, geração de link de afiliado, mensagem pronta, artes, templates, CTAs, Analytics da Shopee, presell para captar gente para grupos, página de bio, além de uma camada de comunidade e gamificação.

**[Wallie]** O visual do Kicks não muda. As funcionalidades novas entram com o design atual.

**[Wallie]** Login para várias pessoas e assinatura pela AbacatePay são desejados ("se já conseguir fazer toda autenticação e embedar com a AbacatePay, tá ótimo"), mas a prioridade é atualizar as funcionalidades. Acesso e cobrança podem vir depois.

### O que "dar certo" significa

1. Um afiliado entra no Kicks, conecta as contas de afiliado dele e, em poucos minutos, copia uma oferta com **o link da conta dele** e uma mensagem pronta para mandar no grupo.
2. A operação do Achadinhos continua funcionando durante e depois da reformulação, sem perder nada.
3. O Kicks pode ser aberto para outras pessoas pagarem e usarem sem que uma conta veja os dados da outra.

---

## 2. Objetivos, fora de escopo e o que seria um fracasso

### Objetivos (esta reformulação)

- Separar tudo por conta (cada afiliado só vê o que é dele).
- Vitrine de ofertas com busca, filtros, categorias, favoritos com pastas e comissão projetada no card.
- Ficha da oferta com o link do afiliado, mensagem pronta, prévia no estilo WhatsApp e atalhos de divulgação.
- Gerador de link de afiliado a partir de uma URL (Shopee, Mercado Livre, Amazon).
- Conexões por loja com credenciais guardadas com segurança e um teste de conexão.
- Templates de mensagem com variáveis e uma biblioteca de CTAs (headlines).
- Shopee Analytics: conversões, comissões, rankings e tabela detalhada puxados da API.
- Presell: página pública para levar gente aos grupos de WhatsApp, com rodízio de grupos e estatísticas.
- Página de bio com links.
- Melhorias pontuais no Estúdio (dados por URL, foto própria, formato feed).
- Cadastro, login, recuperação de senha e assinatura pela AbacatePay (última fase).

### Fora de escopo desta versão

- Comunidade (feed, posts, comentários), missões e níveis, MVA Rewards, Tutor 24h, relatos de problema, Baú de Anúncios, área de curso. Só fazem sentido com uma base de usuários; ficam para uma fase posterior. **[Proposta]**
- Extensão do Chrome para o Mercado Livre (o Catálogo Viral usa uma para gerar link curto `meli.la`). **[Proposta]** Na v1 o link é montado no servidor (ver 6.4).
- Shopify. O estudo não achou integração; não entra.
- Envio automático para grupos de WhatsApp para outros afiliados (ver 6.12).
- App nativo de celular.
- Idioma (espanhol/inglês) e troca de tema claro/escuro. Mexeriam no design.

### Seria um fracasso, mesmo funcionando

- Qualquer mudança no visual atual: cores, fontes, espaçamentos, raios, sombras, componentes, barra de navegação. Telas novas reaproveitam as classes de `app/globals.css` e `app/redesign.css`; o que não existir segue a regra de 6.11.
- Quebrar a operação do Achadinhos: a fila automática no WhatsApp (WAHA), a curadoria por persona, a ponte com o Pulso, os Stories do dia, e os links que já foram enviados ao grupo.
- Uma conta ver ou alterar dados de outra.
- Segredo de API (Shopee, AbacatePay) guardado em texto puro ou mostrado de volta na tela.
- Mostrar comissão projetada como se fosse dinheiro garantido.

---

## 3. Como o Kicks é hoje

### Tecnologia

- Next.js 16.4 (App Router, build com webpack), React 19, TypeScript, Zod, lucide-react.
- Banco Postgres na Neon (`@neondatabase/serverless`), via `CRM_DATABASE_URL`. Camada própria em `lib/db.ts` (`database.prepare(sql).bind(...).all/first/run`, `database.batch` em transação; usa `?` como parâmetro).
- Login com NextAuth v5 (Credentials): **uma senha única**, tabela `owner_access`, tentativas em `login_attempts`. O id da conta vem de `CRM_WORKSPACE_ID` (padrão `owner`). Sessão JWT de 7 dias.
- Roda no container Docker `oferta-crm-vps-oferta-1`. O build pede cuidado com memória (VPS de 1 CPU e 4 GB): `-m 2800m`, `NODE_OPTIONS=--max-old-space-size=2048` e pausar `clyps-app-1` e `clyps-speaches-1` durante o build.
- O código não está no Git. Há vários backups e tarballs soltos em `/opt/oferta-crm-vps`.

### Telas (todas num componente principal com abas, `app/crm.tsx`, ~39 KB)

Visão geral · Estúdio (embutido) · Pulso (embutido) · Ofertas (funil por etapa e loja) · Grupos · Links e cliques · Vendas · Conexões · Plataformas.
Rotas à parte: `/agendamentos` (fila do WhatsApp), `/estudio` (Estúdio de artes), `/login`, `/setup`.

### Rotas de API

`/api/crm`, `/api/finance`, `/api/estudio/imagem`, `/api/estudio/pulso`, `/api/whatsapp-schedule`, `/api/v1/sales/import`, `/r/[code]` e `/r/[code]/go` (rastreio de clique).

### Banco

Tabelas usadas: `offers`, `groups`, `publications`, `clicks`, `settings`, `owner_access`, `login_attempts`, `affiliate_connections`, `affiliate_sales`, `sales_imports`, `sales_api_keys`, `whatsapp_schedule`, `whatsapp_automation`.

- `offers`, `groups` e `publications` **já têm `owner_id`**. Ofertas e grupos guardam o registro como JSON na coluna `data` (inclui campos extras como `imageUrl` e `persona {nota, tema, motivo}`).
- Tipo `Offer`: título, plataforma, preço, preço anterior, parcelas, cupom, `affiliateUrl`, status (`draft`/`ready`/`published`/`ended`), validade, notas. **Não há** categoria, comissão, nota, vendidos, id do produto na loja nem link original.

### Links

- `lib/affiliate-url.mjs` só valida se o link colado é HTTPS e de um domínio da loja. Não existe gerador.
- `whatsappOfferLink()` devolve o `affiliateUrl` direto. Ou seja, a mensagem do grupo **não passa** pelo rastreio `/r/`, e por isso o Kicks mostra só 10 cliques em 90 dias. O rastreio só vale se `PUBLIC_LINKS_ENABLED=true`.

### Robôs

- `oferta-whatsapp.timer` roda a cada minuto: `scripts/queue-automatic-offer.mjs` (enche a fila só com ofertas de nota de persona ≥ 7) e `scripts/send-whatsapp-schedule.mjs` (envia pelo WAHA, container `waha`).
- Variáveis: `KICKS_AUTO_OFFERS`, `PULSO_URL`, `PULSO_APIKEY`, `PULSO_BRIDGE_TOKEN`, `CRM_SETUP_TOKEN_HASH`, `PUBLIC_LINKS_ENABLED`, `AUTH_SECRET`.
- O robô do Pulso espelha o Kicks a cada 15 min e dá nota de persona às ofertas novas.

### Visual

Todo o design está em `app/globals.css` (~34 KB) e `app/redesign.css` (~39 KB): fundo azul-claro com efeito de vidro, barra de navegação em pílula, cartões claros e um cartão escuro central ("Central de ofertas"), tipografia e botões próprios.

---

## 4. Abordagens consideradas

1. **Evoluir o Kicks atual** — mesmo código, mesmo banco Neon, mesmos CSS. Separar por conta, reorganizar o componente principal em telas e somar os módulos. Ganha: design idêntico por construção, nada do que funciona se perde, o banco já tem `owner_id`. Custa: mexer com cuidado na estrutura de usuário único e nos robôs.
2. **Recomeçar sobre o Supabase da VPS** (o mesmo do Pulso). Ganha: login, regras por usuário e armazenamento prontos. Custa: reescrever tudo e prender o produto dos clientes ao servidor do Pulso (1 CPU, 4 GB, já com Clyps, WAHA e Kicks).

**[Wallie]** Escolheu o caminho 1.

---

## 5. Decisões já tomadas pelo Wallie

- O Kicks será um produto para outros afiliados; o Achadinhos é o protótipo.
- Caminho 1: evoluir o código atual.
- Manter o design atual.
- Prioridade nas funcionalidades; cadastro e AbacatePay desejados, podendo vir por último.
- Hospedagem, domínio e acesso ao servidor: "depois a gente vê". Não bloqueiam o desenvolvimento.
- Vitrine abastecida automaticamente, ranqueada por vendas, nota e comissão (sem persona). O nicho do Wallie é casa.
- Quem entra preenche só um formulário com o nicho.

---

## 6. Design

### 6.1 Contas e acesso

**Contas.** **[Proposta]** Nova tabela `users` (id, e-mail único, nome, hash de senha, papel, criado em). Cada usuário tem uma conta (o `owner_id` que já existe nas tabelas). Papéis:
- `admin` — o Wallie. Cuida da vitrine compartilhada e vê o painel de assinaturas.
- `member` — afiliado assinante.

A conta atual `owner` vira a conta do Wallie (papel `admin`), sem migrar dados de lugar: o usuário dele aponta para `owner_id = 'owner'`.

**Login.** NextAuth com Credentials por **e-mail + senha** (substitui a senha única). Mantém o limite de tentativas que já existe em `login_attempts`, agora por e-mail + IP. **[Builder]** pode trocar a forma de guardar sessão, desde que o `owner_id` saia sempre da sessão no servidor e nunca do navegador.

**Isolamento.** Toda leitura e escrita passa por uma função que recebe o `owner_id` da sessão. Nenhuma rota aceita `owner_id` vindo do cliente. Testes automáticos garantem que uma conta não lê nem altera dado de outra (ver 6.14).

**Cadastro, recuperação de senha e assinatura** — última fase (6.13). Até lá, o cadastro fica fechado e só o Wallie cria contas (para testar com 1 ou 2 afiliados convidados).

### 6.2 Modelo de dados

**[Proposta]** Manter a coluna `data` (JSON) nas tabelas que já a usam, para não quebrar os robôs e a ponte com o Pulso, e acrescentar colunas próprias só para o que precisa de filtro, busca ou ordenação.

Alterações em `offers`:
- `category` (texto), `image_url`, `external_id` (id do produto na loja: itemId da Shopee, MLB do Mercado Livre, ASIN da Amazon), `origin_url` (link original do produto), `commission_rate` (%), `rating`, `sold_count`, `catalog_product_id` (quando veio da vitrine), `source` (`manual`, `url`, `vitrine`), `updated_at`.
- Migração: preencher as colunas novas a partir do JSON existente (`imageUrl`, `persona.tema` como categoria provisória, etc.). Os robôs seguem lendo o JSON até serem atualizados.
- **Compatibilidade com o Pulso.** **[Proposta]** O JSON `data` continua sendo a fonte dos campos que os robôs e o Pulso já escrevem (incluindo `persona`). As colunas novas são mantidas em dia pelo próprio Kicks ao salvar e por um *trigger* no banco quando outro sistema atualiza `data`. Assim o espelhamento do Pulso continua funcionando sem mudar nada do lado dele nas fases 0 a 6.

Tabelas novas:

| Tabela | Para quê |
| --- | --- |
| `users` | Pessoas que fazem login (6.1) |
| `catalog_products` | Vitrine compartilhada, sem dono, abastecida pela rotina diária (6.3) |
| `niches`, `account_niche` | Lista de nichos com palavras-chave/categorias da Shopee, e o nicho escolhido por cada conta (6.3) |
| `favorite_folders`, `favorites` | Favoritos por conta, com pastas |
| `credentials` | Credenciais de afiliado por conta e loja, com segredos cifrados (6.5) |
| `message_templates` | Templates de mensagem por conta (6.6) |
| `ctas` | CTAs do sistema (`owner_id` nulo) e pessoais; `cta_settings` guarda quais do sistema cada conta desligou |
| `shopee_conversions`, `shopee_syncs` | Conversões puxadas da API e o histórico de sincronizações (6.8) |
| `presell_pages`, `presell_groups`, `presell_clicks` | Presell (6.9) |
| `bio_pages`, `bio_links`, `bio_clicks` | Página de bio (6.10) |
| `subscriptions`, `billing_events` | Assinatura AbacatePay e eventos de webhook (6.13) |
| `account_flags` | Recursos ligados por conta (ex.: envio automático pelo WAHA, ponte com o Pulso) |

**Segredos.** **[Proposta]** Cifra AES-256-GCM no servidor com uma chave em variável de ambiente (`KICKS_SECRETS_KEY`). A tela só mostra "salvo" e os 4 últimos caracteres. Nada de segredo pedido ou exibido no chat.

**Migrações.** **[Proposta]** Pasta `migrations/` com arquivos SQL numerados e um script que aplica o que falta (o `package.json` já prevê `db:migrate`, mas o arquivo não existe). Todas idempotentes. Antes de aplicar em produção, rodar numa *branch* da Neon (cópia do banco).

### 6.3 Vitrine (Catálogo)

**De onde vêm os produtos.** Uma vitrine compartilhada, abastecida **automaticamente**, como no Catálogo Viral. O afiliado novo vê ofertas boas logo no primeiro acesso, antes de configurar qualquer coisa.

- **[Wallie]** Abastecimento automático, sem aprovação item a item.
- **[Wallie]** O ranqueamento **não usa a persona**. Ordena por vendas, nota e comissão. A nota de persona continua valendo só para a fila automática do grupo do Wallie.
- **[Wallie]** Para a conta do Wallie, o nicho é **casa**.

Como funciona:
1. **Rotina diária** (timer no servidor): para cada nicho que tenha ao menos uma conta, busca os mais vendidos na Shopee pela API de Afiliados (`productOfferV2`, por palavras-chave e categorias do nicho, ordenado por vendas), com as credenciais do admin. Traz preço, preço anterior, comissão, nota, vendidos e imagem.
2. **Regras de entrada** **[Proposta]**: nota mínima 4,5, um mínimo de vendidos e comissão maior que zero. O builder calibra os números na fase 2 olhando os dados reais, e o admin pode ajustá-los numa tela simples.
3. **Ranking**: combinação de vendidos, nota e comissão. **[Builder]** define a fórmula, que fica documentada no código.
4. **Saída automática**: produto que sai da API, perde a oferta ou fica abaixo das regras some da vitrine na rotina seguinte.
5. **Mercado Livre e Amazon**: entram pelo admin (URL + dados), usando o mesmo "puxar dados" do gerador (6.4). **[Proposta]** Ranqueamento automático dessas lojas fica para uma fase posterior.
6. **Admin**: pode esconder, destacar ou corrigir categoria de qualquer produto. Não precisa aprovar nada.

**Nicho da conta.** **[Wallie]** Quem entra preenche **só um formulário com o nicho**. **[Proposta]**
- Aparece no primeiro acesso, antes da vitrine. Uma lista de nichos (Casa, Cozinha, Eletrônicos e gadgets, Beleza, Moda, Pets, Saúde e bem-estar, Infantil, Fitness, Ferramentas, Games, Papelaria) mais "Outro", com campo de texto para palavras-chave.
- Dá para escolher um nicho principal e, se quiser, palavras-chave extras.
- A vitrine abre filtrada no nicho da conta, com a opção de ver todos os produtos.
- O nicho pode ser trocado depois no Perfil.
- Cada nicho da lista corresponde a palavras-chave e categorias da Shopee usadas na rotina diária. Nicho "Outro" usa as palavras-chave que a pessoa digitou.

Cada conta vê a vitrine do seu nicho, mas **o link sempre é gerado com as credenciais da própria conta** na hora em que ela abre a ficha.

**O que o afiliado vê.**
- Grade mista com selo da loja, foto, título, preço, preço anterior, categoria, percentual e **valor projetado** de comissão.
- Busca por texto; filtro por loja; categorias (Casa, Cozinha, Eletrônicos, Beleza, Moda, Pets, Saúde, Infantil, Alimentos e Bebidas, Livros) e categorias sazonais que o admin liga e desliga (ex.: Natal, Black Friday).
- Estado vazio com sugestão de ajustar busca/filtros.
- Carregamento contínuo ao rolar e botão de voltar ao topo.
- Coração para favoritar; área "Meus favoritos" com pastas.
- Rótulo claro de que a comissão do card é uma projeção.

**Ficha da oferta (janela que abre ao clicar).**
- Informações: nota, vendidos ou número de avaliações, preço original, desconto, preço e comissão.
- "Seu link de afiliado": gerado na hora (6.4). Enquanto gera, mostra "Gerando seu link" e bloqueia copiar/compartilhar. Se a loja não estiver conectada, mostra o motivo e um atalho para Conexões.
- Mensagem pronta montada com o template padrão da conta (6.6).
- Prévia com aparência de conversa do WhatsApp.
- Ações: copiar mensagem, editar, compartilhar, abrir link, copiar foto, trocar headline, abrir no Estúdio, **adicionar às minhas ofertas** (cria a oferta no funil da conta, com o link dela).
- Dica do fluxo: copiar a foto antes do texto no WhatsApp.

**Onde entra.** Nova aba **Catálogo** na navegação. O funil atual (aba Ofertas) continua sendo "as minhas ofertas".

### 6.4 Gerador de link de afiliado

Nova aba **Gerar link**: escolhe a loja, cola a URL do produto, recebe o link da conta e, opcionalmente, **puxa os dados** do produto para criar uma oferta.

| Loja | Como gera | Observação |
| --- | --- | --- |
| Shopee | Mutation `generateShortLink` da API de Afiliados, com AppID + segredo da conta. Resultado `s.shopee.com.br/...` | Exige API liberada pela Shopee para aquela conta (pode levar de 3 a 5 dias úteis) |
| Mercado Livre | **[Proposta]** Montado no servidor: URL do produto + `matt_word` (etiqueta) + `matt_tool` (ID), extraídos de um link de afiliado que a pessoa cola uma vez em Conexões | Sem extensão do Chrome; funciona no celular. O link curto `meli.la` fica de fora. **Verificar na fase 1** que a comissão é atribuída com um pedido de teste |
| Amazon | URL do produto + `tag` da conta (`?tag=...`) | Encurtamento `amzn.to` fica de fora da v1 |

**Se uma verificação falhar.** **[Proposta]**
- Mercado Livre não atribuir comissão com o link montado: a loja volta ao modo de hoje (a pessoa cola o próprio link de afiliado em cada oferta) e a extensão do Chrome entra como candidata a uma fase posterior.
- Conta sem API de Afiliados da Shopee: o gerador da Shopee funciona no modo "cole seu link", os produtos da Shopee entram na vitrine pelo admin como os das outras lojas, e o Analytics fica bloqueado com o aviso de como pedir a API.

"Puxar dados": **[Builder]** escolhe a fonte por loja. Shopee pela API (`productOfferV2` por itemId). Mercado Livre e Amazon por leitura da página do produto no servidor; se falhar, a pessoa preenche à mão.

**Rastreio de cliques.** **[Proposta]** Configuração por conta "usar link rastreado nas mensagens". Ligada, a mensagem usa `/r/{code}` (conta clique e redireciona para o link de afiliado). Desligada, manda o link de afiliado direto, como hoje. Para a conta do Wallie começa **desligada**, para não mudar o comportamento atual sem ele decidir.

### 6.5 Conexões

A aba Conexões passa a ter, por loja:
- **Shopee:** AppID e segredo (cifrado). AppID sozinho pode ser salvo (serve para reconhecer links que a pessoa criou na própria Shopee). Guia de como pedir a API.
- **Mercado Livre:** campo para colar um link de afiliado (curto ou completo); o Kicks extrai `matt_word` e `matt_tool` e mostra os dois para conferência. Guia.
- **Amazon:** tag de rastreamento. Guia.

Estado de cada loja em três níveis, para não repetir o problema do Catálogo Viral ("sincronizado" na configuração mas falhando na hora de gerar): **não configurada**, **salva**, **testada** (o botão "Testar" gera um link de verdade e mostra o resultado).

A seção "API para receber vendas" continua como está. A aba Plataformas continua controlando quais lojas a conta usa.

### 6.6 Templates e CTAs

**Templates.**
- Lista de templates da conta; criar, editar, duplicar, excluir; marcar um como padrão.
- Editor com negrito, itálico e riscado no formato do WhatsApp (`*`, `_`, `~`), emojis, restaurar padrão e prévia ao lado.
- Variáveis: `{{headline}}`, `{{titulo}}`, `{{preco_original}}`, `{{preco}}`, `{{desconto}}`, `{{desconto_destaque}}`, `{{cupom}}`, `{{parcelas}}`, `{{vendedor}}`, `{{avaliacao}}`, `{{vendidos}}`, `{{link}}`.
- Aviso quando uma variável usada está vazia para a oferta da prévia. Linha com variável vazia some da mensagem final (ex.: sem cupom, a linha do cupom não aparece).
- O formato atual de `lib/offer-message.mjs` vira o template "Padrão" — **o mesmo texto que o grupo recebe hoje**. A linha "Publicidade · link de afiliado" já foi tirada a pedido do Wallie em novembro de 2026; o grupo não a recebe hoje e o padrão continua sem ela. Outras contas podem incluir uma linha de aviso no template delas, se quiserem.
- A fila automática do WhatsApp passa a montar a mensagem com o template padrão da conta.

**CTAs (headlines).**
- Duas listas: **Meus CTAs** (criados pela conta) e **CTAs do sistema** (ligar/desligar um a um).
- "Trocar headline" na ficha e no template sorteia entre os CTAs ativos.
- A lista inicial do sistema: **[Wallie]** precisa aprovar. **[Proposta]** começar pelas headlines que o Achadinhos já usa; eu escrevo um rascunho para ele aprovar antes de publicar.

Onde entra: nova aba **Templates**, com CTAs numa seção da mesma tela.

### 6.7 Estúdio

O Estúdio atual continua igual (arte "Oferta (verde)", "Legenda (fotos e vídeo)", Stories animado, "Stories do dia → Pulso"). Acréscimos:
- **Puxar dados por URL** (usa o mesmo serviço do gerador).
- **Foto própria:** upload de imagem com título, preços e URL preenchidos à mão.
- **Formato Feed 1:1** além do Stories 9:16, mantendo o mesmo layout da arte, só reenquadrado.

**[Proposta]** As abas Pulso e "Stories do dia → Pulso" só aparecem para contas com o recurso `pulso_bridge` ligado (a do Wallie). Para os demais afiliados o Estúdio funciona sem o Pulso.

Fora desta versão: modelos sazonais extras e estilos salvos por formato.

### 6.8 Shopee Analytics

Nova seção dentro da aba **Vendas** ("Shopee Analytics"), por conta, usando as credenciais da Shopee da conta.

- Sem período escolhido, a tela pede: **Ontem**, **7 dias**, **Este mês** ou **período personalizado**. Escolher dispara a sincronização (`conversionReport` da API de Afiliados) e guarda em `shopee_conversions`.
- Indicadores: comissão estimada, vendas geradas (GMV), pedidos, itens vendidos. Textos explicando que GMV e pedidos incluem pendentes, que a comissão confirmada considera pedidos concluídos e que itens exclui cancelados e não pagos.
- Desempenho: top 5 produtos, top 5 lojas, comissão por dia.
- Performance diária: data, pedidos, comissão estimada, itens, valor; exportar CSV.
- Tabela detalhada: busca por produto ou número do pedido, filtro por status, paginação; colunas produto, comissão, %, data, status, pedido, loja, valor.
- Glossário curto na tela: GMV, comissão estimada e repasse (o pagamento de verdade acontece no programa da Shopee).

**[Proposta]** As conversões da Shopee ficam separadas de `affiliate_sales` (vendas manuais/CSV/API). A aba Vendas mostra as duas fontes em seções distintas, sem somar.

### 6.9 Presell

Página pública para levar visitantes a um grupo de WhatsApp. Uma por conta na v1.

- Endereço: `/p/{slug}` no domínio do Kicks. **[Builder]** pode trocar por domínio próprio quando a hospedagem for definida.
- Tela de edição com três abas, como no Catálogo Viral:
  - **Página:** modelo, foto (até 5 MB), título, subtítulo, texto do botão, cores, fundo sólido ou degradê, benefícios com ícones, contador, vagas, prévia ao vivo, publicar/despublicar.
  - **Grupo:** lista de grupos (nome interno, link de convite `chat.whatsapp.com`, limite por grupo, status, ordem), limite padrão, cliques por grupo, reiniciar rodízio, zerar contador. Salvar grupo é separado de salvar a página, e mudanças nos grupos valem na hora sem republicar.
  - **Estatísticas:** 24h, 7 dias, 30 dias, tudo; cliques no tempo, total, grupo ativo, UTMs, referrer, dispositivo, últimos cliques. País só se o cabeçalho de geolocalização existir na hospedagem. **[Builder]**
- Rodízio: manda para o primeiro grupo ativo até bater o limite e passa para o próximo. Sem limite próprio e sem limite padrão, o grupo não tem limite. Quando todos baterem o limite: **[Proposta]** continua mandando para o último grupo ativo e mostra um aviso no painel.
- Meta Pixel: campo de Pixel ID (eventos no navegador). Conversions API (token) fica para depois. **[Proposta]**
- O contador e as "vagas" da página são elementos visuais configurados pela pessoa; o painel deixa isso claro.

**Visual da página pública.** É uma página nova, vista pelo público final, não pelo afiliado. **[Proposta]** Seguir a linguagem visual do Kicks (mesma tipografia, vidro, pílulas) com os modelos variando só cores e fundo. Os modelos iniciais passam pelo Wallie antes de publicar.

### 6.10 Página de bio

- Endereço público `/b/{slug}`.
- Modelos: **Marketplaces** (blocos para WhatsApp, Shopee, Mercado Livre, Amazon, Instagram), **Em branco**, **Minimalista escuro**.
- Editor: nome, foto, texto curto, lista de links (título, URL, ícone, ordem, ligado/desligado), prévia, publicar.
- Contagem de cliques por link.
- Mesma regra visual da presell.

### 6.11 Navegação e perfil

Navegação nova, no mesmo componente e estilo da barra atual:
Visão geral · **Catálogo** · Ofertas · **Gerar link** · **Templates** · Estúdio · Grupos · **Captação** (Presell e Bio) · Links e cliques · Vendas (com Shopee Analytics) · Conexões · Plataformas · Pulso (só contas com o recurso).

**[Builder]** Se a barra não couber na largura atual, agrupar itens usando um padrão que já exista no CSS (ex.: as pílulas de segmento "Ofertas / Grupos / Publicações" da Central de ofertas). Não criar componente visual novo sem passar pelo Wallie.

**Regra visual para componentes novos.** **[Proposta]**
- Telas que já existem ficam idênticas no computador.
- Componentes que ainda não existem no Kicks (janela da ficha, prévia em balão de WhatsApp, barra do editor de template, gráficos do Analytics e da presell, pastas de favoritos, grade com rolagem contínua) podem ganhar CSS novo, mas **só com os tokens que já existem** (cores, raios, sombras, fontes, espaçamentos) e imitando os componentes vizinhos. Nada de cor, fonte ou estilo novo.
- Cada componente novo é mostrado ao Wallie no ambiente de teste na revisão da fase. Ajuste visual pedido por ele entra antes da fase seguinte.

**Celular.** **[Proposta]** Afiliados vão usar muito pelo celular. No telefone, as telas reorganizam os mesmos componentes (empilhar colunas, rolagem lateral das pílulas), sem mudar o visual. Compartilhar usa o compartilhamento nativo do celular (texto e foto juntos, quando o navegador permite), com "copiar" como alternativa.

**Perfil:** nome, foto, e-mail (só leitura), Instagram, TikTok, trocar senha. Idioma e tema ficam de fora.

**Visão geral:** continua igual; os números passam a ser da conta logada. **[Builder]** pode acrescentar cartões que já existam no padrão visual (ex.: comissão estimada da Shopee no mês) se couber sem mudar o layout.

### 6.12 WhatsApp e robôs

- O WAHA instalado é a versão gratuita, que conecta **um** número. **[Proposta]** O envio automático para grupos fica como recurso por conta (`auto_whatsapp` em `account_flags`), ligado só na conta do Wallie. Os outros afiliados divulgam copiando e compartilhando, como no Catálogo Viral. Envio automático para todos depende de uma versão do WAHA com várias sessões (paga) e entra como decisão de produto futura.
- `queue-automatic-offer.mjs` e `send-whatsapp-schedule.mjs` passam a percorrer só as contas com o recurso ligado e a filtrar tudo por `owner_id`.
- A ponte com o Pulso e o espelhamento de 15 min continuam só para a conta do Wallie.
- Links que já estão no grupo continuam funcionando: nenhuma rota `/r/` ou oferta enviada é apagada ou renomeada.

### 6.13 Cadastro e assinatura (última fase)

- **Cadastro:** e-mail, nome, senha; confirmação de e-mail; recuperação de senha por e-mail. **[Wallie]** precisa escolher o serviço de e-mail (ver seção 8).
- **AbacatePay (assinatura):**
  - Produto com ciclo (mensal, por exemplo) criado na AbacatePay.
  - Ao assinar, o Kicks cria um checkout de assinatura para aquela conta e manda a pessoa para a página de pagamento da AbacatePay (cartão ou Pix Automático).
  - Webhook do Kicks recebe os eventos (`subscription.completed`, `subscription.renewed`, `subscription.cancelled` e as falhas de cobrança), valida a assinatura HMAC-SHA256 e atualiza `subscriptions`. Todo evento fica em `billing_events` para auditoria; eventos repetidos não são processados duas vezes.
  - Acesso liberado com assinatura `ACTIVE` (inclui teste grátis, se houver). Cancelada: a conta entra em modo leitura (vê os dados, não gera link nem envia).
  - Desenvolvimento no Modo Teste da AbacatePay. Em produção a conta precisa ter assinaturas liberadas.
  - A chave da API entra como variável de ambiente no servidor, nunca no chat.
- **Preço, ciclo, teste grátis e o que cada plano inclui:** **[Wallie]** decide. Nada de preço inventado na tela; fica em branco até ele definir.
- **Primeiro acesso:** o formulário de nicho (6.3) e depois um passo a passo curto: conectar uma loja, testar o link, abrir a primeira oferta da vitrine e copiar a mensagem. O formulário de nicho já existe desde a fase 2 para as contas criadas pelo admin.

### 6.14 Qualidade e segurança

- Testes com o `node --test` que o projeto já prevê, cobrindo: geração de link por loja, extração de `matt_word`/`matt_tool`, montagem do template (incluindo variáveis vazias), rodízio da presell, validação do webhook da AbacatePay, cifra de segredos e **isolamento entre contas** (uma conta tentando ler/alterar dado da outra em cada rota).
- Conferência visual: antes de entregar cada fase, capturas das telas existentes comparadas com as de hoje. Diferença visual em tela antiga é defeito.
- Rotas públicas (`/p`, `/b`, `/r`) com limite de requisições e sem dados de conta além do necessário.
- Webhooks e chamadas a APIs externas com tempo limite e registro de erro.

### 6.15 Código, ambiente de teste e entrega

- **[Proposta]** Repositório privado no GitHub (como o Pulso). Primeiro commit = código exatamente como está na VPS, sem os backups e tarballs soltos, sem `.env`/`runtime.env` e sem `node_modules`/`.next`.
- **Fonte da verdade.** **[Proposta]** É a pasta de onde o container em produção é construído (`/opt/oferta-crm-vps/app`), conferida contra o container rodando antes do primeiro commit. Arquivos `*.before-*` e tarballs ficam fora.
- **Mudanças durante a reformulação.** **[Proposta]** A partir do primeiro commit, toda mudança em produção — inclusive ajustes pequenos pedidos em outras conversas, como os dos Stories — vai primeiro para o repositório e chega à VPS por `git pull`. Nada de editar arquivo direto no servidor. Assim a versão nova não perde correções feitas no meio do caminho.
- **Infraestrutura das fases 0 a 6.** **[Proposta]** Continua na VPS atual: fotos enviadas num volume em disco do container, rotinas (vitrine, sincronização da Shopee) em timers do servidor como os de hoje. Nenhum serviço pago entra sem o OK do Wallie. A hospedagem é revista antes da fase 7, quando o Kicks abrir para outros afiliados.
- **[Proposta]** Quebrar `app/crm.tsx` em componentes por aba **antes** de somar funcionalidades, sem mudar nenhuma classe CSS ou marcação visual. Essa etapa é validada pela conferência visual.
- **[Proposta]** Ambiente de teste: um segundo container na VPS, num subdomínio de teste, ligado a uma *branch* da Neon. A versão nova só substitui `ofertas.wallie.site` com aprovação do Wallie.
- **[Wallie, depois]** Hospedagem final, domínio do produto e acesso ao servidor ("depois a gente vê o acesso").

---

## 7. Fases

Cada fase termina com testes passando, conferência visual e o Wallie testando no ambiente de teste.

| Fase | Entrega |
| --- | --- |
| 0. Base | Repositório; `crm.tsx` quebrado em telas sem mudança visual; migrações; tabela `users` e login por e-mail (cadastro fechado); `account_flags`; robôs filtrando por conta |
| 1. Conexões e links | Conexões novas com teste; gerador de link (Shopee, Mercado Livre, Amazon); puxar dados; opção de link rastreado. Pedido de teste no Mercado Livre para confirmar a atribuição |
| 2. Vitrine | `catalog_products`, rotina diária automática por nicho, regras e ranking, formulário de nicho, ajustes do admin, aba Catálogo, ficha da oferta, favoritos com pastas, "adicionar às minhas ofertas" |
| 3. Templates e CTAs | Editor, variáveis, template padrão igual ao atual, CTAs; fila do WhatsApp usando o template |
| 4. Shopee Analytics | Sincronização, indicadores, rankings, performance diária, tabela detalhada, CSV |
| 5. Captação | Presell (página, grupos, rodízio, estatísticas, Pixel) e página de bio |
| 6. Estúdio | Puxar por URL, foto própria, Feed 1:1, Pulso só para contas com o recurso |
| 7. Cadastro e assinatura | Cadastro aberto, e-mail, recuperação de senha, AbacatePay, modo leitura, onboarding |
| Depois | Comunidade, missões, Rewards, tutor, relatos, Baú de Anúncios, extensão do Chrome para o Mercado Livre, envio automático para várias contas |

---

## 8. Pendências

### Só o Wallie decide (não bloqueiam as fases 0 a 6)

1. Preço, ciclo, teste grátis e conteúdo do plano (fase 7).
2. Serviço de e-mail para confirmação e recuperação de senha (fase 7).
3. Nome/domínio do produto e onde ele vai rodar (antes de abrir para outros afiliados).
4. Aprovar a lista inicial de CTAs do sistema e os modelos da presell e da bio.

### Ficam com o builder

- Organização interna dos componentes e das rotas de API.
- Detalhes de paginação, cache e índices do banco.
- Fonte exata do "puxar dados" para Mercado Livre e Amazon, com fallback manual.
- Geolocalização de cliques (só se a hospedagem fornecer).
- Como agrupar a navegação se não couber, usando padrões visuais existentes.

### Para verificar cedo

- Endpoint e assinatura exatos da API de Afiliados da Shopee Brasil (`generateShortLink`, `productOfferV2`, `conversionReport`), com as credenciais do Wallie.
- Atribuição de comissão do link do Mercado Livre montado com `matt_word` + `matt_tool` (pedido de teste).
- Se o Wallie já tem a API de Afiliados da Shopee liberada.
