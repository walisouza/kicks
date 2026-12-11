# Catálogo Viral e MVA — estudo da plataforma e da jornada do usuário

**Data da análise** · 8 de dezembro de 2026  
**Plataforma** · [Catálogo Viral](https://catalogo.ananeves.com.br/catalog)  
**Método** · Percurso no navegador em uma sessão autenticada, testes de leitura e de interação com estados reversíveis, conferência da oferta pública e consulta às fontes oficiais dos programas de afiliados.

## 1. Resumo executivo

O Catálogo Viral reúne curadoria de produtos, geração de links de afiliado, preparação de ofertas, criação de imagens, captação para grupos de WhatsApp e acompanhamento de resultados da Shopee. Ele faz parte do **Mecanismo de Vendas Automáticas (MVA)**, que combina treinamento, comunidade, suporte e recompensas com a ferramenta.

1. **O catálogo exibe produtos da Shopee, do Mercado Livre e da Amazon.** A hipótese de integração com Shopify ficou sem evidência nas telas, nos geradores e nos materiais consultados. A própria interface de Story identifica os três marketplaces suportados. [Catálogo](https://catalogo.ananeves.com.br/catalog) · [Criar Story](https://catalogo.ananeves.com.br/story-oferta)
2. **O Mercado Livre tem duas etapas distintas.** A vitrine já mostra ofertas e dados mesmo quando a extensão está indisponível. O link de afiliado personalizado é gerado pela extensão do Catálogo no Chrome para computador, usando a sessão do Mercado Livre e a identificação da afiliada. O modal também associa a atualização de preço em tempo real à extensão. [Credenciais do Mercado Livre](https://catalogo.ananeves.com.br/credenciais/mercado-livre/como-obter) · [Gerador do Mercado Livre](https://catalogo.ananeves.com.br/mercado-livre/gerador-links)
3. **A Shopee teve o fluxo mais completo demonstrado.** Uma oferta do catálogo produziu link curto e mensagem pronta. Uma URL original carregou dados no editor de arte. O Analytics sincronizou conversões ao escolher um período, com visão de pedidos, produtos, lojas e comissões. [Credenciais Shopee](https://catalogo.ananeves.com.br/credenciais/shopee/como-obter) · [Shopee Analytics](https://catalogo.ananeves.com.br/analytics/shopee)
4. **Há três momentos financeiros.** A pessoa paga pelo acesso ao MVA na Kiwify. O consumidor compra o produto no marketplace. O programa de afiliados valida e repassa a comissão. Pontos de missões são uma quarta unidade, com uso no MVA Rewards. [Oferta do MVA](https://bio.ananeves.com.br/) · [Checkout Kiwify](https://pay.kiwify.com.br/m507zx2) · [MVA Rewards](https://catalogo.ananeves.com.br/rewards)
5. **O principal valor aparece no detalhe do produto.** A mesma ação que abre os dados da oferta reúne link, texto pronto, preview, imagem, editor de Story e roteiro. A presell resolve outra etapa da jornada, a captação de pessoas para os grupos. [Catálogo](https://catalogo.ananeves.com.br/catalog) · [Página de Presell](https://catalogo.ananeves.com.br/presell)

**Como ler as evidências.** “Testado” indica que a interação ou tela foi aberta e o estado descrito foi observado. “Documentado” indica uma função explicada pela plataforma ou pelo provedor. “Pendente” indica uma etapa que exigia outro acesso, configuração ou operação real. A inspeção ocorreu na interface disponível para a conta da sessão e se concentra em jornadas de usuário. O backend, as permissões da extensão, o painel administrativo e os dados operacionais de outras contas ficaram fora da verificação.

## 2. Mapa da plataforma

| Área | O que a pessoa consegue fazer | Superfície |
| --- | --- | --- |
| Catálogo | Buscar, filtrar, abrir ofertas e acessar favoritos com pastas | [Catálogo](https://catalogo.ananeves.com.br/catalog) |
| Gerar Link de Afiliado | Converter uma URL externa da Shopee, do Mercado Livre ou da Amazon | [Seleção do marketplace](https://catalogo.ananeves.com.br/gerador-links) |
| Configurar Credenciais | Configurar os identificadores e os requisitos de cada marketplace | [Credenciais](https://catalogo.ananeves.com.br/credenciais) |
| Shopee Analytics | Sincronizar conversões por período, explorar rankings e consultar pedidos e comissões | [Shopee Analytics](https://catalogo.ananeves.com.br/analytics/shopee) |
| Templates de Ofertas | Montar mensagens reutilizáveis com variáveis, preview e ações de divulgação | [Templates](https://catalogo.ananeves.com.br/templates) |
| CTAs | Criar chamadas pessoais e selecionar quais chamadas do sistema ficam ativas | [CTAs](https://catalogo.ananeves.com.br/headlines) |
| Criar Story de Oferta | Criar arte de Story ou feed usando URL de produto ou uma foto própria | [Editor de Story](https://catalogo.ananeves.com.br/story-oferta) |
| Página de Presell | Publicar uma página de entrada em grupos e monitorar cliques | [Presell](https://catalogo.ananeves.com.br/presell) |
| Página para BIO | Iniciar uma página de links a partir de modelos | [Página para BIO](https://catalogo.ananeves.com.br/profile/bio) |
| Baú de Anúncios | Assistir a materiais de referência e consultar transcrições | [Baú de Anúncios](https://catalogo.ananeves.com.br/bau-de-anuncios) |
| Comunidade | Ler publicações, reagir, comentar, postar e abrir perfis | [Comunidade](https://catalogo.ananeves.com.br/comunidade) |
| Missões | Acompanhar nível, cursos, saldo e ações que rendem pontos | [Missões](https://catalogo.ananeves.com.br/missoes) |
| MVA Rewards | Ver prêmios, saldo e histórico de resgates | [MVA Rewards](https://catalogo.ananeves.com.br/rewards) |
| Perfil | Editar apresentação e redes sociais, selecionar idioma e aparência | [Perfil](https://catalogo.ananeves.com.br/profile) |
| Tutor e relatos | Consultar o tutor no chat e abrir relato de problema técnico | [Relatar Problemas](https://catalogo.ananeves.com.br/reports) |
| Acessar MVA | Abrir o treinamento em área externa de membros | [Kiwify Members](https://members.kiwify.com/) |

O topo concentra Catálogo, Comunidade, Missões, Rewards, acesso às aulas, notificações, idioma, tema e conta. Ferramentas de produção ficam no menu lateral recolhível, com submenus para Analytics e criação de páginas. No perfil, há foto, nome, e-mail somente leitura, bio de até 160 caracteres, Instagram, TikTok e link para o perfil da comunidade. O idioma pode ser português, espanhol ou inglês. A interface da conta observada também exibia o selo do curso. [Perfil](https://catalogo.ananeves.com.br/profile) · [Catálogo](https://catalogo.ananeves.com.br/catalog)

## 3. Jornada de ponta a ponta

```mermaid
flowchart TD
    A["Oferta pública do MVA"] --> B["Checkout Kiwify"]
    B --> C["Acesso ao curso e ao Catálogo"]
    C --> D["Configurar conta de afiliado"]
    C --> E["Escolher produto ou colar URL"]
    D --> F["Gerar link rastreável"]
    E --> F
    F --> G["Montar mensagem, arte ou roteiro"]
    G --> H["Divulgar no canal escolhido"]
    C --> I["Publicar bio ou presell"]
    I --> H
    H --> J["Consumidor abre a oferta"]
    J --> K["Checkout do marketplace"]
    K --> L["Validação e repasse pelo programa"]
    K --> M["Conversões Shopee no Analytics"]
    C --> N["Comunidade, missões e recompensas"]
```

| Etapa | Objetivo e ação da pessoa | Retorno visível | Dependência ou ponto de atenção |
| --- | --- | --- | --- |
| Descoberta | Entender o MVA e a proposta de vender como afiliado | Landing apresenta produto, textos, artes, páginas, tutor e comunidade | Material comercial usa alegações de atualização em tempo real e desempenho que exigiriam validação própria |
| Compra e entrada | Escolher a oferta, pagar e acessar o treinamento | Checkout externo e link para o ambiente de membros | O passo de liberação após pagamento veio da oferta. A abertura das aulas encontrou a tela de login da Kiwify |
| Preparação | Associar o Catálogo à conta de afiliado existente | Indicador de credenciais e tutoriais | Requisitos variam por loja. No Mercado Livre, credencial salva e extensão detectada são estados diferentes |
| Descoberta de ofertas | Buscar um item do nicho, comparar valores e abrir a ficha | Foto, origem, preço, comissão, categoria e dados adicionais | A atualidade e os detalhes variam por produto e por integração |
| Ativação | Obter um link rastreável e uma primeira mensagem ou arte | Preview, link, texto e ações para copiar ou compartilhar | A mensagem de oferta pode ficar bloqueada quando o link ainda está sendo gerado ou a integração está indisponível |
| Captação | Criar entrada para redes e grupos | Bio com links ou presell com destino de WhatsApp | Link do grupo deve ser salvo separadamente das alterações visuais da presell |
| Divulgação | Levar a oferta ao grupo ou rede social | Cópia, compartilhamento, exportação de arte e abertura do destino | O envio e o clique final do consumidor acontecem fora do Catálogo nos fluxos observados |
| Conversão e retorno | Ver pedidos, comissões e resultados das campanhas | Shopee Analytics, cliques da presell e indicadores de missões | Clique na presell, entrada no grupo, pedido, comissão validada e saldo pago são eventos diferentes |
| Retenção | Aprender com pares, cumprir marcos e voltar a buscar ofertas | Feed, tutor, pontos, níveis e catálogo de prêmios | Algumas missões são automáticas e outras exigem comprovante |

**Primeiro valor percebido.** A vitrine pode ser explorada antes de concluir toda a configuração. O marco de ativação mais claro é abrir a primeira oferta e conseguir copiar uma divulgação que já contém o link da própria conta. No teste com a Shopee, a mensagem ficou disponível após a conversão automática. No Mercado Livre, a aba permitia ver o produto e copiar a imagem, mas, com a extensão indisponível, o texto de divulgação permanecia aguardando link. [Catálogo](https://catalogo.ananeves.com.br/catalog)

**Caminho do consumidor.** Uma pessoa pode receber uma oferta diretamente por mensagem ou encontrar antes uma bio ou presell. A presell abre o convite para o grupo. A compra do produto ocorre quando a pessoa segue o link de afiliado para a loja. A página pública da presell foi aberta e exibia foto ou identidade da campanha, benefícios, contador, vagas e CTA de entrada no grupo. O CTA de entrada e a compra do produto ficaram sem teste de conclusão. [Página de Presell](https://catalogo.ananeves.com.br/presell)

## 4. Como as ofertas entram e como os links são gerados

### 4.1 Duas portas de entrada para produtos

| Porta de entrada | O que chega para o usuário | Evidência |
| --- | --- | --- |
| Vitrine pronta | Grade mista com produtos identificados por marketplace e categoria | Catálogo carregou ofertas antes de qualquer nova ação de integração durante a auditoria |
| URL fornecida pela pessoa | Link de afiliado no gerador ou carregamento de dados nas ferramentas que exibem **Puxar dados** | No editor de Story, a URL original da Shopee trouxe produto, preço, preço anterior, desconto e imagem para o preview |
| Imagem própria | Entrada manual de foto e informações da oferta no módulo de Story | Formulário com imagem, título, preços e URL, com editor condicionado à escolha da imagem |

A jornada pode começar em um item pronto porque a plataforma já oferece uma vitrine abastecida. O mecanismo que decide **como buscar, importar, ranquear e atualizar** toda a base ficou sem comprovação. Abrir um produto por URL e gerar seu link da conta demonstram operações diferentes do abastecimento dessa vitrine. Também ficou sem confirmação se a base vem de seleção editorial, APIs com credenciais próprias, processos de terceiros ou uma combinação. A oferta pública descreve produtos populares e atualização em tempo real. A sessão mostrou dados já disponíveis e regras específicas de atualização por integração. [Oferta pública](https://bio.ananeves.com.br/) · [Catálogo](https://catalogo.ananeves.com.br/catalog) · [Criar Story](https://catalogo.ananeves.com.br/story-oferta)

### 4.2 Matriz de conexões por marketplace

| Marketplace | Configuração da pessoa | Dados ou resultado que apareceram | Limites e verificações |
| --- | --- | --- | --- |
| **Shopee** | AppID numérico e segredo da API oficial de Afiliados. O AppID sozinho pode ser salvo para reconhecer, nos Templates, links criados pela própria afiliada na Shopee | Vitrine e ficha com avaliação, vendidos, preço de referência, preço com desconto e comissão. Uma oferta gerou link em `s.shopee.com.br` e liberou os controles da mensagem. Um teste de Analytics trouxe conversões após sincronização | API sujeita à ativação pela Shopee. O guia do Catálogo estima de 3 a 5 dias úteis quando precisa solicitá-la. A estrutura interna de ingestão continua pendente. [Guia Shopee](https://catalogo.ananeves.com.br/credenciais/shopee/como-obter) · [Gerador Shopee](https://catalogo.ananeves.com.br/shopee/gerador-links) |
| **Mercado Livre** | Chrome no computador, extensão do Catálogo, sessão ativa de afiliado no Mercado Livre, Etiqueta `matt_word` e ID da Ferramenta `matt_tool`. O formulário extrai os dois campos de um link de afiliado curto `meli.la` ou completo | Vitrine e ficha renderizaram com preço, comissão, avaliações ou vendidos conforme o item. O modal exibia o link original do anúncio. Com a extensão indisponível, preço ao vivo e link personalizado ficaram limitados | A configuração da conta aparecia sincronizada e, ao mesmo tempo, a extensão não era detectada. O guia descreve instalação via ZIP, modo do desenvolvedor e carregamento da pasta. A geração pelo Catálogo é documentada para desktop, sem suporte mobile nesse fluxo. [Guia Mercado Livre](https://catalogo.ananeves.com.br/credenciais/mercado-livre/como-obter) · [Gerador Mercado Livre](https://catalogo.ananeves.com.br/mercado-livre/gerador-links) |
| **Amazon** | Tag/ID de Rastreamento do Amazon Associados. ID e segredo da API de Criadores aparecem como opcionais. O gerador menciona a sessão do Amazon Associados via cookie e o tutorial relaciona a extensão ao encurtamento | A ficha devolveu uma URL `amazon.com.br/dp/ASIN?tag=…`, com preço, comissão, nota e número de avaliações. Havia a ação **Gerar novamente** | O seletor menciona `amzn.to`, enquanto o resultado observado usava URL do produto com tag. O encurtamento via sessão não foi verificado. A origem e a frequência dos dados da vitrine também não foram estabelecidas. [Guia Amazon](https://catalogo.ananeves.com.br/credenciais/amazon/como-obter) · [Gerador Amazon](https://catalogo.ananeves.com.br/amazon/gerador-links) |
| **Shopify** | Nenhum cadastro de loja Shopify apareceu em Credenciais | Nenhuma fonte de produtos, gerador, sincronização ou checkout Shopify apareceu na navegação inspecionada | Integração sem evidência. Shopify e Shopee são plataformas diferentes. A evidência encontrada para geração de links e Analytics é da Shopee. [Credenciais](https://catalogo.ananeves.com.br/credenciais) · [Geradores](https://catalogo.ananeves.com.br/gerador-links) · [Criar Story](https://catalogo.ananeves.com.br/story-oferta) |

**Exemplo de comportamento observado.** Uma ficha Shopee apresentou nota 3,1 e 552 vendidos no estado inicial. A ficha passou a mostrar nota 4,9 e 70 vendidos depois do carregamento. O preço e o desconto permaneceram iguais no exemplo. Isso comprova atualização assíncrona de campos naquela sessão. A origem de cada valor, quando a atualização acontece e qual fonte prevalece em todos os casos ficaram sem confirmação. [Catálogo](https://catalogo.ananeves.com.br/catalog)

### 4.3 O que os estados de conexão significam

- **Sincronizado na aba de credenciais** indica que a interface reconheceu dados cadastrados. A verificação de que é possível gerar um link precisa ocorrer no gerador ou na ficha de produto.
- **Gerando seu link** aparece antes de habilitar a cópia e o compartilhamento em um fluxo de conversão automática.
- **Extensão não detectada** aparece na configuração do Mercado Livre e bloqueia o percurso normal de geração observado.
- **Atualize a extensão para preço em tempo real** aparece na ficha do Mercado Livre, onde os valores já exibidos continuam disponíveis para consulta.
- **Comissão do card** é uma projeção exibida para a oferta. Por exemplo, um item do Mercado Livre de R$ 51,19 mostrou R$ 6,14 a 12%. A comissão de um pedido efetivo depende da atribuição, do status e das regras do programa. [Catálogo](https://catalogo.ananeves.com.br/catalog) · [Credenciais](https://catalogo.ananeves.com.br/credenciais)

## 5. Vitrine, divulgação e destaques

### 5.1 Busca, filtros e favoritos

A vitrine inicial mistura os três marketplaces. Há busca textual e filtros de origem para Shopee, Mercado Livre e Amazon. O filtro Mercado Livre retornou apenas cards dessa origem durante o teste. Uma busca deliberadamente sem correspondência levou a um estado vazio com sugestão para ajustar os termos ou filtros. As categorias visíveis incluíam Natal, Alimentos e Bebidas, Beleza, Casa/Cozinha/Decoração, Eletrônicos, Infantil/Baby, Moda, Pets e Saúde. Também apareceram cards classificados como Livros. O carregamento busca mais produtos conforme a lista avança e existe um atalho para o topo. [Catálogo](https://catalogo.ananeves.com.br/catalog)

O destaque de **Natal** aparece como filtro sazonal. A origem do item é indicada pelo selo da loja. Cada card resume título, foto, preço, categoria quando exibida, percentual e valor projetado de comissão. O coração salva o produto. **Meus Favoritos** abre uma área própria que oferece criação de pasta e orienta a voltar ao coração dos cards quando nenhuma oferta foi salva. A regra de ordenação da vitrine e critérios de ranqueamento ou rotulagem como “viral” ficaram sem evidência na interface. [Catálogo](https://catalogo.ananeves.com.br/catalog)

### 5.2 Ficha de produto e mensagem

| Elemento | Função na jornada |
| --- | --- |
| Informações do produto | Exibe avaliação, vendas ou número de avaliações, preço original e desconto quando disponíveis, além do preço e da comissão |
| Seu link de afiliado | Exibe o link para copiar ou orienta a configurar a integração. O produto original pode ter um atalho próprio |
| Mensagem pronta | Combina headline, nome do produto, desconto quando disponível, preço, link e aviso de variação de preço e estoque |
| Preview | Mostra a formatação de mensagem e os valores preenchidos com aparência de conversa |
| Ações | Copiar, editar, compartilhar, abrir o link, copiar a foto, trocar headline e criar uma imagem de Story |
| Gerador de Roteiros | Oferece 30 segundos, 1 minuto e 3 minutos, com ação para sugerir um roteiro viral. A geração final de um roteiro ficou sem teste |

O próprio modal sugere copiar a imagem antes do texto ao divulgar no WhatsApp para que a foto chegue junto, sem depender do preview da URL. Esse desenho indica um fluxo de produção e transferência de conteúdo para o canal escolhido. Um agendador de disparos, envio em massa ou conexão oficial de WhatsApp Business não apareceu no menu ou nas telas percorridas. [Catálogo](https://catalogo.ananeves.com.br/catalog)

### 5.3 Templates e CTAs

**Templates de Ofertas** tem lista de templates próprios, criação de modelo e opção para usar um modelo como padrão. O editor permite negrito, itálico, riscado, emojis e restauração do padrão. Os dados podem ser inseridos pelo fluxo de URL ou ajustados na interface de preview. Foram observadas as variáveis `{{headline}}`, `{{titulo}}`, `{{preco_original}}`, `{{preco}}`, `{{desconto}}`, `{{desconto_destaque}}`, `{{vendedor}}`, `{{avaliacao}}`, `{{vendidos}}` e `{{link}}`. A interface sinaliza variáveis vazias e mantém as ações de copiar, editar, compartilhar, abrir link e criar imagem. [Templates](https://catalogo.ananeves.com.br/templates)

**Gerenciar CTAs** organiza as chamadas em **Meus CTAs** e **CTAs do Sistema**. A conta mostrava 43 CTAs do sistema no momento, com ativação individual. O CTA criado no formulário pessoal é apresentado como disponível apenas para a própria conta. A ficha e o template também oferecem a ação de pedir outra headline. [CTAs](https://catalogo.ananeves.com.br/headlines) · [Templates](https://catalogo.ananeves.com.br/templates)

### 5.4 Editor visual e referências criativas

O editor foi aberto com uma oferta puxada da Shopee. Permite alternar entre **Story 9:16** e **Feed 1:1**, copiar imagem e link, compartilhar e baixar em HD. Oferece zoom, preview e controles de fundo, foto, título, etiquetas, tarja, selo, preço/cupom, marca e rodapé. Há estilos pessoais e salvamento de padrão por formato. Modelos destacados como mais usados convivem com opções sazonais de Natal, Black Friday, 9.9, 11.11 e datas comemorativas. Na entrada manual há upload de imagem com campos para título, preços e URL. [Criar Story de Oferta](https://catalogo.ananeves.com.br/story-oferta)

O **Baú de Anúncios** exibe criativos numerados, duração, acesso a vídeo e transcrição que pode ser copiada. A descrição posiciona os materiais como referências de anúncios para grupos de ofertas. O desempenho de cada anúncio e a procedência dos dados promocionais do acervo ficaram sem verificação. [Baú de Anúncios](https://catalogo.ananeves.com.br/bau-de-anuncios)

## 6. Captação, páginas públicas e rastreamento

### 6.1 Presell

A presell é uma página pública hospedada no domínio `catalogoviral.com`, com endereço no formato `/p/<id>`. Na conta observada havia uma página publicada e editável. A tela de edição tem as abas **Página**, **Grupo** e **Estatísticas**. A página pública foi aberta e confirmou o fluxo de convite. O histórico do tutor descrevia limite de uma presell por conta, compatível com a interface observada. A existência de exceções por plano ou perfil ficou sem verificação. [Página de Presell](https://catalogo.ananeves.com.br/presell)

| Aba | Recursos observados |
| --- | --- |
| **Página** | Escolha de template, foto até 5 MB nos formatos indicados, título e subtítulo, CTA, cores, fundo sólido ou em degradê, benefícios com ícones, contador, vagas configuráveis, preview em tempo real e publicação/despublicação |
| **Grupo** | Nome interno, link de convite, limite por grupo, limite padrão, status ativo, ordem, contagem de cliques, reinício da rotação e zeragem de contador |
| **Estatísticas** | 24h, 7 dias, 30 dias ou tudo, cliques ao longo do tempo, total, grupo ativo, UTMs, referrer, dispositivo, país e últimos cliques |

A rotação descrita pela interface encaminha os cliques para o primeiro grupo ativo até o limite e então passa ao próximo. Se o limite padrão é vazio e um grupo não tem limite próprio, ele fica sem limite. Mudanças salvas em grupos e distribuição passam a valer na página publicada sem republicar o visual. O convite deve aparecer em **Grupos configurados** após **Salvar grupo**. O controle de vagas e o contador configuráveis da página pública são parâmetros visuais. A verificação de membros efetivos, capacidade real do WhatsApp e comportamento depois de todos os destinos atingirem o limite ficou pendente. [Página de Presell](https://catalogo.ananeves.com.br/presell)

O bloco de **Meta Pixel + CAPI** oferece Pixel ID, Access Token opcional e Test Event Code opcional. A interface informa que o Pixel ID basta para o rastreamento no navegador. Os nomes de eventos disparados, atribuição, deduplicação entre Pixel e CAPI e conexão entre clique, entrada no grupo e venda do marketplace ficaram sem teste. A leitura do painel de cliques teve acesso ao esquema de métricas, mas a página analisada estava sem registros no período consultado. [Página de Presell](https://catalogo.ananeves.com.br/presell)

### 6.2 Página para BIO

O primeiro estado observado foi o seletor de modelos com nome para a nova bio, preview e ação de criação. Os modelos eram **Marketplaces** com estrutura para WhatsApp, Amazon, Shopee, Mercado Livre e Instagram, **Em branco** e **Minimalista escuro**. A bio serve como página de links para diferentes destinos. A auditoria parou antes da criação de um registro para verificar edição posterior, domínio publicado ou métricas próprias. O uso de links para marketplaces no preview evidencia destinos de navegação e, por si só, não comprova nenhuma integração de catálogo ou conta. [Página para BIO](https://catalogo.ananeves.com.br/profile/bio)

## 7. Pagamentos, comissões e dados

### 7.1 Quem cobra, compra e paga

| Fluxo | Pagador e destino | O que foi confirmado |
| --- | --- | --- |
| **Acesso ao MVA** | A pessoa interessada paga pelo treinamento e pelo pacote anunciado, com processamento pela **Kiwify** em nome da **Costa & Neves Marketing Digital Ltda.** | A landing consultada anunciava **R$ 297 à vista ou 12× de R$ 30,72**, com Pix, cartão e boleto anunciados. O checkout externo identifica o pacote, solicita dados cadastrais e apresenta o formulário de pagamento. O preço é um retrato daquela oferta. [Oferta](https://bio.ananeves.com.br/) · [Checkout](https://pay.kiwify.com.br/m507zx2) |
| **Compra do produto** | O consumidor segue um link e compra na Shopee, no Mercado Livre ou na Amazon | Na ficha, os destinos são a loja original e/ou a URL de afiliado. As telas analisadas do Catálogo não exibiram um carrinho próprio para esses produtos. [Catálogo](https://catalogo.ananeves.com.br/catalog) |
| **Repasse de comissão** | Cada programa de afiliados valida, contabiliza e repassa seus valores | Os programas mantêm suas centrais de pagamento. O Catálogo apresenta projeção de comissão e, para Shopee, consulta conversões. A visão analisada do Catálogo não apresentou comando de saque ou carteira em reais. [Shopee Analytics](https://catalogo.ananeves.com.br/analytics/shopee) · [Mercado Livre Afiliados](https://www.mercadolivre.com.br/l/afiliados-home) · [Amazon Associados](https://associados.amazon.com.br/help/node/topic/G63DR893K4DH55XZ) |
| **Rewards** | A pessoa usa pontos acumulados para resgatar recompensas | A interface trabalha com saldo em pontos e histórico de resgates. As missões de vendas usam valores em reais como marcos, com prêmio em pontos. [Missões](https://catalogo.ananeves.com.br/missoes) · [Rewards](https://catalogo.ananeves.com.br/rewards) |

A landing anuncia e-mail de acesso depois da confirmação e um ano de acesso ao conteúdo. Também informa garantia incondicional de sete dias e uma condição de 30 dias ligada a assistir às aulas, aplicar o método e cumprir os critérios da oferta. Esses termos vieram da página de venda. Compra, renovação, reembolso, provisionamento da conta e recebimento do e-mail não foram executados. A entrada **Acessar MVA** levou à tela de login da Kiwify Members na sessão usada. [Oferta do MVA](https://bio.ananeves.com.br/)

**Repasses externos.** O Mercado Livre informa repasse no Mercado Pago após validação e a partir de R$ 30. O Amazon Associados descreve pagamento por transferência bancária, mínimo de R$ 30 e intervalo de aproximadamente 60 dias, conforme a política do programa. Na Shopee, o acompanhamento e os dados de recebimento ficam no programa de afiliados. A documentação distingue conta digital para PF e transferência bancária mediante condições para PJ. O cadastro e a modalidade do afiliado determinam a regra aplicável. [Mercado Livre Afiliados](https://www.mercadolivre.com.br/l/afiliados-home) · [Amazon Associados](https://associados.amazon.com.br/help/operating/policies) · [FAQ de pagamentos da Amazon](https://associados.amazon.com.br/help/node/topic/G63DR893K4DH55XZ) · [Pagamentos Shopee](https://help.shopee.com.br/portal/10/article/163058-Entendendo-o-Processo-de-Pagamento-das-Comiss%C3%B5es-Validadas)

**Atribuição.** A landing usa sete dias em um exemplo de divulgação. A jornada da plataforma mostra como criar e usar o link, mas a janela válida depende das regras de cada programa e da elegibilidade da compra. Nenhum teste de atribuição, comissão efetivamente paga ou estorno foi realizado. [Oferta do MVA](https://bio.ananeves.com.br/) · [Termos de Afiliados Shopee](https://help.shopee.com.br/portal/10/article/124094?seo=1) · [Políticas Amazon Associados](https://associados.amazon.com.br/help/operating/policies) · [Mercado Livre Afiliados](https://www.mercadolivre.com.br/l/afiliados-home)

### 7.2 Shopee Analytics

- Sem período selecionado, a tela orienta a escolher **Ontem**, **7 dias**, **Este mês** ou um **período personalizado**. A escolha de sete dias iniciou a sincronização e a tabela exibiu conversões depois do carregamento.
- Os indicadores visíveis incluem **Comissão Estimada**, **Vendas Geradas**, **Pedidos** e **Itens Vendidos**. A própria tela informa que GMV e pedidos incluem pendentes e que a comissão confirmada considera pedidos concluídos. O indicador de itens informa exclusão de cancelados e não pagos.
- **Desempenho e Rankings** mostra top 5 produtos, top 5 lojas e comissão por dia. **Performance Diária** apresenta data, pedidos, comissão estimada, itens vendidos e valor do pedido, com botão de exportação.
- **Dados Detalhados** oferece busca por produto ou número do pedido, filtro por status, paginação e colunas de produto, comissão, percentual, data, status, pedido, loja e valor.
- O submenu de Analytics exibiu apenas **Shopee Analytics**. Painéis equivalentes de Mercado Livre, Amazon e Shopify ficaram sem evidência. [Shopee Analytics](https://catalogo.ananeves.com.br/analytics/shopee)

Para interpretar o painel, **GMV** é valor de vendas geradas, **comissão estimada** é o valor calculado pelo painel de conversões e **repasse** é o pagamento validado no programa oficial. O clique da presell mede tráfego e encaminhamento para grupos. Durante o percurso, os relatórios de cliques da presell e de conversões da Shopee estavam em áreas próprias e a interface não mostrou como vincular um clique específico a um pedido. [Shopee Analytics](https://catalogo.ananeves.com.br/analytics/shopee) · [Página de Presell](https://catalogo.ananeves.com.br/presell)

## 8. Comunidade, missões e suporte

| Recurso | Funcionalidades e papel na jornada |
| --- | --- |
| **Comunidade** | Feed com publicações recentes, perfil e selo de curso, imagem, curtidas e comentários. O compositor permite texto, imagem e emoji. O aviso no compositor direciona dúvidas de suporte ao Tutor 24h. [Comunidade](https://catalogo.ananeves.com.br/comunidade) |
| **Missões** | Nível com sequência Normal, Silver, Gold, Platinum e Diamond, saldo, acumulado, resgatado, extrato, cursos e divisões de disponíveis e concluídas. Curtir ou postar dá pontos nas condições exibidas. Gerar o primeiro roteiro também pontua. Primeira venda, marcos de comissão, conclusão do curso, indicação e depoimento podem exigir comprovação. [Missões](https://catalogo.ananeves.com.br/missoes) |
| **Indicação do MVA** | A missão oferece cópia de link de indicação e envio de comprovante. A regra mostrada condiciona o crédito de 500 pontos à compra indicada e sete dias sem reembolso. A tela não demonstrou pagamento em dinheiro por essa missão. [Missões](https://catalogo.ananeves.com.br/missoes) |
| **MVA Rewards** | Catálogo de prêmios, saldo em pontos, estado de pontos insuficientes e aba de resgates. A faixa observada ia de 2.500 pontos para um copo térmico até 150.000 para consultoria. Também havia vestuário, equipamentos e assinaturas. A auditoria abriu o histórico e não executou resgate. [MVA Rewards](https://catalogo.ananeves.com.br/rewards) |
| **Tutor 24h** | Chat flutuante com histórico, entrada de texto, anexo e gravação. A interface diz que o áudio é transcrito e que só o texto é mantido na caixa. O estudo abriu o painel e não enviou mensagem. [Catálogo](https://catalogo.ananeves.com.br/catalog) |
| **Relatos técnicos** | Formulário com título e descrição obrigatórios, categoria opcional, print opcional e histórico. A tela informa compressão da imagem e exclusão sete dias depois da resposta. Dúvidas sobre curso ou Meta Ads são direcionadas ao tutor ou ao contato comercial indicado. [Relatar Problemas](https://catalogo.ananeves.com.br/reports) |

O circuito de retorno liga a atividade que interessa ao produto ao próximo contato com a plataforma. Gerar o primeiro roteiro ajuda a descobrir uma ferramenta. Curtir e postar incentivam visitas frequentes à comunidade. Comprovar vendas liga a evolução de afiliado às missões. O Rewards oferece um destino para os pontos. Regras completas de progressão de nível, prazos de análise e entrega de prêmios ficaram sem verificação. [Missões](https://catalogo.ananeves.com.br/missoes) · [MVA Rewards](https://catalogo.ananeves.com.br/rewards)

## 9. Onde a jornada funciona e onde ela trava

| Achado | Evidência | Efeito na experiência |
| --- | --- | --- |
| **Oferta pronta em um ponto só** | A ficha agrupou dados, link, texto, imagem, Story e roteiro | Reduz a troca de ferramentas entre garimpo e divulgação |
| **Dependências diferentes por loja** | Shopee pede API, Mercado Livre pede extensão e sessão, Amazon trabalha com tag e oferece fluxo adicional para encurtar | A sequência de ativação muda conforme a primeira loja escolhida |
| **Status de conexão tem granularidade limitada** | Mercado Livre marcava sincronização, mas o gerador informava extensão indisponível | A pessoa pode concluir a configuração e ainda encontrar o bloqueio na primeira oferta |
| **Uso no celular depende da etapa** | O guia do Mercado Livre exige Chrome no computador para o link gerado pelo Catálogo | Quem opera pelo celular consegue começar a navegar, mas precisa de computador para esse fluxo. Breakpoints e paridade mobile não foram testados |
| **Números mudam durante o carregamento** | Nota e quantidade vendida da amostra Shopee mudaram entre a primeira abertura e o estado estável | A pessoa pode decidir com números diferentes conforme o momento em que olha |
| **Captação tem duas operações de salvamento** | Editor visual e configuração do grupo têm ações próprias | Uma página publicada ainda depende de um grupo efetivamente salvo e ativo para encaminhar o visitante |
| **Presell é focada em cliques** | A interface conta cliques, mostra UTMs e configura rotação por quantidade de cliques | O operador consegue observar tráfego. Entrada efetiva no grupo e conversão em pedido exigem confirmação em outras superfícies |
| **Telas usam valores que se parecem** | Card, Analytics, comprovantes de missão e Rewards exibem preço, GMV, comissões ou pontos | Cada valor responde a uma pergunta diferente. GMV inclui vendas pendentes e pontos não representam valor disponível para saque |
| **Curso e checkout vivem em outra superfície** | Botão MVA abriu Kiwify Members. Landing levou a `pay.kiwify.com.br` | A experiência muda de domínio entre compra, treinamento e uso do Catálogo |
| **Nome do marketplace muda a leitura técnica** | Catálogo e Story listam Shopee, Mercado Livre e Amazon, sem Shopify na configuração | A conexão verificada é com marketplaces e contas de afiliado. Importar produtos de uma loja Shopify é uma capacidade separada que ficou sem evidência |

## 10. Cobertura e pendências

| Item | Estado ao final da análise |
| --- | --- |
| Navegação do Catálogo, filtros, busca sem resultados e favoritos | Testados. A área de favoritos mostrava estado vazio e criação de pasta |
| Ficha de produto por marketplace | Testada nos três. Shopee gerou link curto. Amazon exibiu URL com tag. Mercado Livre ficou sem link personalizado na sessão por falta de extensão |
| Importação por URL e editor | Testados com um produto da Shopee. Importação direta de URLs Mercado Livre e Amazon pelo Story apareceu como compatibilidade anunciada nessa tela |
| Onboarding de credenciais | Lidos formulários e guias dos três. Ativação em uma conta nova, solicitação de API e instalação da extensão ficaram pendentes |
| Shopee Analytics | Seleção de período e retorno de conversões testados. Arquivo de exportação não foi baixado |
| Presell | Editor, distribuição, estatísticas e página pública verificados. Rotação real, envio de evento Meta e entrada no grupo não foram disparados |
| Bio | Modelos e formulário inicial verificados. Publicação e painel pós-criação ficaram pendentes |
| Templates, CTAs e criativos | Editores e referências verificados. Não houve salvamento de modelo, CTA ou estilo, nem disparo |
| Curso MVA e compra | Confirmados oferta pública, checkout e login de área de membros. Aulas, pagamento, ativação e reembolso não foram testados |
| Comunidade, gamificação e suporte | Feed, compositor, missões, prêmios, histórico e formulários verificados. Não houve publicação, envio de comprovante ou relato, mensagem ao tutor ou resgate |
| Abastecimento global de produtos | Faltam documentação interna ou registros para confirmar fonte, regras de curadoria, cron de atualização, estoque, resolução de divergências e arquitetura de dados |
| Shopify | Nenhuma evidência operacional nas superfícies verificadas. Uma integração privada ou fora do perfil observado exigiria acesso ou documentação própria |
| Canais e atribuição | Calendário de disparos, automação de WhatsApp, entrada efetiva no grupo e atribuição de pedido a um clique específico ficaram sem verificação |

O estudo preserva dados privados da sessão. Exemplos foram registrados sem identificadores de afiliado, chaves, dados de conta, números de pedido ou convites ativos de grupos.

