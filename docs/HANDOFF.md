# Handoff — Vanguard Peptides (17/10/2026)

Estado do projeto e o que fazer na próxima sessão. Versão no ar: ver tag `v2.xxxxxxx` no rodapé do site (última conferida: **v2.3c5dcf1**, 21/10/2026). **Código agora em `src/`** (ver "Modularização"); comece pelo `docs/MAPA.md`.

## Estado em 17/10/2026 (fim da sessão) — LEIA PRIMEIRO

**No ar (produção):** `vanguardpep.com/` = layout novo (loja + admin casca nova), único desde 28/11/2026 (o antigo e o `/antigo/` foram removidos; `/antigo/` e `/novo` redirecionam para `/`); PWA instalável (ícone V real); banner do sorteio (some em 31/12/2026); combos com imagem de montagem; fotos padronizadas dos produtos também na loja nova; desconto manual; pedidos manuais e edição de itens ajustam estoque; `create-order` com combos, pontos, rate limit e checagem de estoque; `public-api` SEM `redeem` (publicada).

**Mudanças no banco/Supabase feitas hoje (todas aplicadas):**
- Migrações: `orders_bundles_points` (colunas `bundle_discount`, `bundles`, `points_used`, `points_discount`), `order_rate_limits` (+ função `order_rate_hit`, só `service_role`), `orders_manual_discount` (coluna `manual_discount`; o dono rodou o SQL).
- `site_config`: chaves `bundles` (combos), `points_config`, `origin_cep`.
- **Reset de dados:** pedidos entregues/extraviados, `expenses`, `import_history`, `purchase_order_caps` apagados e `stock` zerado (19 linhas = 0). **Backups (não apagar):** `arq_orders_20261017`, `arq_expenses_20261017`, `arq_import_history_20261017`, `arq_purchase_order_caps_20261017`, `arq_stock_20261017`, `arq_products_image_20261017` (endereços antigos de imagem). Ficou o pedido `enviado` de R$299.
- `products.image_url` dos 18 SKUs (menos BA03) → `https://vanguardpep.com/assets/produtos/<sku>-v2.webp` (arquivos em `assets/produtos/`, gerados por `produto-fotos/gerar.py`; combos por `produto-fotos/gerar_combos.py` em `assets/combos/`). Os PNG grandes ficam só na máquina do dono (`produto-fotos/final/`, no .gitignore).
- Edge Functions publicadas hoje: `create-order` (com guards.ts) e `public-api` (sem redeem).

**Decisões do dono desta sessão:** perfil do cliente adiado (2 etapas, sem expor dados por CPF); `BA03` (Bac Water) sai do catálogo quando ele pedir; rótulos físicos saíram impressos com `SKU: SNAP10` por erro (as fotos usam o SKU certo do catálogo); atendente de IA/WhatsApp e página de protocolos (conteúdo próprio, com fontes primárias — NÃO copiar peptidedosages.com, que tem "all rights reserved") aprovados em conceito, ainda não iniciados.

**Pendências do dono:** informar as quantidades reais de estoque (hoje tudo 0 = loja mostra esgotado, combos também); lançar as importações em andamento no admin (SKUs corretos: CU50, BA03, 2S50, MS40, TSM5; não há SKU de Retatrutide 60mg/30mg no catálogo); decidir se zera os R$299 do faturamento; fazer um pedido real no `/` novo e conferir no log do `create-order` que não aparece `rate limit indisponível` e qual cabeçalho de IP a Supabase manda; os limites do rate limit e a recusa de produto inexistente foram aceitos.

**Próximos passos sugeridos:** (1) estoque real; (2) página de protocolos + calculadora de reconstituição; (3) atendente por IA no chat do site (depois WhatsApp com número dedicado; a API oficial da Meta pode reprovar esse nicho); (4) perfil do cliente etapa 1; (5) token do carrinho para fechar de vez a chamada direta à API sem reservar estoque.

## Rodada de 21/10/2026 — admin: WhatsApp opcional + motoboy sem etiqueta

- **WhatsApp opcional** (`66ab3b3`): mudar o status do pedido NÃO abre mais o wa.me automaticamente. Toggle "Abrir WhatsApp ao mudar status" no topo da aba Pedidos (localStorage `vg-wa-auto`, padrão desligado). `cycleStatus` só chama `openStatusWhatsApp(order)` com o toggle ligado; os botões manuais ("WhatsApp" em `nvaWhats`, "💬 Mensagem" na lista antiga) abrem a mensagem pronta quando o pedido está pago/enviado/entregue.
- **Motoboy (DDD 11) sem etiqueta**: helper `isMotoboyOrder(order)` (DDD 11 do `_phone`, mesmo critério do mapa de calor). Para esses pedidos ficam ocultos o botão "🏷️ Etiqueta" (listas antigas), a ação "Gerar etiqueta" (`nvaSteps`, o principal vira "Marcar como enviado") e a contagem do badge "Etiquetas"; selo "🏍️ Motoboy" no layout novo. "Imprimir etiqueta" continua se o pedido já tem `label_url`.
- Não testado no navegador na hora do commit — conferir no admin. Version tag: `v2.66ab3b3`.

## Rodada de 17/10/2026 (aprovada pelo dono) — o que mudou

- **A) Desconto manual** (`a3facab`): grava em `orders.manual_discount` (coluna NOVA — SQL `sql/orders_manual_discount.sql` **já aplicado em 17/10/2026**). Antes gravava em `discount`, que não existe. Total = subtotal − cupom − combo − pontos − desconto manual + frete (`orderTotalWith`, também ao editar itens). Sem a coluna, o admin mostra "Falta aplicar o SQL…" e não muda nada. `orderDiscounts()` lê `manual`; painel do /novo e detalhe mostram a linha.
- **B) Pedidos manuais baixam estoque** (`324d63f`): `reserveOrderStock`/`releaseOrderStock` no App (mesma RPC `decrement_stock` do carrinho, agregado por produto, só produtos com linha em `stock`). Usado em `createManualOrder` (admin) e no `?pedido` (cliente). Se faltar estoque de um item, devolve o que já reservou e não chama o create-order; se o create-order falhar (ou erro de rede), devolve com `increment_stock`. Como `decrement_stock` nunca deixa negativo, o `guards.ts` (recusa só saldo negativo) aceita. Remover pedido no admin já devolvia o estoque. Limite: erro de rede depois do servidor gravar = estoque devolvido sem querer (igual ao comportamento antigo).
- **Editar itens do pedido ajusta o estoque** (admin antigo e /novo): `saveOrderItemsEdit` compara itens antes × depois (`stockDiffOfEdit`, só produtos com linha em `stock`, só pedidos do Supabase). Aumentos baixam com `reserveOrderStock` ANTES de gravar e voltam se a gravação falhar; reduções/remoções devolvem com `increment_stock` só DEPOIS de gravar. Mostra a prévia "Estoque ao salvar" e um `confirm` com o resumo; trava contra clique duplo (`itemsSavingRef`). Total pelo `orderTotalWith`.
- **/novo redireciona para /** (mantém query e hash). **Simular frete** virou tela da loja nova (`#/frete`).
- **C) Site principal no layout novo** (`9331c8e`): ver "Site principal no layout novo + ROLLBACK" abaixo.
- **D) `redeem` removido da `public-api`** (`816c391`): no repo e em `C:/Users/leona/supabase/functions/public-api` (idênticos). `redeemPoints` (sem uso) saiu do `index.html`; grep não acha mais chamada a `redeem`. **Publicado em 17/10/2026** (`supabase functions deploy public-api --workdir . --project-ref aumubzvdhzvtnqfzqeqd --no-verify-jwt --use-api`). Falta só conferir, num teste do dono, que `{action:"redeem"}` responde `Unknown action`.
- Teste: build + harness injetado só no `dist/` local (verify-admin/admin-db simulados, rpc de estoque simulada, create-order simulado com opção de falha, public-api só leitura real — `snapshot/points/coupon/preorder_get` —, track simulado, me-senders/melhorenvios/qualquer outra escrita bloqueada, `window.open/confirm/alert/prompt` interceptados). Conferido em 1360 e 375px sem rolagem lateral: `/`, `/novo`, `/p/tz15`, `/p/cu50`, `/antigo/` (+ admin antigo com 14 abas), `/#/produto/<id>`, `/#/faq`, `/#/carrinho`, `/#/frete`, `/#/admin`, rastreio VG-…, portal `?preorder` (encontrado/não encontrado/concluir compra), `?pedido` (sucesso, falha, sem estoque), pedido manual do admin (sucesso/falha), desconto manual (com e sem coluna), checkout da loja nova até o WhatsApp (sem `redeem`). 23 testes do create-order passando.

## Reset de dados 17/10/2026

- O dono zerou no banco: pedidos entregues/extraviados, `expenses`, `import_history`, `purchase_order_caps` e `stock`. **Backup em `arq_*_20261017`** (tabelas de arquivo; nao apagar). Pedidos ativos (ex.: o `enviado` de R$299) continuam no banco e vem do Supabase normalmente.
- Problema: o admin guarda copias em localStorage e, com o banco vazio, "Migrar localStorage -> Supabase" reenviaria importacoes/despesas/caps antigos (e o financeiro continuaria mostrando-os).
- Solucao: constante `DATA_RESET_ID = '20261017'` (index.html, antes do bloco Supabase) + `applyDataReset()` que roda no carregamento do script, antes de qualquer `useState` ler localStorage. Se `localStorage['vg-data-reset'] !== DATA_RESET_ID`, remove `DATA_RESET_KEYS` (`vg-imports`, `vg-expenses`, `vg-purchase-orders`, `vg-stock-lots`, `vg-shipping-costs`, `vg-orders`, `vg-stock`) e grava o marcador. Vale em qualquer aparelho/caminho (loja e admin, `/` e `/antigo/`). Dados criados depois nao sao limpos de novo (marcador igual).
- Preservado de proposito: `vg-products`, `vg-coupons`, `vg-promo`, `vg-bundles`, `vg-customers`, `vg-preorders`, `vg-me-*`, `vg-articles`, `vg-notices`, `vg-notifs`, `vg-notify`, `vg-tracking-seen`, carrinho, checkout, preferencias e dismiss de banners.
- Observacao: `vg-shipping-costs` (custo de frete por pedido, so local) tambem foi zerado; o frete de pedidos ainda ativos cai na estimativa do financeiro.
- **Novo reset no futuro:** zerar as tabelas no banco e trocar `DATA_RESET_ID` por outro valor (ex.: a data `AAAAMMDD`); ajustar `DATA_RESET_KEYS` se houver chaves novas. Cada aparelho limpa uma vez na proxima abertura.

## Migração para o layout novo (concluída; refinos do admin seguem)

**Migrar todas as telas para o novo layout em `/novo`**, para ele ver como fica. Plano combinado:

1. ~~**Loja `/novo`** — completar o que falta: combos, artigos, resgate de pontos.~~ **FEITO** (commits `ca27a12`, `07e04c9`, `d944235`). Detalhes em "Loja /novo — combos, artigos e pontos" abaixo.
2. ~~**Admin dentro do `/novo`** — casca nova do mockup, por cima das abas existentes.~~ **FEITO** (commit `b1e0e61`). Detalhes em "Admin no /novo (Passo 2)" abaixo.
3. ~~Site principal~~ **FEITO** (`9331c8e`): `vanguardpep.com/` está no layout novo; antigo em `/antigo/`. Refino das telas do admin no visual do mockup, uma a uma: **feitos** o menu (Produtos e estoque / Artigos e avisos com abas internas, `cc84afc`) e a tela de **Pedidos** (`d9d684b`) — ver "Admin no /novo (refinos)". Próximas candidatas: Etiquetas/Envios, Produtos e estoque, Financeiro.

Mockup de referência (29 telas): https://claude.ai/artifact/J16uYUGKgo7YxJmbKfVHSX

## Layout antigo removido (28/11/2026)

- Saíram: a rota `/antigo/` (agora `dist/antigo/index.html` é só um redirect para `/`, igual ao `/novo`), o link "Versão anterior do site" do rodapé, o flag `NOVO_NO_INICIO`, `IS_ANTIGO`/`IS_NOVO`/`NV_HOME`, as telas da loja antiga (`render/01-loja-antiga`: hero, sidebar, catálogo, FAQ, detalhe, artigo, carrinho, frete; calculadora antiga; checkout em modal; modais de reserva simples, rastreio, produto, boas-vindas, nome, sucesso; bottom nav mobile), as fotos base64 `src/blobs/product-images.js` e `banner-bg.js`, e ~50 KB de CSS sem uso em `src/styles/antigo-*.css` (só classes que não aparecem em mais nenhum lugar; o elemento `aside` ficou porque o painel `.nvp-panel` do admin é um `<aside>`). `dist/index.html`: 2193.6 KB → 589.0 KB.
- **Rollback agora = `git revert <hash>` + push** (não há mais flag de layout).
- `novoActive = view !== 'admin' && !portalToken && !manualOrderView`; `novoAdmin = view === 'admin' && adminUnlocked && ...`. Sem login, `#/admin` mostra o cadeado com uma nav mínima (logo + **tag de versão** + "← LOJA") e o rodapé de avisos. Portal (`?preorder`) e `?pedido` seguem com as telas de sempre.
- `src/styles/antigo-*.css` continuam: são o CSS base do admin, cadeado, portal, `?pedido` e modais (nome mantido para não mexer na ordem/manifesto).
- `render/03-fecha-main.part.jsx` só fecha `<main>`/`.app` abertos no fim de `00-casca-portal-manual`; `04-modais/00-senha-admin` (era `00-reserva-senha`).
- **Candidatos a remover depois** (código morto, mantido por cautela — é lógica, não tela): estados/funções que só a loja antiga usava em `src/app/logica/*` (`checkoutOpen`/`checkoutStep`, `openModal`/`modal`/`formName`/`formQty`, `preorderModal`, `trackModal`, `showWelcome`/`showNameModal`/`handleWelcomeConfirm`/`handleNameConfirm`, `activeCat`/`shopProducts`, `prevView`, efeito "detalhe aberto (layout antigo)" em `07-precos-pontos-preorders`), ramos `novoAdmin ? ... : ...` do admin (o lado "antigo" não é mais alcançável), `.admin-tabs` do admin antigo (escondido), `setCheckoutOpen` passado ao `PortalView`, e o `.claude/settings.json` deny de `src/blobs/` (pasta não existe mais).

## Site principal no layout novo (out/2026) — histórico; o rollback por flag não existe mais

- `vanguardpep.com/` agora serve o **layout novo** (loja + admin da casca nova). `/novo` **redireciona para `/`** mantendo `?query` e `#hash` (`dist/novo/index.html` é uma página mínima com `location.replace` + meta refresh + canonical/OG; o app também troca `/novo` por `/` se abrir de cache); `/p/<código>` igual. O **layout antigo** fica em **`/antigo/`** (noindex), loja e admin antigos completos.
- Controle: constante `NOVO_NO_INICIO` em `src/novo/rotas.jsx` (perto de `IS_NOVO`). `IS_ANTIGO` = caminho começa com `/antigo`. `IS_NOVO = !IS_ANTIGO && (NOVO_NO_INICIO || /novo || /p/)`. Telas internas da loja nova voltam para `NV_HOME` (`/` ou `/novo/`).
- **Rollback rápido (voltar o `/` ao antigo):** em `src/novo/rotas.jsx` (antes da modularização era no `index.html`) trocar `const NOVO_NO_INICIO = true;` para `false`, commit + push na `main` (o GitHub Actions publica em ~1 min). `/novo` volta a ser a loja nova (o build detecta a constante) e `/p/<código>` continua no novo; `/antigo/` continua no antigo. O build mostra `🧭 Layout em /: ANTIGO`. Emergência sem build: o `/antigo/` já está no ar e pode ser divulgado na hora.
- Links antigos: `#/produto/<id>` abre o produto na loja nova; `#/faq`, `#/calcular`, `#/blog`, `#/carrinho` abrem a tela equivalente; `#/frete` abre a tela nova **Simular frete** (screen `frete`, mesma `calcularFrete`/Melhor Envios do antigo, link no rodapé); `#/admin` sem login cai no cadeado do layout antigo. `?preorder=<token>` (portal) e `?pedido` (Formulário de Pedido) seguem com as telas antigas em qualquer caminho; "Concluir compra" do portal leva ao checkout da loja nova (no `/antigo/` abre o modal antigo — antes dava erro `setCheckout is not defined`). Rastreio por código (`VG-XXXXXX`) na tela "Rastrear pedido" da loja nova.
- build.js: `dist/index.html` (canonical `/`), `dist/novo/index.html` (redirect para `/`; com `NOVO_NO_INICIO = false` volta a ser o app com canonical `/novo`), `dist/antigo/index.html` (noindex, título "versão anterior"), `dist/404.html`, `dist/p/<sku>/index.html` (canonical próprio), `dist/sitemap.xml` (`/` + produtos) e `dist/robots.txt`.

## Como o novo layout funciona

- `src/novo/loja.jsx` → componente `function NovaLoja(P)` (montado antes de `function App()`), CSS em `NOVO_CSS` (`src/novo/css.jsx`, classes `nv-*`).
- `IS_NOVO` é verdadeiro em `/` (com `NOVO_NO_INICIO`), `/novo` e `/p/<código>`; falso em `/antigo/`. No `App`: `novoActive = IS_NOVO && view !== 'admin' && !portalToken && !manualOrderView`. Com ele, o root ganha a classe `novo-mode`, que esconde nav/hero/.app/footer/bottom-nav antigos.
- Telas internas (`screen`): loja, produto, checkout, done, rastrear, frete (simulador de frete), calc (calculadora de dose), faq, artigos, artigo. Navegação com `history.pushState` (`state.nv = {s, pid, d}`); produto vira `/p/<sku minúsculo>`, o resto `NV_HOME` (`/`).
- Reaproveita a lógica do App via props: `quickAdd` (novo, adiciona 1 sem modal), `updateQtyInCart`, `removeFromCart`, `addPackToCart`, `savePreorder`, `sendToWhatsApp`, `applyCouponCode`, `searchOrders` etc.
- Admin: 5 toques no texto da versão no rodapé da loja nova (`/` ou `/novo`) → senha → abre o admin (view `admin`) com a casca nova (ver "Admin no /novo").
- **Cuidado:** o CSS antigo tem regras globais para `nav`, `main` e `footer`. No NovaLoja use `<div role="navigation|main|contentinfo">`.
- Campos com input dentro do NovaLoja são chamados como função (`Field({...})`), não `<Field/>`, para não perder o foco ao digitar.
- **Fotos de produto (voltaram em out/2026)**: usam `p.image_url` (Supabase `products.image_url`, vem no snapshot/`convertProducts`; arquivos em `assets/produtos/<sku>-v2.webp`, 800x1200). Componente `NvProdImg` (index.html, antes de `NvInstallBanner`): `<img>` com `width/height`, `decoding="async"`, `loading="lazy"` (os 4 primeiros cards da home e a foto da página do produto são `eager`). Se não há `image_url` ou a imagem falha (`onerror`), vira o placeholder `.nv-ph` (ícone de frasco com V teal sobre fundo escuro, mesma proporção, sem salto de layout). Onde aparece: (1) card da home, 2 colunas no celular / `auto-fill 230px` no desktop, recorte 4:5 (`object-position 50% 45%`), descrição saiu do card; esgotado = foto escurecida + "Lote esgotado" + botão Reservar; (2) página do produto (`.nv-pdp`): foto no topo (máx. 300px) no celular e coluna esquerda sticky 2:3 em ≥900px; (3) miniatura 48x60 (`.nv-thumb`) nas linhas do checkout. `/antigo/` segue com `PRODUCT_IMAGES`/`image_url` do jeito antigo. O SW não intercepta imagens (só assets do PWA).
- **Imagem dos combos**: `NvComboImg` tenta `/assets/combos/<id-do-combo>-v1.webp` (1000x800); se der 404/erro, monta em CSS os frascos dos itens lado a lado (`.nv-ccol`, fotos `image_url`, placeholder se faltar). Gerar montagem de combo novo: `python produto-fotos/gerar_combos.py --id <id do combo em site_config.bundles> --skus SKU1 SKU2 [SKU3]` (usa `produto-fotos/final/<sku>.png`; sem argumentos de combo use `--all` e a lista `COMBOS` no script). Saída `assets/combos/<id>-v1.webp`, commit + push (o build copia `assets/`). Combos atuais: bundle-emagre (TZ15+TSM5), bundle-beleza (CU50+SNAP10), bundle-longe (EPT10+SLK5). Se mudar os itens de um combo existente, regenerar (e subir para `-v2` no script/`NvComboImg` se o cache incomodar).

## Loja /novo — combos, artigos e pontos (Passo 1, feito)

- **Combos**: cadastrados no admin antigo, aba **🎁 COMBOS** (criar/editar/pausar/excluir), salvos em `site_config.bundles` (texto JSON `[{id,name,desc,items,price,badge,active}]`, escrita pela admin-db com senha). App guarda em `bundles` (cache `vg-bundles`, seed `DEFAULT_BUNDLES` = os 3 combos antigos; `parseBundlesCfg` igual ao servidor). No `/novo` aparecem na home só se ativos, todos os itens existem e o preço é menor que a soma atual (`nvBundleFull`). `addBundleToCart` reserva 1 de cada item. Ids aplicados ficam em `cartBundles` (`vg-cart-bundles`); `calcBundleDiscount` só conta um combo enquanto os itens estão no carrinho. Só vale com `IS_NOVO`.
- **Servidor valida combos e pontos (out/2026)**: `create-order` recebe `bundles: [ids]` e `points: n`; lê `site_config.bundles`/`points_config` (fallback = seed / redeem 5), confere os itens do combo no pedido com o preço do banco (`pricing.ts`, lógica pura), confere o saldo do CPF, debita os pontos com trava otimista (`eq('points', saldo lido)`) e estorna se o insert falhar. Pontos: só centenas, nunca acima do saldo (erro "Pontos insuficientes") nem do valor do pedido. Grava `bundle_discount`, `bundles`, `points_used`, `points_discount` e o `total` final (SQL `sql/orders_bundles_points.sql`, aplicado). O site **não chama mais** `public-api` `redeem` no checkout; a mensagem do WhatsApp usa os valores devolvidos pelo servidor. O detalhe do pedido no admin mostra cupom/combo/pontos (`_discounts`). Também passou a recusar `qty` não inteira/negativa.
- **Regra de pontos**: o admin (aba CLIENTES → config) agora salva também em `site_config.points_config`; a loja lê de lá ao abrir.
- **Artigos**: telas `artigos` (lista) e `artigo` (leitura), link no menu e rodapé, bloco com 3 artigos na home. Fonte: `articles` do App (localStorage `vg-articles`, padrão `DEFAULT_ARTICLES`; artigos editados no admin só existem no navegador do admin). Corpo renderizado por `nvArticleBody` com lista branca de tags (sem `innerHTML`).
- **Pontos VG**: saldo via `checkPoints` ao digitar o CPF (e ao abrir o checkout com CPF salvo); opções 100/200/500/usar tudo; pontos aplicados zeram se o CPF mudar. Resgate (`redeemPoints`) acontece no `sendToWhatsApp` depois do `create-order`, como no site antigo.
- **Teste local usado** (repetido para combos/pontos, numa cópia `dist/t/novo/index.html` apagada depois, com `validarCPF` desligado na cópia para não digitar CPF; `verify-admin`/`admin-db` simulados para testar a aba COMBOS): harness que intercepta `fetch` antes do app carregar (injetado só na cópia local de `dist/novo/index.html`): bloqueia `rpc/decrement_stock`/`increment_stock`, `functions/v1/create-order`, `public-api` `redeem`/`points` e `window.open`, e devolve estoque alto para testar produtos esgotados.

## Admin no /novo (Passo 2, feito)

- `novoAdmin = IS_NOVO && view === 'admin' && adminUnlocked && !portalToken && !manualOrderView` (no `App`, ao lado de `novoActive`). Com ele o root ganha a classe `novo-admin` e é injetado `NOVO_ADMIN_CSS` (só nesse caso). Sem login (`adminUnlocked` falso) continua a tela de cadeado antiga.
- `.novo-admin` esconde nav/hero/footer/bottom-nav antigos e o `aside` do `.app`, e remapeia `--muted/--card/--border`; restiliza `.admin-stat`, `.admin-action-btn`, `.admin-table`, `.page-title`; esconde `.admin-tabs` e o `.page-tag`. As abas continuam sendo o JSX antigo (`adminTab`).
- Menu: `NVA_GROUPS` (Vendas: Pedidos, Pré-orders, Clientes, Cupons · Envios: Etiquetas, Remetentes, Mapa · Catálogo: Produtos e estoque, Importações, Combos, Artigos e avisos · Gestão: Financeiro, Config). `NovaAdminShell` = menu lateral (`div role=navigation`, desktop ≥760px) + abas dos 4 grupos embaixo (celular). `NovaAdminSub` = chips do grupo atual no topo (só celular). Produtos/Estoque e Artigos/Avisos agora são um item com abas internas (ver "refinos").
- **Etiquetas** = aba Pedidos com `adminStatusFilter = 'pago'` (estado `nvaSec` diz qual item está ativo; `nvaActiveItem`). Voltar para Pedidos vindo de outra seção zera o filtro. **Remetentes** abre o mesmo modal do botão 📮 (função `openSenderPool`, também usada no admin antigo).
- Badges: Pedidos = pedidos `pendente`; Etiquetas = `pago` sem `label_url`.
- Cards de resumo (Compradores/Receita…) só aparecem em Pedidos no `/novo`. Botão "← Loja" (celular) / "← Ver loja" (menu) volta para a loja nova; 5 toques na versão voltam ao admin.
- Ajustes de celular só no `/novo`: `.notice-editor-row` e `.fin-cards` viram 1/2 colunas; o formulário de despesa (`nva-wrapgrid`) quebra em 2 colunas; a tabela de itens da importação (`nva-scrollx`) rola dentro da caixa.
- Modais antigos de boas-vindas/nome/sucesso não aparecem com `novoAdmin`.
- Teste feito: build + cópias locais `dist/t/novo/` e `dist/t2/` (apagadas depois) com o harness do Passo 1 ampliado: `verify-admin` → `{ok:true}`, `admin-db` `list` devolve pedidos fictícios e toda escrita é simulada, qualquer outra chamada não-GET ao Supabase (rpc, create-order, me-senders, melhorenvios-proxy, storage) bloqueada, `window.open`/`confirm`/`alert` desligados. Navegado por todos os itens em 1360px e 375px (sem rolagem lateral, sem erro no console) e conferido que o admin em `/` segue igual (14 abas, sem menu novo).

## Admin no /novo (refinos, out/2026)

- **Menu**: no grupo Catálogo, "Produtos e estoque" e "Artigos e avisos" viraram um item só cada (`NVA_GROUPS`, campo `tabs`). `NovaAdminInnerTabs` mostra as abas internas (segmentado no topo, desktop e celular) e só troca o `adminTab` antigo (`produtos`/`estoque`, `artigos`/`avisos`); `nvaActiveItem` acha o item pelo `tab` ou pelos `tabs`.
- **Pedidos** (só com `novoAdmin`; o admin em `/` segue com a tabela antiga): cards de resumo trocados por Aguardando pagamento / Pagos para enviar / Em trânsito / Receita bruta (`.nvp-kpis`). A visão normal (não agrupada) vira lista `.nvp-row`: card no celular/tablet; acima de 1100px, linha + painel de detalhe fixo à direita (`.nvp-panel`, pedido escolhido em `nvaSelOrder`; abaixo de 1100px tocar no card abre o modal de detalhe antigo `setOrderDetail`). "Agrupar por cliente", busca, filtros de status, paginação e o filtro `pago` de Etiquetas são os mesmos de antes.
- **Próximo passo** (`nvaSteps`): pendente → "Marcar como pago" (+ Cobrar PIX); pago sem etiqueta → "Gerar etiqueta" (+ Marcar como enviado, para motoboy); pago com etiqueta → "Marcar como enviado" (+ Reimprimir etiqueta); enviado → "Marcar como entregue"; entregue/extraviado → "Ver detalhes". Mais "Enviar rastreio" (se tem código), "WhatsApp" (se tem telefone) e "Remover". Tudo chama as funções antigas (`cycleStatus` — com WhatsApp automático e pontos —, `gerarEtiqueta`, modal PIX, `sendTrackingWhatsApp`, `adminRemove`). **Única regra nova de interface**: confirmação (`window.confirm`) antes de avançar status (`nvaAdvance`) e antes de remover (`nvaRemove`); o clique no status do admin antigo continua sem confirmação.
- Teste: build + cópias `dist/t/novo/` e `dist/t2/` com harness (verify-admin `{ok:true}`, admin-db com 7 pedidos fictícios e escrita simulada, demais POST ao Supabase bloqueados — `increment_stock`, `melhorenvios-proxy` etc. —, `window.open`/`confirm`/`alert`/`prompt` interceptados). Conferido em 1360, 900 e 375px (sem rolagem lateral, console limpo): avançar status (cancelar = nada acontece; confirmar = update + WhatsApp + pontos simulados), etiqueta (abre o fluxo antigo), PIX, remover, busca, Etiquetas, agrupar por cliente, e o admin em `/` igual (14 abas, tabela antiga). Harness em `scratchpad` da sessão (não versionado).

## Etiqueta única para o mesmo cliente (30/11/2026)

- No filtro **Gerar Etiqueta** do admin novo, pedidos pagos sem etiqueta do mesmo cliente (CPF só dígitos; sem CPF, telefone) **e** do mesmo endereço (CEP + número + complemento normalizados) viram um card "N pedidos · enviar juntos" com o botão "Gerar 1 etiqueta (N pedidos)". Motoboy (DDD 11) fica fora. Pedido sozinho = igual a antes. Os pedidos **não** são fundidos no banco (código VG, pagamento, pontos e financeiro separados). Lógica: `shipKey`/`shipGroups`/`nvaShipUnits`/`shipGroupOrder` (`08-carrinho-admin.part.jsx`); a paginação dessas abas conta grupos.
- Etiqueta (`confirmarEtiqueta`, `order._group`): mesmo fluxo do Melhor Envios; caixa e peso iguais ao pedido sozinho (12×6×5 cm, 0,3 kg, decisão do dono); declaração "Item pessoal" com quantidade = N e valor/seguro = R$ 200 × N; uma tag por código VG. O mesmo `me_order_id`/`tracking_code`/`label_url` é gravado em todos os pedidos (admin-db). Frete dividido igualmente entre os pedidos no financeiro (centavos no 1º). `fetchTrackingFromME` grava o rastreio em todos os pedidos com o mesmo `me_order_id`.
- Em **Pendente Envio**, pedidos com o mesmo `me_order_id` aparecem juntos; "Marcar N como enviados" (`markGroupShipped`) muda todos e abre o WhatsApp (se `vg-wa-auto`) uma vez, citando os códigos. Em trânsito/entregue seguem um por pedido. Testado com harness local (fetch simulado, sem chamar Melhor Envios nem Supabase).
- **Bug corrigido (30/11/2026)**: no desktop, clicar no card do grupo abre o painel lateral, e o "Gerar etiqueta" do painel (assim como o do detalhe do pedido) gerava etiqueta só para aquele pedido; o irmão ficava em Gerar Etiqueta. Agora `gerarEtiqueta` sempre expande para o grupo (`shipSiblings`), o botão diz "Gerar 1 etiqueta (N pedidos)", cada gravação na admin-db é conferida (falha aparece no modal e o pedido que falhou continua em Gerar Etiqueta) e o estado local é atualizado com `setOrders(prev => …)`. **Conserto sem etiqueta nova**: pedido em Gerar Etiqueta com irmão (mesmo CPF+endereço, pago ou enviado, até 10 dias) que já tem etiqueta mostra "Vincular à etiqueta de VG-…" (`shipLabelSource`/`linkToLabel`): copia `me_order_id`/`tracking_code`/`label_url` pela admin-db, sem chamar o Melhor Envios. Se o irmão ainda está pago, vincular é o botão principal; se já foi enviado, fica nas ações secundárias.

## PWA — site instalável (out/2026)

- **Arquivos** (fonte em `pwa/`, copiados para a raiz do `dist/` pelo `copyPwa()` do `build.js`): `manifest.webmanifest`, `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `apple-touch-icon.png` (180) e `sw.js`. Os ícones usam a logo real: fonte `pwa/logo-original.png` (640×640 enviada pelo dono). `node pwa/gen-icons.js` (chama `pwa/gen-icons.ps1`, PowerShell + System.Drawing, sem dependências, só Windows) recorta o símbolo "V" teal (texto "VANGUARD LABS" ficaria ilegível em 192px) e centraliza sobre #08080b (preto da logo): `icon-192`/`icon-512` (V a 60% da largura, cantos arredondados), `icon-maskable-512` (V a 48%, dentro da zona segura, fundo até a borda), `apple-touch-icon` (180, opaco) e `favicon-48.png` (também listado no `<link rel="icon">`, no build.js e no cache do sw.js). `theme_color`/`background_color` seguem #050a0e (cor do site; diferença para o #08080b dos ícones é imperceptível). PNGs versionados.
- **Metas** no `<head>` do `index.html` (herdadas por `/`, `/p/<sku>` e 404): manifest, `theme-color`, ícones, `apple-mobile-web-app-*`. O registro do SW é um `<script>` no fim do `<body>`: escopo `/`, `updateViaCache:'none'`, falha em silêncio.
- **Service worker** (`pwa/sw.js`, `__BUILD_ID__` = hash sha1 do app + arquivos do PWA, trocado no build): `skipWaiting` + `clients.claim`; `activate` apaga caches de outros builds (`vg-static-<hash>`). **Navegação = só rede** (`cache:'no-cache'`, passa por cima do cache HTTP de 10 min do GitHub Pages); se estiver offline mostra uma página "Sem conexão" (HTML dentro do próprio sw.js, status 503, botão "Tentar de novo"). **O HTML nunca é guardado em cache** (o app depende de React/Supabase de CDN, que o SW não guarda; cachear o HTML só mostraria app quebrado). Assets do PWA (ícones/manifest) = stale-while-revalidate. **Não intercepta** não-GET, nada de outro domínio (Supabase, CDNs, câmbio), `/functions|rest|auth|storage/v1/` nem `/rpc/`, nem qualquer outro arquivo (sitemap, og-image): vão direto para a rede. 404 do GitHub Pages nunca entra em cache.
- **Aviso "Instalar app"** (`NvInstallBanner`, só na home da loja nova): Android/Chrome usa `beforeinstallprompt` (capturado cedo no `<head>`); iOS Safari mostra a dica Compartilhar → Adicionar à Tela de Início; some no app já instalado (`display-mode: standalone`); botão × grava `vg-pwa-dismiss` no localStorage (try/catch). Não aparece no checkout, admin nem telas internas.
- **Emergência — desativar/limpar o SW** (cliente preso ou bug): publicar um `sw.js` que se auto-desregistra. Trocar o conteúdo de `pwa/sw.js` por:

```js
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) await caches.delete(k);
  await self.registration.unregister();
  for (const c of await self.clients.matchAll({ type: 'window' })) c.navigate(c.url);
})()));
```

  (o build exige `__BUILD_ID__` no arquivo: deixe um comentário `// __BUILD_ID__`), commit + push. Os navegadores buscam o `sw.js` novo ao abrir o site (sem cache HTTP) e se desinstalam sozinhos. Para só invalidar o cache sem desativar: qualquer commit já gera build novo e apaga os caches antigos. Remover de vez: tirar o `<script>` de registro do `index.html` **depois** de publicar o sw.js de desregistro.
- **Limitações**: iOS não tem prompt nativo (só a dica) e o ícone vem do `apple-touch-icon`; sem modo offline de verdade (loja precisa de internet: estoque/preço); `orientation:"portrait"` vale só para o app instalado no Android.
- **Teste**: build + `dist` em `localhost:8765` — manifest e 3 ícones carregam (192/512/512), SW `activated` com escopo `/`, só os 5 assets do PWA no cache, HTML novo aparece no reload (network-first, marca injetada no `dist/index.html`), `/p/tz15` (301 para `/p/tz15/`) navega pelo SW, servidor parado → "Sem conexão" em `/?pedido=x`, banner aparece com `beforeinstallprompt` simulado, dispensa persiste. Nenhuma ação de escrita (checkout, rpc, create-order) foi disparada.

## Build e deploy

- `npm run build` (build.js) → `dist/index.html`, `dist/sw.js` + manifest + ícones (PWA), `dist/novo/index.html`, `dist/404.html` e `dist/p/<sku>/index.html` (uma página por produto, com Open Graph; busca os produtos no Supabase na hora do build).
- Push na `main` → GitHub Actions publica `dist/` no GitHub Pages (vanguardpep.com).
- Teste local: `.claude/launch.json` (config `dist`, `python -m http.server 8765 --directory dist`).
- Em teste no navegador, **bloquear chamadas reais** antes de clicar: `rpc/decrement_stock`, `functions/v1/create-order` e `window.open` (WhatsApp) — senão mexe no estoque/pedidos de produção.

## Modularização (etapas 0-8 concluídas, 21/10/2026)

Plano completo em `docs/PLANO_MODULARIZACAO.md`. O código só mudou de arquivo; o site gerado é idêntico byte a byte (provado com sha256 em cada etapa). **Para se orientar: `docs/MAPA.md`** (gerado por `npm run mapa`: arquivo → linhas → funções/marcos com linha).

- **Estrutura final** (`index.html` é só a **casca**: head, CDNs, `<style>`/`<script>` com marcadores `<!-- @inclui src/... -->`, registro do SW):
  - `src/styles/antigo-1.css`, `antigo-2.css` — CSS base do admin/cadeado/portal/`?pedido`/modais (o da loja antiga saiu em 28/11/2026)
  - `src/core/` — `catalogo.jsx` (ADINA_CATALOG, CATEGORIES, defaults, validarCPF), `supabase.jsx` (DATA_RESET_ID, `sb`, ADMIN_PW, admin-db/public-api), `conteudo.jsx` (calculadora, protocolos, guias, artigos), `faq.jsx`
  - `src/views/` — `calc.jsx` (CalcView), `portal.jsx` (PortalView + ErrorBoundary)
  - `src/novo/` — `rotas.jsx` (redirect de `/novo` e `/antigo`, rotas por hash, nv*), `css.jsx`, `admin-shell.jsx` (NVA_GROUPS, NovaAdminShell), `componentes.jsx`, `loja.jsx` (NovaLoja)
  - `src/app/logica/01..08-*.part.jsx` — corpo de `function App()` (estado, rotas, Melhor Envios, Supabase/realtime, checkout `sendToWhatsApp` em `05-checkout`, pedido manual, preços/pontos/pré-orders, carrinho/login admin)
  - `src/app/render/00-casca-portal-manual.part.jsx` (`return (`, casca nova, portal, formulário de pedido, nav do cadeado — **tag de versão**, abre `.app`/`main`), `02-admin/` (abas), `03-fecha-main`, `04-modais/` (senha, detalhe do pedido, pedido manual, legal, PIX, etiqueta, cotação), `05-rodape-fim` (fecha o `App`)
  - `src/main.jsx` — `ReactDOM.createRoot(...)`
- **As 13 abas do admin** (uma por arquivo em `src/app/render/02-admin/`; `00-cabecalho` = cadeado + botões das abas): `01-pedidos`, `02-estoque`, `03-produtos`, `04-artigos`, `05-preorders`, `06-avisos`, `07-financeiro`, `08-importacao`, `09-clientes`, `10-cupons`, `11-combos`, `12-mapa` (regiões), `13-config` (fecha a view admin). A lógica que elas chamam está em `src/app/logica/` (ver MAPA).
- **`.part.jsx` = fragmento** do corpo do `App` (não é JS válido sozinho; todos os nomes são closures do mesmo `App`). A 1ª linha `// @fragmento ...` descreve o pedaço e é **descartada** pelo `montar()`. Pode mover código entre fragmentos vizinhos à vontade: só a ordem do texto importa.
- **Manifesto**: `src/manifest.json` (`partes`) = ordem exata de montagem (escopo global único: `const`/TDZ, hoisting). Arquivo novo = marcador na casca + entrada no manifesto, na mesma posição.
- **Como o build monta**: `build.js` chama `require('./tools/montar').montar()`; concatenação pura, CRLF→LF, aborta se faltar arquivo, sobrar marcador ou a ordem da casca diferir do manifesto. `index.html` não abre direto no navegador: testar sempre pelo `dist/`. `.gitattributes` força LF em `index.html`, `src/**` e `tools/*.js`.
- **`npm run check`** (refatoração = só mover código): compara o sha256 do texto montado agora com o montado no HEAD (ou `npm run check -- <commit>`) — tem que dar `✅ idêntico`. Mudança de verdade no código dá diferente (esperado); aí vale `npm run build` + teste no `dist`. Prova completa usada nas etapas: `node build.js` antes/depois e comparar sha256 de `dist/index.html`, `dist/antigo/index.html`, `dist/novo/index.html`, `dist/404.html` e o `build XXXXXXXXXX` do sw.js.
- **Tag de versão**: mora em `src/app/render/00-casca-portal-manual.part.jsx` (3 ocorrências). Achar sempre com `git grep -lE "v2\.[a-f0-9]{7}" -- index.html src ':!src/blobs'`.
- **Rollback**: `git revert <hash>` + push (o flag de layout `NOVO_NO_INICIO` foi removido em 28/11/2026).
- **Commits**: etapa 6 `ce6198d` (+ tag `edd64ee`), etapa 7 `8f890dd` (+ tag `a566b8e`).
- **Babel removido do dist (21/10/2026)**: o `build.js` agora tira a tag do Babel standalone por regex (casa mesmo com `integrity`/`crossorigin`); antes os `replace` por texto exato não casavam e o navegador baixava ~3 MB à toa. React, ReactDOM e Supabase seguem síncronos no `<head>` com `integrity` intacto. Removidos também os replaces de `crossorigin` (as tags já o têm) e a troca unpkg->jsDelivr do Supabase (quebraria o `integrity`). O build aborta se `babel-standalone` sobrar no dist. **O hash do `dist/index.html`, `antigo`, `404` e `p/*` mudou de propósito** (só some a linha do Babel; `npm run check` continua idêntico porque compara o texto montado, antes do build).
- **`CLAUDE.md` do projeto** criado na raiz (curto, só ponteiros para MAPA/HANDOFF e regras do dono).

## Regras do dono

- Commitar e dar push sempre; após cada commit, atualizar a tag `v2.<hash7>` (sed em todas as ocorrências) em commit separado.
- Terminar a resposta com o hash do commit.
- Roteamento por complexidade (CLAUDE.md global): rapido / padrao / pesado.

## Segurança (feito nesta sessão)

- Tabelas `orders, preorders, customers, coupons, expenses, import_history, purchase_order_caps, admin_rate_limits` com RLS sem políticas. `products, stock, site_config`: só leitura pública. Script: `sql/rls_protect_data.sql` (já aplicado).
- Loja usa a Edge Function **`public-api`** (snapshot sem dados pessoais, rastreio por código, pontos, cupom, pré-order por token).
- Admin usa **`admin-db`** (ações fixas list/get/insert/update/upsert/delete por tabela e coluna-chave, exige senha). Em `index.html`, `sb.from(t)` é roteado para a admin-db quando `ADMIN_PW` está definido (login).
- Uma admin-db genérica que repetia qualquer consulta foi **recusada pelo classificador** como superfície de RCE — manter restrita.
- `melhorenvios-proxy`: lista de rotas permitidas + senha (exceto cotação pública). Chamada sem senha não conta como tentativa de login.
- Riscos conhecidos ainda abertos: anon pode chamar `increment_stock`/`decrement_stock`; upload anônimo no bucket `product-images`; a ação `redeem` da `public-api` foi removida no código (`816c391`) mas **ainda está no ar até o dono publicar a função**; `create-order` agora tem rate limit e checagem de estoque no servidor (ver "PUBLICADO" abaixo); a checagem não cobre quem chama a API direto sem reservar estoque.

## PUBLICADO: rate limit + estoque no `create-order` (17/10/2026)

Aprovado pelo dono; código, SQL e testes prontos no repo e na pasta de trabalho (`C:\Users\leona\supabase\functions\create-order`, já sincronizada). **Publicado em produção em 17/10/2026:** SQL aplicado (migração `order_rate_limits`; conferido rls=true, políticas=0, anon sem EXECUTE) e função `create-order` publicada. Falta só um pedido real do dono para conferir no log que não aparece `rate limit indisponível` e que `order_rate_limits` ganha linhas (e qual cabeçalho de IP a Supabase manda).

Arquivos: `supabase/functions/create-order/guards.ts` (novo, lógica pura), `index.ts` (usa o guards), `sql/create_order_guards.sql` (novo), `tests/create-order.test.ts` e `tests/create-order.handler.test.mjs` (novos).

**Rate limit** (antes de ler/gravar qualquer coisa, depois da validação básica do corpo):
- Janela fixa por chave, contada no banco pela função `order_rate_hit(jsonb)` (atômica: `INSERT … ON CONFLICT`, sem corrida). Tabela nova `order_rate_limits` com RLS ligado e sem políticas; `EXECUTE` só para `service_role`. Não reaproveitei a `admin_rate_limits` porque ela guarda tentativas de senha (attempts/locked_until) e o padrão dela é ler-e-gravar (não atômico); a ideia (chave por IP, upsert, 429) é a mesma.
- Limites: IP 15 por 10 min e 60 por dia (IP de celular é compartilhado, por isso folgado); CPF e telefone 6 por 10 min e 20 por dia cada; teto geral 120 pedidos por hora. CPF só conta com 11 dígitos e telefone com 10+ (pedido manual sem esses campos não é barrado por eles). Ajustar em `RATE_LIMITS` no `guards.ts`.
- Chaves vão para o banco só como HMAC-SHA256 (segredo `RATE_LIMIT_SECRET`, se existir; senão a service role key) — sem CPF/telefone/IP em claro. Linhas com mais de 2 dias são apagadas sozinhas.
- Resposta: **429** `{ ok:false, error:"Muitos pedidos em pouco tempo. Aguarde N minuto(s) e tente de novo, ou fale com a gente no WhatsApp.", retry_after }` + cabeçalho `Retry-After`. O site já mostra `"Erro ao salvar pedido: " + error`, sem mudar nada no `index.html`.
- IP: usa `cf-connecting-ip`, depois `x-real-ip`, depois o 1º do `x-forwarded-for` (este último pode ser forjado pelo cliente; CPF/telefone e o teto geral cobrem esse caso).
- **Se a função SQL não existir ou o banco falhar, o pedido passa** (só um aviso no log). Assim a ordem SQL/deploy não importa e uma falha no rate limit não derruba vendas.
- O 429 acontece antes de debitar pontos.

**Estoque — por que a checagem é "só o que é errado em qualquer fluxo":**
- No carrinho o navegador **já reservou** com `rpc decrement_stock` (quickAdd, addPackToCart, addBundleToCart, updateQtyInCart, modal antigo, portal de pré-order) antes de chamar o `create-order`. `decrement_stock` devolve -1 e não deixa o saldo ficar negativo. Então, no servidor, `stock.quantity` já é o saldo **depois** da reserva deste cliente: exigir `quantity >= qty` recusaria quem levou as últimas unidades.
- Dois fluxos chamam o `create-order` **sem reservar nada**: o pedido manual do admin (`createManualOrder`, notas `[PEDIDO MANUAL]`) e o link "Formulário de Pedido" do cliente (`manualOrderView`). O servidor não tem como distinguir esses fluxos do carrinho (nenhum sinal no corpo que não possa ser forjado).
- Por isso o servidor recusa só: (1) **produto que não existe** em `products` → 400 "Produto indisponível: X. Remova do carrinho e tente de novo." (antes entrava no pedido com preço 0); (2) **produto com controle de estoque e saldo negativo** → 409 "Sem estoque de X no momento. Remova do carrinho ou use \"Reservar\"." Produto sem linha em `stock` (ou `quantity` null) = sem controle, igual ao site. Packs já vêm com `qty` em unidades; combos são linhas normais por item. Erro ao ler `stock` não bloqueia o pedido (aviso no log).
- A checagem roda antes de cupom/pontos: recusa não debita pontos. Limite novo de 50 linhas por pedido (o catálogo tem ~19 produtos).
- Limite honesto: isso **não impede** alguém que chame a API direto, sem reservar, de pedir produto com saldo > 0 (o estoque não baixa). Fechar isso exige mudança no site (ver perguntas abaixo).

**Travas que continuam iguais:** preço do banco, packs, promo do banco, combos, cupom, frete, pontos com trava otimista e estorno se o insert falhar, validação de quantidade, versão antiga do site (sem `bundles`/`points`) — coberto nos testes.

**Testes locais (sem rede):** `node --test tests/create-order.test.ts tests/create-order.handler.test.mjs` → 23 testes passando. O segundo empacota o `index.ts` real com esbuild trocando os imports `jsr:` por um Supabase falso em memória (carrinho com saldo 0 passa, saldo negativo recusa sem debitar pontos, produto inexistente, 429 por CPF e por IP, sem a função SQL o pedido passa, estorno de pontos). O SQL **não** foi executado localmente (não há Postgres na máquina) — revisar a saída da conferência no fim do script ao aplicar.

**Para publicar (dono decide):**
1. SQL Editor do Supabase → colar `sql/create_order_guards.sql` → Run. A conferência no fim deve mostrar `rls = true`, `politicas = 0`, `anon_executa = false`.
2. (Opcional) segredo próprio para o HMAC: `supabase secrets set RATE_LIMIT_SECRET=<texto aleatório longo> --project-ref aumubzvdhzvtnqfzqeqd`
3. Em `C:\Users\leona`: `supabase functions deploy create-order --workdir . --project-ref aumubzvdhzvtnqfzqeqd --no-verify-jwt --use-api`
4. Depois: fazer um pedido real pelo site; nos logs da função não deve aparecer `rate limit indisponível`; conferir que `order_rate_limits` ganhou linhas.

**Perguntas ao dono:**
- ~~Pedidos manuais baixarem estoque~~ feito no navegador (`324d63f`).
- Para barrar de verdade pedido sem reserva: reserva com "token do carrinho" (o site manda um `cart_id` no `decrement_stock`/`increment_stock`, o banco guarda quanto cada carrinho reservou, e o `create-order` só aceita o que o carrinho reservou). Exige mudar o `index.html` e as RPCs de estoque; pode ser a próxima rodada.
- Os limites acima estão bons?
- ~~Desconto manual~~ corrigido (`a3facab`), falta aplicar `sql/orders_manual_discount.sql`.

## Estoque só no servidor + limite de pré-reserva (07/12/2026) — código pronto, NÃO publicado

- **Antes:** o navegador baixava o estoque no "adicionar ao carrinho" (`rpc decrement_stock`, chamável pela chave pública) → qualquer um mexia no estoque e carrinho abandonado prendia unidades. `preorder_add` não tinha limite.
- **Agora:** o carrinho só confere `availableStock` (que desconta o próprio carrinho local). O `create-order` baixa tudo ou nada com `reserve_stock(jsonb)` (antes de cupom/pontos; 409 "Sem estoque de X" se faltar; 503 se a função SQL não existir) e devolve com `release_stock` se algo falhar depois. Pedido manual e link do cliente não reservam mais no navegador (o servidor faz). Admin: remover pedido / apagar todos = `admin-db` `order_delete` (apaga primeiro; devolve só se apagou e era pendente/pago); edição de itens = `stock_reserve`/`stock_release`. Pedido pendente que falhar/cancelar: o admin remove e o estoque volta (sem job automático).
- `preorder_add`: `order_rate_hit` por IP (5/h) e WhatsApp (3/h), HMAC; 429 "Muitas reservas...".
- SQL: `sql/reserve_stock.sql` (Parte A cria as funções, só service_role; Parte B, comentada, revoga `decrement_stock`/`increment_stock` de anon/authenticated).
- **Ordem:** Parte A → deploy `create-order`, `admin-db`, `public-api` → push do site → Parte B. Entre o deploy do `create-order` e o push, o site antigo ainda reserva no navegador e o servidor baixa de novo (baixa dupla): fazer os dois em seguida. Carrinhos abertos antes do push ficam com a reserva antiga presa (conferir o estoque no admin depois).
- Teste no navegador: bloquear `functions/v1/create-order` e `admin-db` (o carrinho não chama mais RPC).

## Senha do admin + pontos VG (07/12/2026, auditoria itens 3 e 4) — código pronto, NÃO publicado

- **Senha do admin:** `verify-admin`, `admin-db`, `me-senders` e `melhorenvios-proxy` usam `admin-lock.ts` (cópia idêntica nas 4 pastas; `tests/admin-lock.test.ts` confere). IP pelo mesmo `clientIp` do `create-order` (borda antes do `x-forwarded-for`). Por IP segue igual (5 erros = 15 min, `admin_rate_limits`). **Novo limite geral:** 30 senhas erradas em 1 h, somando todos os IPs, fecham o login até a janela de 1 h acabar; conta pelo `order_rate_hit` (chave `adminpw1h:global`, já aplicado). Senha certa nunca conta. Custo aceito: quem errar 30 vezes trocando de IP fecha o login do dono por até 1 h. Sem migração.
- **Pontos:** `create-order` só usa pontos se o WhatsApp do pedido = `customers.phone` do CPF (só dígitos, sem 55, últimos 11). Diferente, vazio ou CPF sem cadastro: 400 "Os pontos deste CPF estão ligados a outro telefone. Use o mesmo WhatsApp das compras anteriores." (mesma mensagem nos 3 casos). `public-api` `points` exige `cpf` + `phone`, devolve `{points: 0}` se não baterem, com rate limit (`order_rate_hit`: 10/10 min por CPF, 30/10 min por IP). O site manda o WhatsApp digitado e só consulta com ele preenchido (pontos estão ocultos: `PONTOS_VG_VISIVEL = false`).
- **Publicar** (somam com a rodada de estoque acima, também não publicada): `public-api` → push do site; `create-order`; `verify-admin`, `admin-db`, `me-senders`, `melhorenvios-proxy`. Todas com `--workdir . --project-ref aumubzvdhzvtnqfzqeqd --no-verify-jwt --use-api`.

## Edge Functions (Supabase `aumubzvdhzvtnqfzqeqd`)

Cópia do código em `supabase/functions/` neste repo; a pasta de trabalho é `C:\Users\leona\supabase\functions`. Deploy:

```bash
supabase functions deploy <nome> --workdir . --project-ref aumubzvdhzvtnqfzqeqd --no-verify-jwt --use-api
```

`admin-db`, `public-api`, `me-senders` (pool de remetentes em bucket privado), `melhorenvios-proxy` (aceita `env: "sandbox"`), `verify-admin`, `create-order` (`index.ts` + `pricing.ts` + `guards.ts`; testes em `tests/`: `node --test tests/create-order.test.ts tests/create-order.handler.test.mjs`).

## Pendências (fora a tarefa acima)

1. Dono: fazer um pedido real no `/` novo pelo celular (conferir o log do `create-order`); informar o estoque real; lançar importações (ver "Estado em 17/10/2026").
2. **Remetente ativo ainda com CPF fictício 18749536273** — dono precisa trocar pelo CPF real em 📮 REMETENTES.
3. Token do sandbox do Melhor Envios (`MELHORENVIOS_SANDBOX_TOKEN`) para o modo Teste.
4. ~~Fotos~~ FEITO: 18 produtos com foto padronizada (BA03 sai do catálogo).
5. ~~Pagamento automático~~ código pronto com a Atenas Pay (ver "Atenas Pay (01/12/2026)" abaixo); falta publicar. DominiPay não é mais usado.
6. PIX: no checkout do site o PIX dá **frete grátis, não 10%** (servidor `create-order` também). Os 10% só existem no pedido manual. Dono decide se quer 10% no site.

## Atenas Pay (01/12/2026) — PIX com baixa automática

**Fluxo:** checkout com PIX → `create-order` grava o pedido e cria a cobrança na Atenas (`amount` = total, `external_id` = código `VG-XXXXXX`, `shop_id: "vanguard"`, descrição neutra `Pedido VG-XXXXXX`, 30 min) → o site mostra QR + copia e cola + contagem e consulta `public-api` `pix_status` a cada 5 s (não abre mais o WhatsApp sozinho; vira botão) → o cliente paga → a Atenas chama `atenas-webhook` → assinatura HMAC conferida, reconsulta `GET /api/pix/{id}` (status `paid`, valor = `orders.total`) → pedido `pendente` vira `pago` com `paid_at`, `pix_e2e`, `payer_name` → pontos VG creditados no servidor. PIX vencido: botão "Gerar novo PIX" (`public-api` `pix_renew`, `external_id` `VG-XXXXXX-2`, `-3`...; rate limit pela `order_rate_hit` + máx. 20 por pedido). Se a Atenas falhar no checkout, o pedido é salvo igual e o site cai no fluxo antigo (WhatsApp). Rastreio mostra o QR se o pedido estiver pendente com PIX válido.

**Admin:** detalhe do pedido mostra selo "⚡ PIX AUTOMÁTICO", data do pagamento e pagador. Botão 💳 PIX / "Cobrar PIX" agora gera o PIX na Atenas (`admin-db` ação `pix_atenas`, com a senha do admin; reaproveita o PIX válido; "Gerar outro PIX" força um novo). DominiPay removido.

**Pontos (sem crédito em dobro):** coluna `orders.points_awarded`. O webhook só credita se ele mesmo virou o pedido de `pendente` para `pago` e se conseguir trocar `points_awarded` de false para true (mesma regra do `awardPoints` do admin: `floor(total × points_config.rate)`, soma `points` e `total_spent`). No admin, `cycleStatus` reconsulta o pedido antes de marcar pago (se o webhook já pagou, só avisa e atualiza a lista) e grava `points_awarded = true` depois de creditar.

**Conta compartilhada:** a conta Atenas atende outra operação. Todo PIX do Vanguard usa a subconta `shop_id: "vanguard"`; o webhook responde 200 e ignora eventos com `shop_external_ref` diferente ou de pedido que não existe. Idempotência: tabela `payment_events` (chave = `transaction_id`).

**Secrets (já existem no Supabase, nunca no código):** `ATENAS_API_KEY` (só cobranças), `ATENAS_WEBHOOK_SECRET`. Os `ATENAS_PAYOUT_*` são do saque automático (abaixo).

**Código:** `supabase/functions/atenas-webhook/index.ts` (nova); helper `atenas.ts` **copiado idêntico** em `create-order/`, `public-api/`, `admin-db/` e `atenas-webhook/` (as funções não compartilham módulos: mudou um, copiar para os outros). Site: `NvPixBox` em `src/novo/componentes.jsx`, tela "done" em `src/novo/loja.jsx`, `sendToWhatsApp` em `05-checkout.part.jsx`, modal `04-modais/05-pix.part.jsx`, `gerarPixAtenas` em `08-carrinho-admin.part.jsx`. Testes sem rede: `node --test tests/atenas.test.mjs` (10 testes: assinatura, idempotência, subconta, valor, pontos 1x, sufixo `-N`, fallback do create-order, pix_status/pix_renew/track, admin-db).

**Publicar (nesta ordem, com aprovação do dono):**
1. SQL Editor → `sql/orders_atenas_pix.sql` → Run (conferência no fim: `rls = true`, `politicas = 0`, 10 colunas novas listadas).
2. Funções (na pasta do repo, ou copiar para `C:\Users\leona\supabase\functions` e rodar de `C:\Users\leona`):
   `supabase functions deploy atenas-webhook --workdir . --project-ref aumubzvdhzvtnqfzqeqd --no-verify-jwt --use-api`
   `supabase functions deploy create-order --workdir . --project-ref aumubzvdhzvtnqfzqeqd --no-verify-jwt --use-api`
   `supabase functions deploy public-api --workdir . --project-ref aumubzvdhzvtnqfzqeqd --no-verify-jwt --use-api`
   `supabase functions deploy admin-db --workdir . --project-ref aumubzvdhzvtnqfzqeqd --no-verify-jwt --use-api`
3. Push do site (+ tag de versão).
4. Teste real: pedido PIX de valor baixo (ex.: cupom) pelo celular, pagar, ver a tela virar "Pagamento confirmado" e o pedido `pago` no admin; logs do `atenas-webhook` sem `401`.

### Saque automático (01/12/2026) — código pronto, NÃO publicado

**O quê:** o saldo sacável (`wallet_balance`) da subconta Atenas `vanguard` vai sozinho para a chave PIX do dono. Só endpoints de subconta (`/api/shops/vanguard/balance|withdraw|withdrawals`); nunca `/api/wallet` nem `/api/withdrawals` (conta compartilhada).

**Como decide (servidor, `payout.ts`):** config `site_config.payout_config` = `{enabled, min_amount, every_hours}` (padrão **desligado**, 50, 1h). Cron (pg_cron a cada 15 min → função `atenas-payout`): só se `enabled`, se o último saque não falho/adiado foi há ≥ `every_hours` e se o sacável ≥ `max(min_amount, 10)`. Valor = sacável com 2 casas para baixo; chave/tipo dos secrets `ATENAS_PAYOUT_PIX_KEY`/`_TYPE` (chave `ATENAS_PAYOUT_KEY`). O corpo da requisição é ignorado (ninguém escolhe valor/chave). Trava: linha `running` em `payouts` com `correlation_id` único por janela de 10 min (`payout-YYYYMMDDHHm`, também usado como idempotência na Atenas) + reconferência; nunca dois saques a menos de 10 min. Antes de sacar, reconcilia `running/processing/pending/unknown` com o histórico da Atenas. Respostas: 429 → `skipped` (tenta no próximo ciclo); 400 MED / 403 / 502 → `failed` com motivo; timeout → `unknown` (conferir no painel); `processing` nunca é retentado.

**Admin:** Financeiro → card "Saque automático · Atenas" (`src/novo/saque-admin.jsx`): sacável, retido/a liberar, destino mascarado (4 últimos), liga/desliga, mínimo, intervalo, Salvar, "Sacar agora" (confirm com o valor; ignora `enabled`/intervalo/mínimo da config, respeita R$ 10 e 10 min) e últimos 20 saques. Via `admin-db` ações `payout_status`, `payout_config_save` (mín ≥ 10, horas inteiras 1–168), `payout_now`.

**Código:** `supabase/functions/atenas-payout/` (index + `payout.ts` + `atenas-shop.ts`); `payout.ts` e `atenas-shop.ts` **copiados idênticos** em `admin-db/` (o teste confere). Testes: `node --test tests/atenas-payout.test.mjs`.

**Publicar (com aprovação do dono, nesta ordem):**
1. SQL Editor → `sql/atenas_payouts.sql` (tabela `payouts` + config desligada; conferência: `rls = true`, `politicas = 0`).
2. `supabase functions deploy atenas-payout --workdir . --project-ref aumubzvdhzvtnqfzqeqd --no-verify-jwt --use-api` e `supabase functions deploy admin-db --workdir . --project-ref aumubzvdhzvtnqfzqeqd --no-verify-jwt --use-api`. (`--no-verify-jwt` porque a chave do site é `sb_publishable_`, que não é JWT: com verificação o cron levaria 401. A função é segura aberta: só saca para a chave do dono, com a config e as travas do servidor, e não devolve valores.)
3. SQL Editor → `sql/atenas_payout_cron.sql` (pg_cron + pg_net; agenda `atenas-payout` a cada 15 min).
4. Push do site. No admin: conferir saldo/destino, testar "Sacar agora" com saldo baixo e depois ligar o automático.

## Coisas que NÃO fazer

- Não criar remetentes fictícios / CPFs inventados na pool de produção, não remover a trava `BLOCKED_SENDER_DOCS` / `isTestSender`, não voltar para o commit `57172ef`. O dono já pediu isso e foi recusado (falsidade ideológica em etiquetas reais). Remetentes fictícios só no modo Teste (sandbox).

## Banner de campanha (sorteio) na home (out/2026)

- Componente `NvSorteio` (antes de `NovaLoja` no `index.html`), só na home da loja nova (`screen === 'loja'`; não aparece em checkout/admin/telas internas nem no `/antigo/`). Não toca em pedidos, estoque ou preço.
- **Trocar/encerrar**: editar só a constante `SORTEIO` (topo do bloco): `id` (muda a cada campanha, pois a chave de dispensa é `vg-sorteio-<id>` no localStorage), `img`/`w`/`h`, `sku` (produto aberto ao clicar), `ate` (fim da vigência, ISO com -03:00; depois disso o banner some sozinho) e `alt`. Os textos do lado direito (desktop) estão no JSX do componente. Para encerrar antes do prazo: colocar uma data passada em `ate`. Imagem nova: salvar em `assets/` (copiada para `dist/assets/` pelo `build.js`).
- Layout: celular (<760px) mostra o pôster inteiro na largura; desktop/tablet = card com pôster de 280px à esquerda + texto e botão "Ver Retatrutida 60 mg" em HTML à direita (só o que está na arte: R$ 200,00 = 1 ticket, tickets ilimitados, mínimo de 15 participantes). Botão × dispensa e lembra no localStorage (try/catch).
- **Campanha atual (02/12/2026): Retatrutida 60 mg** (sku `RT60`, id `sorteio-rt60-2026-12`, `ate` 31/12/2026 23:59:59 -03:00; banner da home ligado a pedido do dono em 02/12/2026). **O palco do sorteio (admin) usa a mesma `SORTEIO.img`**; o nome do prêmio fica fixo em `src/novo/sorteio-palco.jsx` (`.sp-prize`) e a proporção em `.sp-img`). Imagem: `assets/sorteio-rt60.webp` (1000×1094, ~178 KB, da arte do dono 1199×1312). A vitrine só passa produtos com estoque a `NvSorteio`: se RT60 estiver sem estoque/ausente, o banner aparece mas o botão da imagem fica desabilitado e o botão de texto some.
- Teste de vigência local: em `localhost`, definir `window.__vgNow = <timestamp>` no console e navegar dentro do app (o override é ignorado em outros hosts).

## Sorteio mensal no admin (21/10/2026)

- Aba nova **Sorteio** (menu Vendas, e botão 🎲 no admin antigo). Código: componente `SorteioAdmin` em `src/novo/sorteio-admin.jsx` + fragmento `src/app/render/02-admin/13-sorteio.part.jsx` (a aba Config virou `14-config.part.jsx`). Só aparece após login no admin; nada público.
- **Regra desde 27/11/2026: 1 ticket a cada R$ 200 comprados no mês** (constante `TICKET_VALOR` em `src/novo/sorteio-admin.jsx`). Soma os pedidos válidos do mesmo cliente no mês; valor = `_total` (já com descontos/pontos) **menos `_freight`** (frete não conta); `tickets = floor(total/200)` em centavos (399,99 = 1; 400 = 2). Abaixo de R$ 200 = 0 tickets = não participa (seção recolhida "Abaixo de R$ 200 (não participam)", só nome/pedidos/total). Sorteio **ponderado** (`sorteioEscolhe`: cada ticket = 1 entrada, `crypto.getRandomValues` sem viés; ganhador sai do pool inteiro antes do próximo, N ganhadores distintos). Tela: pedidos, total do mês, tickets e % de chance (tickets ÷ total, chance do 1º ganhador), ordenado por tickets; total de tickets no topo. Desmarcado = 0 tickets. Palco: roleta só visual (nomes sem peso), mostra total de tickets; sorteio real ponderado via `onSortear`. Lista p/ WhatsApp: "Nome — N tickets" + linha da regra, sem valores. Histórico `raffles`: `ganhadores` jsonb ganhou `tickets` por ganhador; `participantes` = nº com ticket; `excluidos` = candidatos fora (abaixo de R$ 200 ou desmarcados). Teste 27/11: node (bordas de valor, colagem, 100 mil sorteios: proporções a ±0,1 p.p. de tickets/total; 2º ganhador ponderado sem o 1º) + preview com rede bloqueada e pedidos falsos (R$150 fora, R$399=1, R$400 em 2 pedidos com CPF formatado diferente=2, R$1.000=5, manual R$600=3, manual sem valor=0; 2 ganhadores distintos; histórico com tickets; palco).
- Participantes (regra antiga até 27/11/2026: 1 chance por cliente): pedidos do mês escolhido (fuso America/Sao_Paulo) com status pago, enviado ou entregue. Cliente (para somar): cliente = CPF (11 dígitos) > e-mail (minúsculo) > telefone (sem 55) > senão o próprio pedido. A tela mostra só nome, nº de pedidos, total e cidade/UF (CPF/telefone/e-mail nunca aparecem). Checkbox exclui participante (zera ao trocar de mês).
- Sorteio com `crypto.getRandomValues` (sem viés, N ganhadores sem repetir); a roleta de nomes é só visual (ganhador já decidido). Resultado: nome + código VG-, botão WhatsApp (`wa.me`, só abre ao clicar) e Copiar resultado.
- **Histórico no Supabase** (tabela `raffles`, RLS ligada sem policies; SQL em `sql/raffles.sql`, já aplicado). O admin lê/grava pela `admin-db` (`raffles` em TABLES e em `ADMIN_TABLE_KEYS`). Colunas: id (Date.now() do sorteio), mes 'YYYY-MM', sorteado_em, participantes, excluidos, qtd_ganhadores, ganhadores jsonb [{name, code, city}] (nunca CPF/telefone/e-mail). Espelho em localStorage `vg-sorteios`. Lista mostrada do mais recente ao mais antigo; registros só locais ficam marcados 'só neste navegador' e o botão 'Importar N sorteios antigos para o banco' faz um upsert único por id (idempotente) e depois limpa o local e grava `vg-sorteios-migrado`. Se a tabela não existir/for bloqueada, a aba segue só com localStorage e avisa 'Falta aplicar o SQL sql/raffles.sql no Supabase'.
- Teste: build + cópia em `dist/t/` com fetch simulado (verify-admin ok, admin-db só `list`, escritas bloqueadas, `window.open` interceptado), 12 pedidos fictícios: regra de 1 chance (CPF, e-mail e telefone), pendente/cancelado fora, bordas de mês no fuso SP, exclusão, 2 ganhadores, histórico, WhatsApp, 375px e console limpo.

### Participantes manuais do sorteio (21/10/2026) — NO AR (SQL aplicado e admin-db publicada em 21/10/2026)
- Na aba Sorteio, seção "Participantes manuais (sem pedido no site)" por mês: adicionar um a um (nome, observação, telefone opcional) ou "Colar lista" (aceita "1. Nome", "1) Nome", "1 Nome" ou só o nome; tira emoji/numeração/espaços e guarda o texto original em obs). Entravam com 1 chance cada (até 27/11; agora tickets pelo valor, ver abaixo), selo "manual"; ganhador manual aparece como "sem pedido no site" (code vazio no histórico `raffles`). Telefone só alimenta o botão de WhatsApp: nunca aparece na tela nem no histórico.
- **Valor comprado dos manuais (27/11/2026)**: campo opcional "Valor comprado (R$)" ao adicionar, no fim da linha ao colar ("Maria - R$ 600", "Maria: 600,00", "Maria | 1.200"; número colado direto após dígito, como telefone, é ignorado) e editável na tabela (Enter/sair do campo salva; banco via `admin-db` `update`, ou localStorage). Mesma regra de tickets; vazio ou < R$ 200 = 0 tickets com aviso "sem valor — não participa". **Como `raffle_extras` não tem coluna de valor, o valor fica numa etiqueta no fim de `obs`: `[valor:600.00]`** (escondida na tela; vai para o banco e vale em qualquer aparelho). Se a coluna existir um dia, o front lê `valor` primeiro e grava nos dois. SQL sugerido (não aplicado): `alter table public.raffle_extras add column if not exists valor numeric;` — opcional; depois dela daria para copiar as etiquetas: `update public.raffle_extras set valor = substring(obs from '\[valor:([0-9.]+)\]')::numeric where obs ~ '\[valor:';`.
- Sinalizações: "possível duplicado do site" (nome sem acento/emoji igual, ou primeiro+último nome contidos num participante automático; 2+ palavras) e "revisar" (nome com `/`, `...` ou clínica/psic) NÃO entram por padrão (o dono marca "Entra?" para forçar); "nome repetido" só avisa.
- **Aplicado em 21/10/2026**: `sql/raffle_extras.sql` (tabela `raffle_extras`, RLS ligada, 0 policies, conferido) e `admin-db` publicada com `raffle_extras` em TABLES (espelho em `C:\Users\leona\supabase\functions\admin-db\index.ts` idêntico). Push `249e632`, site com tag `v2.433a384`. Se a tabela falhar, o front cai no fallback: lista manual em localStorage `vg-sorteio-extras` com aviso "Falta aplicar o SQL sql/raffle_extras.sql"; com a tabela no ar aparece "Importar N para o banco" (importação única do local).
- Mês 2026-10: a lista do dono NÃO está no código nem no banco; ele cola na tela (22 nomes; item 17 "Psicóloga/Psicoterapeuta/Clínica..." é rótulo → 'revisar'; "Alessandra" aparece 2x → 'nome repetido').
- **A conferir pelo dono**: colar a lista de outubro e ver se persiste após recarregar; conferir os marcados como duplicado do site; testar WhatsApp opcional ao mudar status e o motoboy DDD 11 sem etiqueta (feitos em 21/10, só testados com dados simulados).

## Entrega automática enviado -> entregue (02/12/2026) — TUDO NO AR (função, cron e `melhorenvios-proxy`)

- **O que faz:** a cada 2 h o pg_cron chama a Edge Function `me-tracking-sync`, que lê os pedidos `status='enviado'` com `me_order_id`, agrupa por `me_order_id` (uma etiqueta pode servir vários pedidos) e consulta o Melhor Envios em lotes de 20 (`POST /me/shipment/tracking` com `{orders:[ids]}`, documentado em docs.melhorenvio.com.br/reference/rastreio-de-envios). Só marca `entregue` com sinal inequívoco (`status = 'delivered'` ou `delivered_at` com data válida, e status não bloqueante como undelivered/returned/canceled). O update leva a guarda `status='enviado'` (nunca rebaixa nem mexe em outro status). Preenche `tracking_code` só nos pedidos com ele vazio. Resposta desconhecida/erro/id ausente = nada muda; erro de um lote não derruba os outros. Não toca em pagamento, pontos, estoque, total nem manda WhatsApp.
- **Efeitos de 'entregue' no admin (conferido no código):** `cycleStatus` só grava `status` e abre WhatsApp se `vg-wa-auto` estiver ligado (padrão desligado); pontos saem no `pago`, não no `entregue`; estoque e total não mudam; não há trigger em `sql/`. Ou seja, o status automático não deixa nada inconsistente; só a mensagem de "entregue" no WhatsApp deixa de ser aberta (era opcional).
- **Status de problema** (devolvido/não entregue/extraviado): a função não muda status. O aviso aparece no sino do admin ao abrir (polling de `04-supabase-sync.part.jsx`, agora pela rota POST documentada). **Os valores de `status` do ME não estão na doc**: `delivered`, `undelivered`, `returned` etc. não estão documentados; o `dry_run` real de 02/12/2026 confirmou `posted` (4 a caminho) e `delivered` (12 entregues). Os de problema seguem suposição.
- **Simulação:** `{"dry_run":true}` no corpo não grava nada e devolve só contagens por status do pedido e do ME (`summary`; inclui os já entregues). Nunca devolver código de pedido: a função é aberta e o código abre o rastreio público.
- **Publicar (só conversa principal, com aprovação do dono):**
  1. `supabase functions deploy me-tracking-sync --workdir . --project-ref aumubzvdhzvtnqfzqeqd --no-verify-jwt --use-api` (mesmo motivo do atenas-payout).
  2. `supabase functions deploy melhorenvios-proxy --workdir . --project-ref aumubzvdhzvtnqfzqeqd --no-verify-jwt --use-api` (nova rota `POST /me/shipment/tracking` na ROUTES, exige senha de admin).
  3. Secrets: nenhum novo (usa `MELHORENVIOS_TOKEN`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, já existentes).
  4. Rodar uma simulação (`net.http_post` com `{"dry_run":true}`, exemplo no fim de `sql/me_tracking_cron.sql`), ler `net._http_response` e conferir os status reais do ME.
  5. SQL Editor -> `sql/me_tracking_cron.sql` (agenda `me-tracking-sync`, `0 */2 * * *`, idempotente).
  6. Push do site (polling do admin). Código: `supabase/functions/me-tracking-sync/` (`index.ts` + lógica pura em `logic.ts`); teste: `node --test tests/me-tracking-sync.test.mjs`.
- **Desligar:** `select cron.unschedule('me-tracking-sync');`
