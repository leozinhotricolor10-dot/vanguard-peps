// Vanguard Peptides — Motor financeiro puro (DRE em cascata, serie mensal, categorias e CSV)
// Arquivo ES2020 puro: concatenado no escopo global pelo tools/montar.js e importavel direto no Node.

const EXPENSE_CATEGORIES_VG = {
  operacional:  { key: 'operacional',  label: 'Operacional',  icon: '⚙️', fullLabel: '⚙️ Operacional' },
  embalagem:    { key: 'embalagem',    label: 'Embalagem',    icon: '📦', fullLabel: '📦 Embalagem' },
  rotulos:      { key: 'rotulos',      label: 'Rótulos',      icon: '🏷️', fullLabel: '🏷️ Rótulos' },
  marketing:    { key: 'marketing',    label: 'Marketing',    icon: '📣', fullLabel: '📣 Marketing' },
  frete_manual: { key: 'frete_manual', label: 'Frete manual', icon: '🏍️', fullLabel: '🏍️ Frete manual' },
  laboratorio:  { key: 'laboratorio',  label: 'Laboratório',  icon: '🧪', fullLabel: '🧪 Laboratório' },
  outros:       { key: 'outros',       label: 'Outros',       icon: '📌', fullLabel: '📌 Outros' },
};

const FINANCE_MONTH_NAMES_PT = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

function finRound2(val) {
  const n = Number(val);
  if (!Number.isFinite(n)) return 0;
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

function parseBrOrIsoMonthKey(input) {
  if (input == null || input === '') return '';
  if (input instanceof Date) {
    if (isNaN(input.getTime())) return '';
    return `${input.getFullYear()}-${String(input.getMonth() + 1).padStart(2, '0')}`;
  }
  if (typeof input === 'number') {
    if (!Number.isFinite(input)) return '';
    const d = new Date(input);
    if (isNaN(d.getTime())) return '';
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  }
  if (typeof input !== 'string') return '';

  const s = input.trim();
  if (!s) return '';

  // ISO / YYYY-MM-DD / YYYY-MM (com ou sem hora)
  let m = s.match(/^(\d{4})-(\d{1,2})(?:-(\d{1,2}))?(?:[T\s].*)?$/);
  if (m) {
    const year = Number(m[1]);
    const month = Number(m[2]);
    const day = m[3] ? Number(m[3]) : 1;
    if (year >= 1970 && year <= 2999 && month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}`;
    }
    return '';
  }

  // Formato brasileiro DD/MM/YYYY (com ou sem hora)
  m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s.*)?$/);
  if (m) {
    const day = Number(m[1]);
    const month = Number(m[2]);
    const year = Number(m[3]);
    if (year >= 1970 && year <= 2999 && month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}`;
    }
    return '';
  }

  // Formato YYYY/MM/DD
  m = s.match(/^(\d{4})\/(\d{1,2})\/(\d{1,2})(?:\s.*)?$/);
  if (m) {
    const year = Number(m[1]);
    const month = Number(m[2]);
    const day = Number(m[3]);
    if (year >= 1970 && year <= 2999 && month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}`;
    }
    return '';
  }

  return '';
}

function formatMonthKeyPt(monthKey) {
  if (!monthKey || typeof monthKey !== 'string') return '';
  const parts = monthKey.split('-');
  if (parts.length !== 2) return monthKey;
  const year = parts[0];
  const moIdx = Number(parts[1]) - 1;
  const label = FINANCE_MONTH_NAMES_PT[moIdx] || parts[1];
  return `${label}/${year}`;
}

function calcOrderRevenue(order, products) {
  if (!order) return 0;
  if (order._total) return Number(order._total) || 0;
  const prods = Array.isArray(products) ? products : [];
  const items = order._items && order._items.length
    ? order._items
    : [{ peptideId: order.peptideId, qty: order.qty || 1 }];
  return items.reduce((acc, it) => {
    const p = prods.find(x => x.id === it.peptideId);
    return acc + (p ? (Number(p.price) || 0) * (Number(it.qty) || 1) : 0);
  }, 0);
}

function calcOrderCogs(order, products) {
  if (!order) return 0;
  const prods = Array.isArray(products) ? products : [];
  const items = order._items && order._items.length
    ? order._items
    : [{ peptideId: order.peptideId, qty: order.qty || 1 }];
  return items.reduce((acc, it) => {
    const p = prods.find(x => x.id === it.peptideId);
    return acc + (p && p._custoVial ? (Number(p._custoVial) || 0) * (Number(it.qty) || 1) : 0);
  }, 0);
}

function calcMpFeeForOrder(order) {
  if (!order) return 0;
  const pay = JSON.stringify(order._payment || '').toLowerCase();
  if (pay.includes('pix')) return 0;
  const base = Number(order._total) || 0;
  if (pay.includes('2x') || pay.includes('parcel')) {
    return base * (1.0498 * 1.0459 - 1);
  }
  return base * 0.0498;
}

function isPixOrderPayment(order) {
  if (!order) return false;
  return JSON.stringify(order._payment || '').toLowerCase().includes('pix');
}

function calcImportCostBrl(imp) {
  if (!imp) return 0;
  return (parseFloat(imp.totalOrderUsd) || 0) * (parseFloat(imp.cambio) || 0) + (parseFloat(imp.overheadBrl) || 0);
}

function computeVanguardFinancials({
  orders = [],
  allOrders = null,
  products = [],
  stock = {},
  despesas = [],
  importHistory = [],
  allImportHistory = null,
  preorders = [],
  shippingCosts = {},
  allShippingCosts = null,
  allDespesas = null,
  freteFixoPix = 60,
  now = null,
} = {}) {
  const safeOrders = Array.isArray(orders) ? orders : [];
  const safeAllOrders = Array.isArray(allOrders) ? allOrders : safeOrders;
  const safeProducts = Array.isArray(products) ? products : [];
  const safeStock = stock && typeof stock === 'object' ? stock : {};
  const safeDespesas = Array.isArray(despesas) ? despesas : [];
  const safeAllDespesas = Array.isArray(allDespesas) ? allDespesas : safeDespesas;
  const safeImports = Array.isArray(importHistory) ? importHistory : [];
  const safeAllImports = Array.isArray(allImportHistory) ? allImportHistory : safeImports;
  const safePreorders = Array.isArray(preorders) ? preorders : [];
  const safeShip = shippingCosts && typeof shippingCosts === 'object' ? shippingCosts : {};
  const safeAllShip = allShippingCosts && typeof allShippingCosts === 'object' ? allShippingCosts : safeShip;
  const pixFreightRate = Number.isFinite(Number(freteFixoPix)) ? Number(freteFixoPix) : 60;

  // Pedidos reais (Supabase) — exclui itens de carrinho local
  const sbOrders = safeOrders.filter(o => o && o._supabase);
  const sbOrdersAll = safeAllOrders.filter(o => o && o._supabase);

  const ordsByStatus = s => sbOrders.filter(o => (o.status || 'pendente') === s);
  const revForOrds = ords => ords.reduce((a, o) => a + calcOrderRevenue(o, safeProducts), 0);
  const cogsForOrds = ords => ords.reduce((a, o) => a + calcOrderCogs(o, safeProducts), 0);
  const revByStatus = s => revForOrds(ordsByStatus(s));

  const statusList = ['pendente', 'pago', 'enviado', 'entregue', 'extraviado'];
  const byStatus = {};
  statusList.forEach(st => {
    const list = ordsByStatus(st);
    byStatus[st] = { count: list.length, revenue: revForOrds(list), orders: list };
  });

  const confirmedOrds = [...byStatus.pago.orders, ...byStatus.enviado.orders, ...byStatus.entregue.orders];
  const confirmed = byStatus.pago.revenue + byStatus.enviado.revenue + byStatus.entregue.revenue;
  const pending = byStatus.pendente.revenue;
  const totalOrds = sbOrders.length;
  const ticket = totalOrds ? Math.round((confirmed + pending) / totalOrds) : 0;

  const preorderProj = safePreorders.reduce((a, po) => {
    const p = safeProducts.find(x => x.id === po.productId);
    return a + (p ? (Number(p.price) || 0) * (Number(po.qty) || 0) : 0);
  }, 0);

  // CMV / COGS
  const cogs = cogsForOrds(confirmedOrds);
  const hasCost = cogs > 0;
  const lucroLiq = confirmed - cogs;
  const margemMedia = confirmed > 0 && hasCost ? Math.round((lucroLiq / confirmed) * 100) : null;

  // Perdas por extravio
  const extraviadoOrds = byStatus.extraviado.orders;
  const perdaExtravioRevenue = byStatus.extraviado.revenue;
  const perdaExtravioCogs = cogsForOrds(extraviadoOrds);

  // Estoque em transito (usa historico completo de importacoes nao-entregues / nao-apreendidas)
  const transitBySku = {};
  safeAllImports
    .filter(h => {
      const st = (h && h.status) || 'aguardando';
      return st !== 'entregue' && st !== 'apreendida';
    })
    .forEach(h => {
      (h.items || []).forEach(it => {
        if (!it || !it.sku) return;
        const vials = parseInt(it.vials, 10) || (parseInt(it.boxes, 10) || 0) * 10;
        const preco = parseFloat(it.precoVenda) || parseFloat(it.precoSug) || 0;
        if (!transitBySku[it.sku]) {
          transitBySku[it.sku] = { sku: it.sku, name: it.name || it.sku, vials: 0, rev: 0 };
        }
        transitBySku[it.sku].vials += vials;
        transitBySku[it.sku].rev += vials * preco;
      });
    });
  const transitList = Object.values(transitBySku).sort((a, b) => b.rev - a.rev);
  const transitTotalRev = transitList.reduce((s, t) => s + t.rev, 0);
  const transitTotalVials = transitList.reduce((s, t) => s + t.vials, 0);

  // Lucratividade por produto (pedidos confirmados)
  const prodData = {};
  confirmedOrds.forEach(o => {
    const items = o._items && o._items.length ? o._items : [{ peptideId: o.peptideId, qty: o.qty || 1 }];
    items.forEach(it => {
      const p = safeProducts.find(x => x.id === it.peptideId);
      if (!p) return;
      const qty = Number(it.qty) || 1;
      if (!prodData[p.id]) {
        prodData[p.id] = { name: p.name, rev: 0, cogs: 0, qty: 0, price: Number(p.price) || 0, custo: Number(p._custoVial) || 0 };
      }
      prodData[p.id].rev += (Number(p.price) || 0) * qty;
      prodData[p.id].cogs += (Number(p._custoVial) || 0) * qty;
      prodData[p.id].qty += qty;
    });
  });
  const prodLucList = Object.values(prodData).sort((a, b) => b.rev - a.rev);

  // Ranking por todos os status
  const allProdRev = {};
  const allProdQty = {};
  sbOrders.forEach(o => {
    const items = o._items && o._items.length ? o._items : [{ peptideId: o.peptideId, qty: o.qty || 1 }];
    items.forEach(it => {
      const p = safeProducts.find(x => x.id === it.peptideId);
      if (!p) return;
      const qty = Number(it.qty) || 1;
      allProdRev[p.name] = (allProdRev[p.name] || 0) + (Number(p.price) || 0) * qty;
      allProdQty[p.name] = (allProdQty[p.name] || 0) + qty;
    });
  });
  const allRankList = Object.entries(allProdRev).sort((a, b) => b[1] - a[1]);
  const allMaxRev = allRankList[0] ? allRankList[0][1] : 1;

  // Estoque valorizado
  const estoqueValorizado = safeProducts.reduce((a, p) => a + (Number(p._custoVial) || 0) * (safeStock[p.id] ?? 0), 0);
  const estoqueVendaTotal = safeProducts.reduce((a, p) => a + (Number(p.price) || 0) * (safeStock[p.id] ?? 0), 0);
  const estoqueLucroLatente = estoqueVendaTotal - estoqueValorizado;

  // Pre-orders
  const poTotal = safePreorders.length;
  const poConcluidas = safePreorders.filter(po => po.status === 'completed').length;
  const taxaConversao = poTotal > 0 ? Math.round((poConcluidas / poTotal) * 100) : 0;
  const poByProd = {};
  safePreorders.forEach(po => {
    const p = safeProducts.find(x => x.id === po.productId);
    if (!p) return;
    if (!poByProd[p.name]) poByProd[p.name] = { qty: 0, proj: 0 };
    poByProd[p.name].qty += Number(po.qty) || 0;
    poByProd[p.name].proj += (Number(p.price) || 0) * (Number(po.qty) || 0);
  });

  // Ultimos 7 dias (janela fixa sobre sbOrdersAll)
  const baseDate = now instanceof Date ? new Date(now.getTime()) : (typeof now === 'number' ? new Date(now) : new Date());
  const days7 = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(baseDate.getTime());
    d.setDate(d.getDate() - (6 - i));
    return d;
  });
  const trendData = days7.map(d => {
    const ds = d.toLocaleDateString('pt-BR');
    const dayOrds = sbOrdersAll.filter(o => o.createdAt && new Date(o.createdAt).toLocaleDateString('pt-BR') === ds);
    return { label: d.toLocaleDateString('pt-BR', { weekday: 'short' }), rev: revForOrds(dayOrds) };
  });
  const maxTrend = Math.max(...trendData.map(d => d.rev), 1);

  // ── DESPESAS & LOGISTICA ───────────────────────────────────────────────────
  // 1) Frete de envio (etiquetas ME + fretes manuais registrados em shippingCosts)
  const totalFreteEnvio = Object.values(safeShip).reduce((s, e) => s + (Number(e && e.cost) || 0), 0);

  // 2) Taxas Mercado Pago (confirmados)
  const totalTaxasMP = confirmedOrds.reduce((s, o) => s + calcMpFeeForOrder(o), 0);

  // 3) Frete absorvido em pedidos PIX (sem duplicar pedidos que ja tem entrada em allShippingCosts)
  const pixOrdsConfirmed = confirmedOrds.filter(isPixOrderPayment);
  const pixOrdsAbsorvidos = pixOrdsConfirmed.filter(o => !safeAllShip[o.id]);
  const totalFretePixAbsorvido = pixOrdsAbsorvidos.length * pixFreightRate;

  // 4) Despesas manuais (total + por categoria)
  const manualByCategory = {};
  Object.keys(EXPENSE_CATEGORIES_VG).forEach(k => { manualByCategory[k] = 0; });
  let totalDespManuais = 0;
  safeDespesas.forEach(d => {
    const val = parseFloat(d && d.valor) || 0;
    totalDespManuais += val;
    const rawCat = (d && d.categoria) || 'outros';
    const catKey = EXPENSE_CATEGORIES_VG[rawCat] ? rawCat : 'outros';
    manualByCategory[catKey] = (manualByCategory[catKey] || 0) + val;
  });

  // 5) Importacoes & apreensoes
  const totalImportCost = safeImports.reduce((s, h) => s + calcImportCostBrl(h), 0);
  const apreendidasList = safeImports.filter(h => h && h.status === 'apreendida');
  const perdaApreensao = apreendidasList.reduce((s, h) => s + calcImportCostBrl(h), 0);

  // ── DRE EM CASCATA ─────────────────────────────────────────────────────────
  const receitaBruta = confirmed;
  const cmvOuImport = hasCost ? cogs : totalImportCost;
  const lucroBruto = receitaBruta - cmvOuImport;
  const margemBrutaPct = receitaBruta > 0 ? (lucroBruto / receitaBruta) * 100 : 0;

  const totalLogistica = totalFreteEnvio + totalFretePixAbsorvido;
  // Apreensao so soma separado quando hasCost (pois sem hasCost o totalImportCost ja inclui apreendidas)
  const perdaApreensaoAplicada = hasCost ? perdaApreensao : 0;
  const totalPerdas = perdaExtravioCogs + perdaApreensaoAplicada;

  const totalDespesas = cmvOuImport + totalLogistica + totalTaxasMP + totalDespManuais + totalPerdas;
  const lucroOperacional = receitaBruta - totalDespesas;
  const margemOperacionalPct = receitaBruta > 0 ? (lucroOperacional / receitaBruta) * 100 : 0;

  // ── DISTRIBUICAO DE CUSTOS POR CATEGORIA ───────────────────────────────────
  const costsByCategoryMap = {
    cmv_import: cmvOuImport,
    frete_me: totalFreteEnvio,
    frete_pix: totalFretePixAbsorvido,
    taxas_mp: totalTaxasMP,
    perdas: totalPerdas,
    operacional: manualByCategory.operacional || 0,
    embalagem: manualByCategory.embalagem || 0,
    rotulos: manualByCategory.rotulos || 0,
    marketing: manualByCategory.marketing || 0,
    frete_manual: manualByCategory.frete_manual || 0,
    laboratorio: manualByCategory.laboratorio || 0,
    outros: manualByCategory.outros || 0,
  };

  const categoryDefs = [
    { key: 'cmv_import',   label: hasCost ? 'CMV (Produtos)' : 'Importações (Lotes)', icon: '🧬', color: '#ff5050' },
    { key: 'frete_me',     label: 'Frete de Envio (ME/Motoboy)', icon: '📦', color: '#ffa040' },
    { key: 'frete_pix',    label: 'Frete Absorvido (PIX)',       icon: '⚡', color: '#ffb84d' },
    { key: 'taxas_mp',     label: 'Taxas Mercado Pago',          icon: '💳', color: '#ffd166' },
    { key: 'perdas',       label: 'Perdas (Extravio/Apreensão)', icon: '⚠️', color: '#ff6b81' },
    { key: 'operacional',  label: EXPENSE_CATEGORIES_VG.operacional.label,  icon: EXPENSE_CATEGORIES_VG.operacional.icon,  color: '#64a0ff' },
    { key: 'embalagem',    label: EXPENSE_CATEGORIES_VG.embalagem.label,    icon: EXPENSE_CATEGORIES_VG.embalagem.icon,    color: '#a78bfa' },
    { key: 'rotulos',      label: EXPENSE_CATEGORIES_VG.rotulos.label,      icon: EXPENSE_CATEGORIES_VG.rotulos.icon,      color: '#2dd4bf' },
    { key: 'marketing',    label: EXPENSE_CATEGORIES_VG.marketing.label,    icon: EXPENSE_CATEGORIES_VG.marketing.icon,    color: '#f472b6' },
    { key: 'frete_manual', label: EXPENSE_CATEGORIES_VG.frete_manual.label, icon: EXPENSE_CATEGORIES_VG.frete_manual.icon, color: '#fb923c' },
    { key: 'laboratorio',  label: EXPENSE_CATEGORIES_VG.laboratorio.label,  icon: EXPENSE_CATEGORIES_VG.laboratorio.icon,  color: '#38bdf8' },
    { key: 'outros',       label: EXPENSE_CATEGORIES_VG.outros.label,       icon: EXPENSE_CATEGORIES_VG.outros.icon,       color: '#94a3b8' },
  ];

  const costsByCategory = categoryDefs
    .map(def => {
      const amount = costsByCategoryMap[def.key] || 0;
      const pct = totalDespesas > 0 ? (amount / totalDespesas) * 100 : 0;
      return { ...def, amount, pct };
    })
    .filter(item => item.amount > 0)
    .sort((a, b) => b.amount - a.amount);

  // ── SERIE MENSAL (EVOLUCAO MES A MES SOBRE TODOS OS DADOS) ─────────────────
  const monthlyAcc = {};
  const ensureMonth = mk => {
    if (!monthlyAcc[mk]) {
      monthlyAcc[mk] = {
        receita: 0,
        cogs: 0,
        freteEnvio: 0,
        fretePix: 0,
        taxasMp: 0,
        despManuais: 0,
        importCost: 0,
        perdaExtravioCogs: 0,
        perdaApreensao: 0,
      };
    }
    return monthlyAcc[mk];
  };

  const orderByIdAll = {};
  sbOrdersAll.forEach(o => { if (o && o.id != null) orderByIdAll[o.id] = o; });

  sbOrdersAll.forEach(o => {
    const mk = parseBrOrIsoMonthKey(o.createdAt);
    if (!mk) return;
    const st = o.status || 'pendente';
    const b = ensureMonth(mk);
    if (st === 'pago' || st === 'enviado' || st === 'entregue') {
      b.receita += calcOrderRevenue(o, safeProducts);
      b.cogs += calcOrderCogs(o, safeProducts);
      b.taxasMp += calcMpFeeForOrder(o);
      if (isPixOrderPayment(o) && !safeAllShip[o.id]) {
        b.fretePix += pixFreightRate;
      }
    } else if (st === 'extraviado') {
      b.perdaExtravioCogs += calcOrderCogs(o, safeProducts);
    }
  });

  Object.entries(safeAllShip).forEach(([id, entry]) => {
    if (!entry) return;
    const linked = orderByIdAll[entry.orderId || id];
    const mk = parseBrOrIsoMonthKey(entry.date || (linked && linked.createdAt));
    if (!mk) return;
    ensureMonth(mk).freteEnvio += Number(entry.cost) || 0;
  });

  safeAllDespesas.forEach(d => {
    if (!d) return;
    const mk = parseBrOrIsoMonthKey(d.data);
    if (!mk) return;
    ensureMonth(mk).despManuais += parseFloat(d.valor) || 0;
  });

  safeAllImports.forEach(h => {
    if (!h) return;
    const mk = parseBrOrIsoMonthKey(h.date);
    if (!mk) return;
    const b = ensureMonth(mk);
    const c = calcImportCostBrl(h);
    b.importCost += c;
    if (h.status === 'apreendida') {
      b.perdaApreensao += c;
    }
  });

  const monthlySeries = Object.keys(monthlyAcc)
    .sort((a, b) => a.localeCompare(b))
    .map(mk => {
      const b = monthlyAcc[mk];
      const mHasCost = b.cogs > 0;
      const mCmvOuImport = mHasCost ? b.cogs : b.importCost;
      const mPerdas = b.perdaExtravioCogs + (mHasCost ? b.perdaApreensao : 0);
      const custos = mCmvOuImport + b.freteEnvio + b.fretePix + b.taxasMp + b.despManuais + mPerdas;
      const lucro = b.receita - custos;
      return {
        monthKey: mk,
        label: formatMonthKeyPt(mk),
        receita: finRound2(b.receita),
        custos: finRound2(custos),
        lucro: finRound2(lucro),
      };
    });

  // ── FRETE REAL, MEDIAS POR PEDIDO & PRECISAO DOS CUSTOS ────────────────────
  const freteCobradoClientes = finRound2(confirmedOrds.reduce((s, o) => s + (Number(o._freight) || 0), 0));
  const freteRealPago = finRound2(totalFreteEnvio);
  const freteEstimadoPix = finRound2(totalFretePixAbsorvido);
  const freteTotalCusto = finRound2(freteRealPago + freteEstimadoPix);
  const freteAbsorvidoBolso = finRound2(Math.max(0, freteTotalCusto - freteCobradoClientes));
  const pedidosSemFreteReal = confirmedOrds.filter(o => !safeAllShip[o.id]);

  const freightStats = {
    freteCobradoClientes,
    freteRealPago,
    freteEstimadoPix,
    freteTotalCusto,
    freteAbsorvidoBolso,
    pedidosSemFreteReal,
  };

  const confirmedCount = confirmedOrds.length;
  const unitAverages = {
    confirmedCount,
    avgReceitaPorPedido: confirmedCount > 0 ? finRound2(receitaBruta / confirmedCount) : 0,
    avgCustoPorPedido: confirmedCount > 0 ? finRound2(totalDespesas / confirmedCount) : 0,
    avgLucroPorPedido: confirmedCount > 0 ? finRound2(lucroOperacional / confirmedCount) : 0,
    avgFretePorPedido: confirmedCount > 0 ? finRound2(freteTotalCusto / confirmedCount) : 0,
  };

  const missingCostProductIds = new Set();
  confirmedOrds.forEach(o => {
    const items = o._items && o._items.length ? o._items : [{ peptideId: o.peptideId, qty: o.qty || 1 }];
    items.forEach(it => {
      if (!it || !it.peptideId) return;
      const p = safeProducts.find(x => x.id === it.peptideId);
      if (!p || !(Number(p._custoVial) > 0)) {
        missingCostProductIds.add(it.peptideId);
      }
    });
  });
  const missingCostProductsCount = missingCostProductIds.size;
  const accuracy = {
    missingFreightCount: pedidosSemFreteReal.length,
    missingCostProductsCount,
    isComplete: pedidosSemFreteReal.length === 0 && missingCostProductsCount === 0,
  };

  return {
    // Escopo / pedidos
    sbOrders,
    confirmedOrds,
    extraviadoOrds,
    byStatus,
    confirmed,
    pending,
    totalOrds,
    ticket,
    preorderProj,

    // CMV & Estoque
    cogs,
    hasCost,
    lucroLiq,
    margemMedia,
    perdaExtravioRevenue,
    perdaExtravioCogs,
    transitBySku,
    transitList,
    transitTotalRev,
    transitTotalVials,
    prodLucList,
    allProdQty,
    allRankList,
    allMaxRev,
    estoqueValorizado,
    estoqueVendaTotal,
    estoqueLucroLatente,

    // Pre-orders & 7 dias
    poTotal,
    poConcluidas,
    taxaConversao,
    poByProd,
    trendData,
    maxTrend,

    // Despesas detalhadas
    freteFixoPix: pixFreightRate,
    totalFreteEnvio,
    totalTaxasMP,
    pixOrdsConfirmed,
    pixOrdsAbsorvidos,
    totalFretePixAbsorvido,
    totalDespManuais,
    manualByCategory,
    totalImportCost,
    apreendidasList,
    perdaApreensao,

    // DRE em cascata
    receitaBruta,
    cmvOuImport,
    lucroBruto,
    margemBrutaPct,
    totalLogistica,
    totalPerdas,
    totalDespesas,
    lucroOperacional,
    margemOperacionalPct,

    // Analytics
    costsByCategory,
    costsByCategoryMap,
    monthlySeries,

    // Raio-X do frete, medias unitarias e precisao
    freightStats,
    unitAverages,
    accuracy,
  };
}

function csvCellPtBr(val) {
  const s = String(val == null ? '' : val);
  if (s.includes(';') || s.includes('"') || s.includes('\n') || s.includes('\r')) {
    return '"' + s.replace(/"/g, '""') + '"';
  }
  return s;
}

function fmtCsvNumPtBr(val) {
  return finRound2(val).toFixed(2).replace('.', ',');
}

function buildVanguardFinanceCsv(summary, orders, despesas, monthLabel, products) {
  const s = summary || {};
  const period = monthLabel || 'Todos os meses';
  const lines = [];

  lines.push([csvCellPtBr('Vanguard Peptides - Relatorio Financeiro (DRE)'), csvCellPtBr(period)].join(';'));
  lines.push('');
  lines.push(['Indicador', 'Valor (R$)'].join(';'));
  lines.push([csvCellPtBr('Receita Bruta Confirmada'), fmtCsvNumPtBr(s.receitaBruta)].join(';'));
  lines.push([csvCellPtBr(s.hasCost ? '(-) CMV - Custo das Mercadorias Vendidas' : '(-) Custo de Importacoes'), fmtCsvNumPtBr(s.cmvOuImport)].join(';'));
  lines.push([csvCellPtBr('(=) Lucro Bruto'), fmtCsvNumPtBr(s.lucroBruto)].join(';'));
  lines.push([csvCellPtBr('Margem Bruta (%)'), `${finRound2(s.margemBrutaPct).toFixed(2).replace('.', ',')}%`].join(';'));
  lines.push([csvCellPtBr('(-) Frete de Envio (ME / Manual)'), fmtCsvNumPtBr(s.totalFreteEnvio)].join(';'));
  lines.push([csvCellPtBr('(-) Frete Absorvido (PIX)'), fmtCsvNumPtBr(s.totalFretePixAbsorvido)].join(';'));
  lines.push([csvCellPtBr('(-) Logistica Total'), fmtCsvNumPtBr(s.totalLogistica)].join(';'));
  lines.push([csvCellPtBr('(-) Taxas Mercado Pago'), fmtCsvNumPtBr(s.totalTaxasMP)].join(';'));
  lines.push([csvCellPtBr('(-) Despesas Manuais'), fmtCsvNumPtBr(s.totalDespManuais)].join(';'));
  lines.push([csvCellPtBr('(-) Perdas (Extravio / Apreensao)'), fmtCsvNumPtBr(s.totalPerdas)].join(';'));
  lines.push([csvCellPtBr('Total de Custos e Despesas'), fmtCsvNumPtBr(s.totalDespesas)].join(';'));
  lines.push([csvCellPtBr('(=) Lucro Liquido Operacional'), fmtCsvNumPtBr(s.lucroOperacional)].join(';'));
  lines.push([csvCellPtBr('Margem Operacional (%)'), `${finRound2(s.margemOperacionalPct).toFixed(2).replace('.', ',')}%`].join(';'));
  lines.push([csvCellPtBr('Faturamento em Aberto (Pendente)'), fmtCsvNumPtBr(s.pending)].join(';'));

  lines.push('');
  lines.push(['Pedido', 'Data', 'Cliente', 'Status', 'Pagamento', 'Valor (R$)'].join(';'));
  const scopedOrders = (Array.isArray(orders) ? orders : []).filter(o => o && o._supabase);
  scopedOrders.forEach(o => {
    const code = o._code || (o.id != null ? `#${o.id}` : '');
    const dt = o.createdAt ? String(o.createdAt).slice(0, 10) : '';
    const pay = typeof o._payment === 'string' ? o._payment : (o._payment ? JSON.stringify(o._payment) : '');
    const val = o._total ? (Number(o._total) || 0) : (Array.isArray(products) ? calcOrderRevenue(o, products) : 0);
    lines.push([
      csvCellPtBr(code),
      csvCellPtBr(dt),
      csvCellPtBr(o.buyerName || ''),
      csvCellPtBr(o.status || 'pendente'),
      csvCellPtBr(pay),
      fmtCsvNumPtBr(val),
    ].join(';'));
  });

  lines.push('');
  lines.push(['Data', 'Categoria', 'Descricao', 'Valor (R$)'].join(';'));
  const scopedDespesas = Array.isArray(despesas) ? despesas : [];
  scopedDespesas.forEach(d => {
    const catObj = EXPENSE_CATEGORIES_VG[(d && d.categoria) || 'outros'];
    const catLabel = catObj ? catObj.label : ((d && d.categoria) || 'Outros');
    lines.push([
      csvCellPtBr((d && d.data) || ''),
      csvCellPtBr(catLabel),
      csvCellPtBr((d && d.desc) || ''),
      fmtCsvNumPtBr(parseFloat(d && d.valor) || 0),
    ].join(';'));
  });

  return '\uFEFF' + lines.join('\r\n');
}

// Componente auxiliar puro-JS (render prop) para estado local da aba Financeiro sem violar Rules of Hooks
function VanguardFinanceState(props) {
  const catState = React.useState('all');
  const freightState = React.useState(() => ({
    orderId: '',
    carrier: 'Motoboy',
    cost: '',
    date: new Date().toLocaleDateString('pt-BR'),
  }));
  return props.children({
    catFilter: catState[0],
    setCatFilter: catState[1],
    freightForm: freightState[0],
    setFreightForm: freightState[1],
  });
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    EXPENSE_CATEGORIES_VG,
    FINANCE_MONTH_NAMES_PT,
    finRound2,
    parseBrOrIsoMonthKey,
    formatMonthKeyPt,
    calcOrderRevenue,
    calcOrderCogs,
    calcMpFeeForOrder,
    isPixOrderPayment,
    calcImportCostBrl,
    computeVanguardFinancials,
    buildVanguardFinanceCsv,
    VanguardFinanceState,
  };
}
