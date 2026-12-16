# Mapa do código (gerado por `npm run mapa` — não editar à mão)

Ordem = `src/manifest.json` (é a ordem de montagem). `.part.jsx` = pedaço do corpo de `function App()`, não é JS válido sozinho. `src/blobs/` = fotos base64: **não ler**.

| Arquivo | Linhas | KB |
|---|---:|---:|
| `src/styles/antigo-1.css` | 232 | 19 |
| `src/styles/antigo-2.css` | 257 | 19 |
| `src/core/catalogo.jsx` | 200 | 18 |
| `src/core/financeiro.jsx` | 679 | 27 |
| `src/core/supabase.jsx` | 154 | 7 |
| `src/core/conteudo.jsx` | 453 | 33 |
| `src/core/faq.jsx` | 35 | 2 |
| `src/views/calc.jsx` | 451 | 20 |
| `src/views/portal.jsx` | 160 | 10 |
| `src/novo/rotas.jsx` | 65 | 4 |
| `src/novo/css.jsx` | 267 | 25 |
| `src/novo/admin-shell.jsx` | 387 | 34 |
| `src/novo/sorteio-admin.jsx` | 703 | 47 |
| `src/novo/sorteio-palco.jsx` | 147 | 11 |
| `src/novo/componentes.jsx` | 298 | 18 |
| `src/novo/vial-canvas.jsx` | 539 | 18 |
| `src/novo/cotacao-admin.jsx` | 319 | 22 |
| `src/novo/saque-admin.jsx` | 157 | 11 |
| `src/novo/loja.jsx` | 924 | 58 |
| `src/app/logica/01-estado-rotas.part.jsx` | 502 | 32 |
| `src/app/logica/02-notificacoes-status.part.jsx` | 214 | 12 |
| `src/app/logica/03-melhor-envios-cambio.part.jsx` | 326 | 21 |
| `src/app/logica/04-supabase-sync.part.jsx` | 383 | 20 |
| `src/app/logica/05-checkout.part.jsx` | 204 | 10 |
| `src/app/logica/06-pedido-manual.part.jsx` | 369 | 21 |
| `src/app/logica/07-precos-pontos-preorders.part.jsx` | 331 | 16 |
| `src/app/logica/08-carrinho-admin.part.jsx` | 528 | 29 |
| `src/app/render/00-casca-portal-manual.part.jsx` | 278 | 22 |
| `src/app/render/02-admin/00-cabecalho.part.jsx` | 254 | 20 |
| `src/app/render/02-admin/01-pedidos.part.jsx` | 555 | 48 |
| `src/app/render/02-admin/02-estoque.part.jsx` | 240 | 20 |
| `src/app/render/02-admin/03-produtos.part.jsx` | 313 | 26 |
| `src/app/render/02-admin/04-artigos.part.jsx` | 86 | 6 |
| `src/app/render/02-admin/05-preorders.part.jsx` | 258 | 20 |
| `src/app/render/02-admin/06-avisos.part.jsx` | 34 | 2 |
| `src/app/render/02-admin/07-financeiro.part.jsx` | 1431 | 82 |
| `src/app/render/02-admin/08-importacao.part.jsx` | 536 | 43 |
| `src/app/render/02-admin/09-clientes.part.jsx` | 85 | 9 |
| `src/app/render/02-admin/10-cupons.part.jsx` | 85 | 9 |
| `src/app/render/02-admin/11-combos.part.jsx` | 136 | 15 |
| `src/app/render/02-admin/12-mapa.part.jsx` | 173 | 12 |
| `src/app/render/02-admin/13-sorteio.part.jsx` | 4 | 0 |
| `src/app/render/02-admin/14-config.part.jsx` | 142 | 10 |
| `src/app/render/03-fecha-main.part.jsx` | 5 | 0 |
| `src/app/render/04-modais/00-senha-admin.part.jsx` | 27 | 2 |
| `src/app/render/04-modais/01-pedido-detalhe.part.jsx` | 393 | 37 |
| `src/app/render/04-modais/02-pedido-manual.part.jsx` | 183 | 19 |
| `src/app/render/04-modais/04-legal.part.jsx` | 39 | 5 |
| `src/app/render/04-modais/05-pix.part.jsx` | 84 | 7 |
| `src/app/render/04-modais/06-etiqueta.part.jsx` | 190 | 23 |
| `src/app/render/04-modais/08-cotacao.part.jsx` | 3 | 1 |
| `src/app/render/05-rodape-fim.part.jsx` | 38 | 2 |
| `src/main.jsx` | 3 | 0 |
| **total** | **14859** | |

## Conteúdo (nome:linha)

### `src/core/catalogo.jsx`
ADINA_CATALOG:4 · DEFAULT_ME_POOL:56 · TEST_ME_POOL:59 · isTestSender:64 · BLOCKED_SENDER_DOCS:65 · CATEGORIES:67 · DEFAULT_PEPTIDES:78 · DEFAULT_BUNDLES:94 · parseBundlesCfg:100 · orderDiscounts:108 · orderItemsSubtotal:117 · manualDiscountFrom:126 · orderTotalWith:132 · loadBundlesCache:137 · BESTSELLERS_DEFAULT:143 · BESTSELLERS_MAX:144 · parseBestsellersCfg:145 · loadBestsellersCache:152 · resolveBestsellers:155 · validarCPF:166 · loadProducts:179 · saveProducts:182

### `src/core/financeiro.jsx`
EXPENSE_CATEGORIES_VG:4 · FINANCE_MONTH_NAMES_PT:14 · finRound2:16 · parseBrOrIsoMonthKey:22 · formatMonthKeyPt:78 · calcOrderRevenue:88 · calcOrderCogs:101 · calcMpFeeForOrder:113 · isPixOrderPayment:124 · calcImportCostBrl:129 · computeVanguardFinancials:134 · csvCellPtBr:576 · fmtCsvNumPtBr:584 · buildVanguardFinanceCsv:588 · VanguardFinanceState:647

### `src/core/supabase.jsx`
DATA_RESET_ID:7 · DATA_RESET_KEYS:8 · SUPABASE_URL:18 · SUPABASE_KEY:19 · sb:20 · ADMIN_PW:34 · ADMIN_TABLE_KEYS:36 · callAdminDb:41 · uploadProductImage:55 · adminQuery:66 · publicApi:112 · DEFAULT_STOCK:123 · loadStock:128 · saveStock:137 · loadOrders:148 · saveOrders:151

### `src/core/conteudo.jsx`
CALC_PEP_DB:2 · CALC_DOSES:28 · PROTOCOLS:56 · PRODUCT_GUIDES:198 · ALERTS:265 · DEFAULT_ARTICLES:384

### `src/core/faq.jsx`
FAQ_SECTIONS:2

### `src/views/calc.jsx`
formatDose:1 · SyringeViz:15 · CalcView:95

### `src/views/portal.jsx`
PortalView:1

### `src/novo/rotas.jsx`
NV_SLUG:3 · PONTOS_VG_VISIVEL:6 · nvSlugOf:12 · NV_HASH_SCREENS:14 · nvStateFromUrl:15 · nvBundleFull:25 · NV_ART_TAGS:31 · nvArticleBody:32 · nvReadMin:49 · calcBundleDiscount:51

### `src/novo/css.jsx`
NOVO_CSS:1

### `src/novo/admin-shell.jsx`
NVA_GROUPS:5 · NVA_ITEMS:30 · nvaActiveItem:32 · NOVO_ADMIN_CSS:38 · NovaAdminShell:328 · NovaAdminSub:360 · NovaAdminInnerTabs:374

### `src/novo/sorteio-admin.jsx`
SORTEIO_STATUS_OK:12 · TICKET_VALOR:13 · SORTEIO_LS:14 · SORTEIO_LS_MIGRADO:15 · SORTEIO_ERRO_TABELA:16 · SORTEIO_MESES:17 · sorteioMesSP:20 · sorteioMesLabel:26 · sorteioChaveCliente:31 · sorteioRand:42 · sorteioTickets:49 · sorteioValorPedido:54 · sorteioEscolhe:60 · sorteioLeValor:73 · SORTEIO_TAG_VALOR:84 · sorteioExtraValor:85 · sorteioObsLimpa:90 · sorteioObsComValor:91 · sorteioLoad:96 · sorteioSave:99 · sorteioDeLinha:101 · sorteioParaLinha:105 · sorteioJunta:110 · sorteioTextoLista:117 · sorteioBRL:134 · SORTEIO_EXTRAS_LS:137 · SORTEIO_ERRO_EXTRAS:138 · sorteioExtrasLoad:139 · sorteioExtrasSave:142 · sorteioLimpaNome:144 · SORTEIO_VALOR_LINHA:151 · sorteioParseLista:152 · sorteioNorm:169 · sorteioNomeBate:174 · sorteioParecePlaceholder:182 · SorteioAdmin:186

### `src/novo/sorteio-palco.jsx`
sorteioNomePalco:6 · SORTEIO_PALCO_CSS:14 · sorteioFonte:52 · SorteioPalco:57

### `src/novo/componentes.jsx`
nvFmt:1 · NvIcon:3 · NV_ICONS:6 · NvMarquee:27 · NvEntryGate:107 · NvProdImg:157 · NvComboImg:171 · NvInstallBanner:183 · SORTEIO:215 · NvSorteio:222 · NvPixBox:253

### `src/novo/vial-canvas.jsx`
VIAL_BASE_URL:6 · VIAL_LOGO_URL:7 · VIAL_REF_W:10 · VIAL_REF_H:11 · VIAL_BAND_REF:12 · VIAL_THETA_MAX:13 · VIAL_FONT_FAMILY:14 · VIAL_COLORS:16 · _vialImgCache:27 · _loadVialAsset:29 · parseVialNameAndDose:52 · _vialSplitName:73 · _vialFont:94 · _vialCapHeight:98 · _vialMeasureTracked:106 · _vialDrawText:118 · _drawFallbackLogoV:137 · _renderFlatLabelCanvas:164 · _warpAndShadeLabel:362 · _canvasToBlobWithFallback:432 · renderVanguardVial:473

### `src/novo/cotacao-admin.jsx`
COTACAO_LS:11 · COTACAO_MAX:12 · cotacaoLoad:13 · cotacaoSave:16 · cotacaoNum:20 · cotacaoR2:27 · cotacaoMarcarPedido:29 · cotacaoWaPhone:37 · cotacaoCalc:45 · cotacaoMensagem:57 · cotacaoCopiar:84 · CotacaoModal:98

### `src/novo/saque-admin.jsx`
SAQUE_ST:6 · saqueBRL:11 · saqueFloor2:12 · saqueData:13 · SAQUE_SKIP_MSG:14 · SaqueAtenasCard:21

### `src/novo/loja.jsx`
nvFindGuide:1 · NovaLoja:17

### `src/app/logica/01-estado-rotas.part.jsx` — lógica 1/8: abre function App(), useState/useEffect iniciais e rotas por hash
eg:23 · parseHash:40 · setView:57 · toastTimerRef:96 · adminLockRef:101 · adminPwRef:102 · openEditCustomer:148 · editCustomerCep:152 · saveEditCustomer:161 · MANUAL_ORDER_EMPTY:183 · quickExpValRef:215 · setAdminMonth:219 · detailActionsRef:225 · persistDespesas:226 · persistShippingCosts:227 · setOrderShippingCost:241 · submitQuickExpense:267 · persistPurchaseOrders:304 · addPurchaseOrder:305 · receivePurchaseOrder:313 · removePurchaseOrder:321 · callSendersApi:334 · setMeEnv:361 · recoverPoolFromME:369 · fetchMeBalance:391 · ME_DECLARED_ITEM:407 · applySiteSettings:426 · saveSiteSettings:437 · setCartBundles:474 · toggleHideBal:491 · toggleWaAuto:492

### `src/app/logica/02-notificacoes-status.part.jsx` — lógica 2/8: notificações, artigos, status do pedido, rastreio e WhatsApp de status
addNotif:7 · markAllRead:18 · clearNotifs:22 · timeAgo:24 · loadArticles:32 · persistArticles:34 · statusLabel:36 · setOrderStatus:46 · markExtraviado:62 · openStatusWhatsApp:71 · isMotoboyCep:88 · isMotoboyOrder:95 · cycleStatus:103 · markGroupShipped:146 · persistOrders:169 · fetchTrackingFromME:173 · saveTrackingManual:195 · sendTrackingWhatsApp:205

### `src/app/logica/03-melhor-envios-cambio.part.jsx` — lógica 3/8: Melhor Envios (frete, etiqueta), limpar pedidos, busca de pedidos, câmbio
ME_PROXY:2 · BR_STATE_MAP:4 · normUF:5 · callME:7 · calcularFrete:81 · shipCount:106 · gerarEtiqueta:108 · confirmarEtiqueta:146 · saveMeSettings:227 · clearAllOrders:260 · persistProducts:272 · persistStock:273 · searchOrders:276 · fetchCambio:301

### `src/app/logica/04-supabase-sync.part.jsx` — lógica 4/8: Supabase (produtos, estoque, clientes, cupons, despesas, importações, pedidos) + realtime
fetchOrdersFromSupabase:205 · fetchPreordersFromSupabase:257 · loadPublicSnapshot:279

### `src/app/logica/05-checkout.part.jsx` — lógica 5/8: frete, CEP, checkout sendToWhatsApp, avisos, código do pedido
calcFreight:3 · fetchCep:10 · validateCheckout:27 · saveCheckoutData:43 · updateCheckout:48 · sendToWhatsApp:53 · dismissNotice:185 · addNotice:188 · removeNotice:193 · generateOrderCode:198

### `src/app/logica/06-pedido-manual.part.jsx` — lógica 6/8: pedido manual, reserva de estoque, edição de itens, parser de texto colado
spParts:3 · spToIso:10 · fmtDataPedido:15 · saveOrderDate:20 · pastCustomers:40 · fillManualFromCustomer:53 · releaseOrderStock:66 · reserveOrderStock:71 · itemsSavingRef:88 · stockDiffOfEdit:89 · saveOrderItemsEdit:101 · openManualFromQuote:147 · createManualOrder:171 · parseAndFillManualOrder:265

### `src/app/logica/07-precos-pontos-preorders.part.jsx` — lógica 7/8: preço efetivo, cupons, pontos, pré-orders, availableStock, toast/nome
effectivePrice:2 · persistCoupons:8 · persistCustomers:9 · awardPoints:11 · _checkPointsReq:33 · checkPoints:34 · applyCouponCode:62 · generateToken:78 · savePreorder:84 · removePreorder:146 · persistPreorders:154 · availableStock:177 · inStockPublic:227 · notifyPreorder:238 · sendReminder:259 · checkPreorderExpiry:274 · cancelPreorderByToken:295 · reducePreorderQty:300 · showToast:309 · saveName:315 · handleWelcomeConfirm:317 · handleNameConfirm:325

### `src/app/logica/08-carrinho-admin.part.jsx` — lógica 8/8: carrinho, combos/packs, login admin, totais, helpers do admin novo (nva*)
myOrders:3 · myTotal:4 · bundleInfo:7 · addBundleToCart:14 · openModal:37 · addPackToCart:43 · quickAdd:59 · versionTap:73 · handleAddToCart:81 · updateQtyInCart:109 · removeFromCart:129 · openSenderPool:135 · handleAdminUnlock:140 · submitAdminPassword:150 · adminRemove:200 · copyWhatsApp:215 · adminDateOf:242 · adminMonthKeyOf:253 · adminMonthLabel:258 · adminMonthKey:259 · inAdminMonth:265 · shipDateOf:267 · adminMonthOptions:269 · amOrders:281 · amPreorders:282 · amDespesas:283 · amImportHistory:284 · amShippingCosts:285 · totalRevenue:293 · totalUnits:297 · totalBuyers:298 · peptideCartQty:306 · nvaPick:343 · NVA_ST:357 · orderStage:360 · orderSteps:368 · NVA_NEXT:371 · nvaAdvance:372 · nvaWhats:379 · nvaRemove:385 · gerarPixAtenas:393 · nvaSteps:413 · nvaWhen:443 · nvaItemsText:453 · shipKey:461 · shipGroups:472 · nvaShipUnits:482 · shipSiblings:488 · shipLabelSource:497 · linkToLabel:506 · shipGroupOrder:521 · nvaGroupShipped:522

### `src/app/render/00-casca-portal-manual.part.jsx` — render: return(, toast, casca do layout novo (NovaLoja/NovaAdminShell, tag de versão), portal de pré-order, formulário de pedido manual, nav do cadeado do admin (tag de versão), abre .app/main do admin
── CUSTOMER PORTAL ──:25 · ── MANUAL ORDER VIEW ──:40 · Produtos:134 · Dados pessoais:161 · Endereço:174 · Pagamento:192 · Observações:208 · Resumo:214 · NAV:257

### `src/app/render/02-admin/00-cabecalho.part.jsx` — render admin: abre a view admin, cadeado/login, cabeçalho e botões das abas
ADMIN:2 · 🔔 Bell icon:19 · TABS:236

### `src/app/render/02-admin/01-pedidos.part.jsx` — render admin: aba PEDIDOS
TAB: PEDIDOS:2 · LISTA DE AVISOS DE REPOSIÇÃO:523

### `src/app/render/02-admin/02-estoque.part.jsx` — render admin: aba ESTOQUE
TAB: ESTOQUE:2 · ── DIAGNÓSTICO DE ESTOQUE ──:4 · Lotes de origem:153 · PEDIDOS DE REPOSIÇÃO:172 · Form:177 · List:197

### `src/app/render/02-admin/03-produtos.part.jsx` — render admin: aba PRODUTOS (form, packs, lista)
TAB: PRODUTOS:2 · FORM MODAL:104 · PACKS DE PROTOCOLO:196 · LIST:254

### `src/app/render/02-admin/04-artigos.part.jsx` — render admin: aba ARTIGOS
(sem marcos)

### `src/app/render/02-admin/05-preorders.part.jsx` — render admin: aba PRÉ-ORDERS
TAB: PRÉ-ORDERS:2 · FORMULÁRIO MANUAL:41 · MODAL EDITAR RESERVA:94 · Product demand chips:147 · PENDING SECTION:162 · NOTIFIED SECTION:192 · HISTORY SECTION:236

### `src/app/render/02-admin/06-avisos.part.jsx` — render admin: aba AVISOS
TAB: AVISOS:2

### `src/app/render/02-admin/07-financeiro.part.jsx` — render admin: aba FINANCEIRO (P&L, importações, despesas)
TAB: FINANCEIRO:2 · 1. HEADER TOOLBAR:333 · 2. ACCURACY / PRECISION BANNER:352 · 3. PRIMARY KPI STRIP (4 CARDS):389 · 4. SECONDARY KPI STRIP (4 CARDS):428 · 5. DRE OPERACIONAL EM CASCATA:465 · 6. SAQUE AUTOMÁTICO · ATENAS:589 · 7. 2-COL GRID 1: EVOLUÇÃO MENSAL + DISTRIBUIÇÃO DE CUSTOS:592 · 9. LIVRO DE COMPRAS & DESPESAS (CAIXAS, RÓTULOS, INSUMOS):933 · 11A. IMPORTAÇÕES — CUSTO vs RECEITA RECUPERADA:1201 · 11B. ESTOQUE EM TRÂNSITO:1280

### `src/app/render/02-admin/08-importacao.part.jsx` — render admin: aba IMPORTAÇÃO
TAB: IMPORTAÇÃO:2 · BANNER: modo edição:244 · PARÂMETROS:252 · Segunda linha: outros custos + valor real:285 · Sumário overhead:316 · ITENS:327 · COTAÇÃO — ANÁLISE DE MARGEM:375 · Header:379 · SIMULADOR:408 · AÇÕES:438 · HISTÓRICO:453

### `src/app/render/02-admin/09-clientes.part.jsx` — render admin: aba CLIENTES
TAB: CLIENTES:2 · Config de conversão:27

### `src/app/render/02-admin/10-cupons.part.jsx` — render admin: aba CUPONS
TAB: CUPONS:2

### `src/app/render/02-admin/11-combos.part.jsx` — render admin: aba COMBOS
(sem marcos)

### `src/app/render/02-admin/12-mapa.part.jsx` — render admin: aba MAPA (regiões)
TAB: REGIOES:2 · PEDIDOS CONFIRMADOS:74 · PRÉ-ORDERS:119

### `src/app/render/02-admin/13-sorteio.part.jsx` — render admin: aba SORTEIO (mensal)
TAB: SORTEIO:2

### `src/app/render/02-admin/14-config.part.jsx` — render admin: aba CONFIG + fecha a view admin
TAB: CONFIG:2 · CEP Origem Simulador:6 · WhatsApp da Loja:33 · Pop-up de Entrada (18+ / Uso em Pesquisa):70

### `src/app/render/03-fecha-main.part.jsx` — render: fecha main/.app do admin (abertos no fim de 00-casca-portal-manual.part.jsx)
(sem marcos)

### `src/app/render/04-modais/00-senha-admin.part.jsx` — render modais: senha do admin
ADMIN PASSWORD MODAL:2

### `src/app/render/04-modais/01-pedido-detalhe.part.jsx` — render modais: detalhe do pedido (orderDetail, editor de itens)
ORDER DETAIL MODAL:2 · Cliente:16 · Itens:47 · EDITOR:58 · Adicionar produto:81 · Total preview:93 · Endereço:141 · Pagamento + Obs:322 · Marcar como extraviado / reverter:377

### `src/app/render/04-modais/02-pedido-manual.part.jsx` — render modais: novo pedido manual
NOVO PEDIDO MANUAL:2 · Copiar lista / colar resposta:20

### `src/app/render/04-modais/04-legal.part.jsx` — render modais: termos/legal
LEGAL MODAL:2

### `src/app/render/04-modais/05-pix.part.jsx` — render modais: PIX
PIX MODAL — Atenas Pay (baixa automática pelo webhook):2 · Info do pedido:8

### `src/app/render/04-modais/06-etiqueta.part.jsx` — render modais: etiqueta Melhor Envios
ETIQUETA MODAL:2 · STEP: settings / pool manager:18 · STEP: select service:52 · STEP: confirm:88 · STEP: loading:162 · STEP: done:165 · STEP: error:177

### `src/app/render/04-modais/08-cotacao.part.jsx` — render modais: cotação para cliente (aba Pedidos do admin, componente CotacaoModal em src/novo/cotacao-admin.jsx)
COTAÇÃO MODAL:2

### `src/app/render/05-rodape-fim.part.jsx` — render: rodapé (cadeado do admin), loading; fecha o return e a function App()
RODAPÉ:2 · ── LOADING OVERLAY ──:25

### `src/main.jsx`
(sem marcos)
