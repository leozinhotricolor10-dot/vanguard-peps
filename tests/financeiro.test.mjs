import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';

const require = createRequire(import.meta.url);
const {
  EXPENSE_CATEGORIES_VG,
  parseBrOrIsoMonthKey,
  formatMonthKeyPt,
  calcMpFeeForOrder,
  computeVanguardFinancials,
  buildVanguardFinanceCsv,
} = require('../src/core/financeiro.jsx');

const PRODUCTS = [
  { id: 'reta-10', sku: 'RT10', name: 'Retatrutide 10mg', price: 1000, _custoVial: 300 },
  { id: 'bpc-10', sku: 'BC10', name: 'BPC-157 10mg', price: 500, _custoVial: 150 },
];

const PRODUCTS_NO_COST = [
  { id: 'reta-10', sku: 'RT10', name: 'Retatrutide 10mg', price: 1000 },
  { id: 'bpc-10', sku: 'BC10', name: 'BPC-157 10mg', price: 500 },
];

test('EXPENSE_CATEGORIES_VG defines all 7 Brazilian categories with labels including rotulos', () => {
  const keys = Object.keys(EXPENSE_CATEGORIES_VG);
  assert.deepEqual(keys, [
    'operacional',
    'embalagem',
    'rotulos',
    'marketing',
    'frete_manual',
    'laboratorio',
    'outros',
  ]);
  assert.equal(EXPENSE_CATEGORIES_VG.rotulos.label, 'Rótulos');
  assert.equal(EXPENSE_CATEGORIES_VG.rotulos.icon, '🏷️');
  assert.equal(EXPENSE_CATEGORIES_VG.rotulos.fullLabel, '🏷️ Rótulos');
  for (const k of keys) {
    assert.ok(EXPENSE_CATEGORIES_VG[k].label.length > 0);
    assert.ok(EXPENSE_CATEGORIES_VG[k].fullLabel.includes(EXPENSE_CATEGORIES_VG[k].label));
  }
});

test('parseBrOrIsoMonthKey handles ISO, YYYY-MM-DD, DD/MM/YYYY, timestamps and invalid inputs safely', () => {
  assert.equal(parseBrOrIsoMonthKey('2026-12-03T14:22:00Z'), '2026-12');
  assert.equal(parseBrOrIsoMonthKey('2026-11-05'), '2026-11');
  assert.equal(parseBrOrIsoMonthKey('2026-09'), '2026-09');
  assert.equal(parseBrOrIsoMonthKey('03/12/2026'), '2026-12');
  assert.equal(parseBrOrIsoMonthKey('5/1/2026 09:30'), '2026-01');
  assert.equal(parseBrOrIsoMonthKey('2026/08/19'), '2026-08');
  assert.equal(parseBrOrIsoMonthKey(new Date(2026, 6, 15)), '2026-07');
  assert.equal(parseBrOrIsoMonthKey(Date.UTC(2026, 4, 15, 12, 0, 0)), '2026-05');
  assert.equal(parseBrOrIsoMonthKey(''), '');
  assert.equal(parseBrOrIsoMonthKey(null), '');
  assert.equal(parseBrOrIsoMonthKey('invalido'), '');
  assert.equal(parseBrOrIsoMonthKey('31/13/2026'), '');
  assert.equal(parseBrOrIsoMonthKey('2026-13-01'), '');

  assert.equal(formatMonthKeyPt('2026-12'), 'Dez/2026');
  assert.equal(formatMonthKeyPt('2026-01'), 'Jan/2026');
});

test('DRE cascade math with _custoVial computes gross profit, net profit, margins, and excludes cart items', () => {
  const orders = [
    // Cart item (not _supabase) must be ignored
    { id: 'cart-1', peptideId: 'reta-10', qty: 5, status: 'pago', _total: 5000, _payment: 'pix' },
    // Confirmed PIX order without ME label -> absorbs R$60
    {
      id: 'ord-1',
      _supabase: true,
      _code: 'VG-1001',
      buyerName: 'Lucas Silva',
      status: 'pago',
      _total: 2000,
      _payment: 'pix',
      createdAt: '2026-12-03T12:00:00Z',
      _items: [{ peptideId: 'reta-10', qty: 2 }],
    },
    // Confirmed card (1x) order -> MP fee 4.98% = 49.80
    {
      id: 'ord-2',
      _supabase: true,
      _code: 'VG-1002',
      buyerName: 'Ana Costa',
      status: 'entregue',
      _total: 1000,
      _payment: 'cartao_1x',
      createdAt: '2026-12-05T15:00:00Z',
      _items: [{ peptideId: 'bpc-10', qty: 2 }],
    },
    // Pending order -> not in confirmed revenue
    {
      id: 'ord-3',
      _supabase: true,
      _code: 'VG-1003',
      buyerName: 'Bruno',
      status: 'pendente',
      _total: 500,
      _payment: 'pix',
      createdAt: '2026-12-06T10:00:00Z',
      _items: [{ peptideId: 'bpc-10', qty: 1 }],
    },
  ];

  const despesas = [
    { id: 1, desc: '[PackBR] Caixas termicas', valor: 120, categoria: 'embalagem', data: '04/12/2026' },
    { id: 2, desc: 'Anuncio Instagram', valor: 80, categoria: 'marketing', data: '05/12/2026' },
  ];

  const shippingCosts = {
    'ord-2': { cost: 35, carrier: 'SEDEX', orderId: 'ord-2', date: '05/12/2026' },
  };

  const stock = { 'reta-10': 10, 'bpc-10': 4 };

  const fin = computeVanguardFinancials({
    orders,
    products: PRODUCTS,
    stock,
    despesas,
    shippingCosts,
    preorders: [
      { id: 'po-1', productId: 'reta-10', qty: 2, status: 'completed' },
      { id: 'po-2', productId: 'bpc-10', qty: 1, status: 'pending' },
    ],
  });

  // Confirmed revenue = 2000 + 1000 = 3000; Pending = 500
  assert.equal(fin.receitaBruta, 3000);
  assert.equal(fin.confirmed, 3000);
  assert.equal(fin.pending, 500);
  assert.equal(fin.totalOrds, 3);
  assert.equal(fin.ticket, Math.round(3500 / 3));

  // COGS = 2*300 + 2*150 = 900
  assert.equal(fin.hasCost, true);
  assert.equal(fin.cogs, 900);
  assert.equal(fin.cmvOuImport, 900);
  assert.equal(fin.lucroBruto, 2100);
  assert.equal(fin.margemBrutaPct, 70);

  // Logistics: ME(35) + PIX absorbed(60) = 95
  assert.equal(fin.totalFreteEnvio, 35);
  assert.equal(fin.totalFretePixAbsorvido, 60);
  assert.equal(fin.totalLogistica, 95);

  // MP Fee: 1000 * 0.0498 = 49.80
  assert.ok(Math.abs(fin.totalTaxasMP - 49.8) < 0.001);

  // Manual expenses: 120 + 80 = 200
  assert.equal(fin.totalDespManuais, 200);
  assert.equal(fin.totalPerdas, 0);

  // Total expenses = 900 + 95 + 49.8 + 200 = 1244.8
  assert.ok(Math.abs(fin.totalDespesas - 1244.8) < 0.001);
  // Net operating profit = 3000 - 1244.8 = 1755.2
  assert.ok(Math.abs(fin.lucroOperacional - 1755.2) < 0.001);
  assert.ok(Math.abs(fin.margemOperacionalPct - (1755.2 / 3000) * 100) < 0.001);

  // Inventory valuation: reta (10*1000=10000, cost 3000) + bpc (4*500=2000, cost 600)
  assert.equal(fin.estoqueVendaTotal, 12000);
  assert.equal(fin.estoqueValorizado, 3600);
  assert.equal(fin.estoqueLucroLatente, 8400);

  // Preorders
  assert.equal(fin.preorderProj, 2500);
  assert.equal(fin.taxaConversao, 50);
});

test('DRE cascade without _custoVial falls back to totalImportCost without double-counting apreendida', () => {
  const orders = [
    {
      id: 'ord-1',
      _supabase: true,
      status: 'pago',
      _total: 4000,
      _payment: 'cartao_2x', // parcelado: 1.0498 * 1.0459 - 1
      createdAt: '2026-12-10T10:00:00Z',
      _items: [{ peptideId: 'reta-10', qty: 4 }],
    },
  ];

  const importHistory = [
    // Normal delivered batch: 200 USD * 5.0 + 300 BRL = 1300
    { id: 'imp-1', date: '02/12/2026', status: 'entregue', totalOrderUsd: 200, cambio: 5, overheadBrl: 300, items: [] },
    // Seized batch: 100 USD * 5.0 + 100 BRL = 600
    { id: 'imp-2', date: '08/12/2026', status: 'apreendida', totalOrderUsd: 100, cambio: 5, overheadBrl: 100, items: [] },
    // In-transit batch: 100 USD * 5.0 + 0 = 500
    {
      id: 'imp-3',
      date: '12/12/2026',
      status: 'em_transito',
      totalOrderUsd: 100,
      cambio: 5,
      overheadBrl: 0,
      items: [{ sku: 'RT10', name: 'Retatrutide 10mg', boxes: 2, precoVenda: 1000 }],
    },
  ];

  const fin = computeVanguardFinancials({
    orders,
    products: PRODUCTS_NO_COST,
    importHistory,
  });

  assert.equal(fin.hasCost, false);
  assert.equal(fin.totalImportCost, 2400); // 1300 + 600 + 500
  assert.equal(fin.cmvOuImport, 2400);
  assert.equal(fin.perdaApreensao, 600);
  // Since !hasCost, apreendida is ALREADY inside totalImportCost -> totalPerdas MUST be 0 (no double count!)
  assert.equal(fin.totalPerdas, 0);
  assert.equal(fin.lucroBruto, 1600);

  const expectedMpFee = calcMpFeeForOrder(orders[0]);
  assert.ok(Math.abs(fin.totalTaxasMP - expectedMpFee) < 0.001);
  assert.ok(Math.abs(fin.totalDespesas - (2400 + expectedMpFee)) < 0.001);

  // Transit stock excludes entregue & apreendida -> only imp-3 (2 boxes = 20 vials * 1000 = 20000)
  assert.equal(fin.transitTotalVials, 20);
  assert.equal(fin.transitTotalRev, 20000);
});

test('PIX absorbed freight does not duplicate when shippingCosts has ME label or manual motoboy entry', () => {
  const orders = [
    { id: 'pix-me', _supabase: true, status: 'enviado', _total: 1000, _payment: 'pix', createdAt: '2026-12-01T10:00:00Z' },
    { id: 'pix-moto', _supabase: true, status: 'entregue', _total: 1000, _payment: 'PIX', createdAt: '2026-12-02T10:00:00Z' },
    { id: 'pix-sem-reg', _supabase: true, status: 'pago', _total: 1000, _payment: 'pix', createdAt: '2026-12-03T10:00:00Z' },
    { id: 'pix-next-month-label', _supabase: true, status: 'pago', _total: 1000, _payment: 'pix', createdAt: '2026-12-31T22:00:00Z' },
  ];

  // Scoped month shipping costs (Dec)
  const scopedShip = {
    'pix-me': { cost: 28.5, carrier: 'PAC', date: '01/12/2026' },
    'pix-moto': { cost: 45, carrier: 'Motoboy', date: '02/12/2026' },
  };
  // Full shipping costs (includes label created Jan 1 for Dec 31 order)
  const allShip = {
    ...scopedShip,
    'pix-next-month-label': { cost: 32, carrier: 'SEDEX', date: '01/01/2027' },
  };

  const fin = computeVanguardFinancials({
    orders,
    products: PRODUCTS,
    shippingCosts: scopedShip,
    allShippingCosts: allShip,
    freteFixoPix: 60,
  });

  // Only pix-sem-reg absorbs R$60; pix-me, pix-moto, and pix-next-month-label are already in allShippingCosts
  assert.equal(fin.pixOrdsConfirmed.length, 4);
  assert.equal(fin.pixOrdsAbsorvidos.length, 1);
  assert.equal(fin.totalFretePixAbsorvido, 60);
  assert.equal(fin.totalFreteEnvio, 73.5);
  assert.equal(fin.totalLogistica, 133.5);
});

test('Seizure (apreendida) and loss (extraviado) are accounted cleanly when hasCost is true without double-counting', () => {
  const orders = [
    {
      id: 'ord-ok',
      _supabase: true,
      status: 'entregue',
      _total: 2000,
      _payment: 'pix',
      createdAt: '2026-12-05T10:00:00Z',
      _items: [{ peptideId: 'reta-10', qty: 2 }], // cogs = 600
    },
    {
      id: 'ord-lost',
      _supabase: true,
      status: 'extraviado',
      _total: 1000,
      _payment: 'pix',
      createdAt: '2026-12-06T10:00:00Z',
      _items: [{ peptideId: 'reta-10', qty: 1 }], // lost cogs = 300, lost rev = 1000
    },
  ];

  const importHistory = [
    { id: 'imp-ok', date: '01/12/2026', status: 'entregue', totalOrderUsd: 500, cambio: 5, overheadBrl: 200 },
    { id: 'imp-seized', date: '07/12/2026', status: 'apreendida', totalOrderUsd: 100, cambio: 5, overheadBrl: 150 }, // 650
  ];

  const fin = computeVanguardFinancials({
    orders,
    products: PRODUCTS,
    importHistory,
    shippingCosts: { 'ord-ok': { cost: 40, carrier: 'SEDEX', date: '05/12/2026' } },
  });

  assert.equal(fin.hasCost, true);
  assert.equal(fin.receitaBruta, 2000); // extraviado is NOT in confirmed revenue
  assert.equal(fin.perdaExtravioRevenue, 1000);
  assert.equal(fin.perdaExtravioCogs, 300);
  assert.equal(fin.perdaApreensao, 650);
  assert.equal(fin.totalPerdas, 950); // 300 + 650
  // Total expenses = CMV(600) + ME(40) + PIX(0) + MP(0) + Manual(0) + Perdas(950) = 1590
  assert.equal(fin.totalDespesas, 1590);
  assert.equal(fin.lucroOperacional, 410);
});

test('monthlySeries aggregates across ISO and DD/MM/YYYY dates sorted ascending', () => {
  const allOrders = [
    {
      id: 'nov-1',
      _supabase: true,
      status: 'entregue',
      _total: 1000,
      _payment: 'pix',
      createdAt: '2026-11-10T10:00:00Z',
      _items: [{ peptideId: 'reta-10', qty: 1 }], // cogs = 300
    },
    {
      id: 'dez-1',
      _supabase: true,
      status: 'pago',
      _total: 2000,
      _payment: 'pix',
      createdAt: '2026-12-03T15:00:00Z',
      _items: [{ peptideId: 'reta-10', qty: 2 }], // cogs = 600
    },
  ];

  const allDespesas = [
    { id: 1, desc: 'Embalagem Nov', valor: 100, categoria: 'embalagem', data: '12/11/2026' },
    { id: 2, desc: 'Lab Dez', valor: 250, categoria: 'laboratorio', data: '04/12/2026' },
  ];

  const allShippingCosts = {
    'nov-1': { cost: 30, carrier: 'PAC', date: '11/11/2026' },
    // dez-1 has no shipping cost -> R$60 PIX absorbed
  };

  const allImportHistory = [
    // Oct batch with no orders in Oct -> costs = 1000, receita = 0, lucro = -1000
    { id: 'imp-oct', date: '15/10/2026', status: 'entregue', totalOrderUsd: 200, cambio: 5, overheadBrl: 0 },
  ];

  // Scope passed is only December, but monthlySeries uses all*
  const fin = computeVanguardFinancials({
    orders: [allOrders[1]],
    allOrders,
    products: PRODUCTS,
    despesas: [allDespesas[1]],
    allDespesas,
    shippingCosts: {},
    allShippingCosts,
    importHistory: [],
    allImportHistory,
  });

  assert.equal(fin.monthlySeries.length, 3);
  assert.deepEqual(fin.monthlySeries.map(m => m.monthKey), ['2026-10', '2026-11', '2026-12']);
  assert.deepEqual(fin.monthlySeries.map(m => m.label), ['Out/2026', 'Nov/2026', 'Dez/2026']);

  // Oct: receita 0, custos 1000, lucro -1000
  assert.equal(fin.monthlySeries[0].receita, 0);
  assert.equal(fin.monthlySeries[0].custos, 1000);
  assert.equal(fin.monthlySeries[0].lucro, -1000);

  // Nov: receita 1000, custos = cogs(300) + ship(30) + desp(100) = 430, lucro = 570
  assert.equal(fin.monthlySeries[1].receita, 1000);
  assert.equal(fin.monthlySeries[1].custos, 430);
  assert.equal(fin.monthlySeries[1].lucro, 570);

  // Dez: receita 2000, custos = cogs(600) + pix(60) + desp(250) = 910, lucro = 1090
  assert.equal(fin.monthlySeries[2].receita, 2000);
  assert.equal(fin.monthlySeries[2].custos, 910);
  assert.equal(fin.monthlySeries[2].lucro, 1090);
});

test('costsByCategory reconciles 100% with totalDespesas and handles unknown manual categories', () => {
  const orders = [
    {
      id: 'ord-c',
      _supabase: true,
      status: 'pago',
      _total: 1000,
      _payment: 'pix',
      createdAt: '2026-12-01T10:00:00Z',
      _items: [{ peptideId: 'reta-10', qty: 1 }], // cogs = 300
    },
  ];
  const despesas = [
    { id: 1, desc: 'Motoboy extra', valor: 50, categoria: 'frete_manual', data: '02/12/2026' },
    { id: 2, desc: 'Teste HPLC', valor: 400, categoria: 'laboratorio', data: '03/12/2026' },
    { id: 3, desc: 'Misc', valor: 25, categoria: 'desconhecida', data: '04/12/2026' },
  ];

  const fin = computeVanguardFinancials({ orders, products: PRODUCTS, despesas });

  assert.equal(fin.costsByCategoryMap.cmv_import, 300);
  assert.equal(fin.costsByCategoryMap.frete_pix, 60);
  assert.equal(fin.costsByCategoryMap.frete_manual, 50);
  assert.equal(fin.costsByCategoryMap.laboratorio, 400);
  assert.equal(fin.costsByCategoryMap.outros, 25);

  // Sorted descending by amount: laboratorio (400), cmv_import (300), frete_pix (60), frete_manual (50), outros (25)
  assert.deepEqual(
    fin.costsByCategory.map(c => c.key),
    ['laboratorio', 'cmv_import', 'frete_pix', 'frete_manual', 'outros']
  );

  const sumAmounts = fin.costsByCategory.reduce((s, c) => s + c.amount, 0);
  assert.equal(sumAmounts, fin.totalDespesas);
  const sumPct = fin.costsByCategory.reduce((s, c) => s + c.pct, 0);
  assert.ok(Math.abs(sumPct - 100) < 0.001);
});

test('buildVanguardFinanceCsv outputs UTF-8 BOM, RFC-4180 semicolon escaping, DRE totals, orders and expenses', () => {
  const orders = [
    {
      id: 'ord-csv',
      _supabase: true,
      _code: 'VG-999',
      buyerName: 'Clinica "Alpha"; SP',
      status: 'pago',
      _total: 1500.5,
      _payment: 'pix',
      createdAt: '2026-12-03T10:00:00Z',
      _items: [{ peptideId: 'reta-10', qty: 1 }],
    },
    // Cart item must not appear in CSV orders
    { id: 'cart-x', buyerName: 'Carrinho', _total: 999 },
  ];
  const despesas = [
    { id: 1, desc: '[Fornecedor "A"; Ltda] Caixas', valor: 99.9, categoria: 'embalagem', data: '03/12/2026' },
  ];

  const summary = computeVanguardFinancials({ orders, products: PRODUCTS, despesas });
  const csv = buildVanguardFinanceCsv(summary, orders, despesas, 'Dez/2026');

  // UTF-8 BOM for Excel PT-BR
  assert.equal(csv.charCodeAt(0), 0xfeff);
  assert.ok(csv.includes('Vanguard Peptides - Relatorio Financeiro (DRE);Dez/2026'));
  assert.ok(csv.includes('Receita Bruta Confirmada;1500,50'));
  assert.ok(csv.includes('(=) Lucro Bruto;1200,50'));
  assert.ok(csv.includes('(=) Lucro Liquido Operacional;1040,60'));
  // Escaping of semicolons and double quotes
  assert.ok(csv.includes('"Clinica ""Alpha""; SP"'));
  assert.ok(csv.includes('"[Fornecedor ""A""; Ltda] Caixas"'));
  assert.ok(csv.includes('VG-999;2026-12-03;'));
  assert.ok(!csv.includes('Carrinho'));
});

test('rotulos expense category reconciles in costsByCategory and exports in CSV', () => {
  const orders = [
    {
      id: 'ord-rot',
      _supabase: true,
      _code: 'VG-500',
      buyerName: 'Clinica Beta',
      status: 'pago',
      _total: 1000,
      _payment: 'pix',
      createdAt: '2026-12-10T10:00:00Z',
      _items: [{ peptideId: 'reta-10', qty: 1 }],
    },
  ];
  const despesas = [
    { id: 10, desc: 'Adesivos termicos 1000un', valor: 145.5, categoria: 'rotulos', data: '10/12/2026' },
  ];
  const shippingCosts = {
    'ord-rot': { cost: 30, carrier: 'Motoboy', orderId: 'ord-rot', date: '10/12/2026', manual: true },
  };

  const fin = computeVanguardFinancials({ orders, products: PRODUCTS, despesas, shippingCosts });

  assert.equal(fin.manualByCategory.rotulos, 145.5);
  assert.equal(fin.costsByCategoryMap.rotulos, 145.5);
  const rotEntry = fin.costsByCategory.find(c => c.key === 'rotulos');
  assert.ok(rotEntry);
  assert.equal(rotEntry.label, 'Rótulos');
  assert.equal(rotEntry.icon, '🏷️');
  assert.equal(rotEntry.amount, 145.5);

  const sumAmounts = fin.costsByCategory.reduce((s, c) => s + c.amount, 0);
  assert.ok(Math.abs(sumAmounts - fin.totalDespesas) < 0.001);

  const csv = buildVanguardFinanceCsv(fin, orders, despesas, 'Dez/2026');
  assert.ok(csv.includes('10/12/2026;Rótulos;Adesivos termicos 1000un;145,50'));
});

test('freightStats computes charged, real paid, estimated PIX, out-of-pocket absorbed, and missing list', () => {
  const orders = [
    // PIX order with real freight recorded (charged 0, real 38)
    {
      id: 'o-pix-real',
      _supabase: true,
      status: 'enviado',
      _total: 1000,
      _freight: 0,
      _payment: 'pix',
      createdAt: '2026-12-01T10:00:00Z',
      _items: [{ peptideId: 'reta-10', qty: 1 }],
    },
    // PIX order without real freight (charged 0, estimated PIX 60)
    {
      id: 'o-pix-missing',
      _supabase: true,
      status: 'pago',
      _total: 1000,
      _freight: 0,
      _payment: 'pix',
      createdAt: '2026-12-02T10:00:00Z',
      _items: [{ peptideId: 'reta-10', qty: 1 }],
    },
    // Card order charging R$50 freight with real freight R$32
    {
      id: 'o-card-real',
      _supabase: true,
      status: 'entregue',
      _total: 550,
      _freight: 50,
      _payment: 'cartao_1x',
      createdAt: '2026-12-03T10:00:00Z',
      _items: [{ peptideId: 'bpc-10', qty: 1 }],
    },
    // Pending order must not affect freightStats
    {
      id: 'o-pend',
      _supabase: true,
      status: 'pendente',
      _total: 560,
      _freight: 60,
      _payment: 'cartao_1x',
      createdAt: '2026-12-04T10:00:00Z',
      _items: [{ peptideId: 'bpc-10', qty: 1 }],
    },
  ];
  const shippingCosts = {
    'o-pix-real': { cost: 38, carrier: 'Motoboy', orderId: 'o-pix-real', date: '01/12/2026' },
    'o-card-real': { cost: 32, carrier: 'SEDEX', orderId: 'o-card-real', date: '03/12/2026' },
  };

  const fin = computeVanguardFinancials({ orders, products: PRODUCTS, shippingCosts, freteFixoPix: 60 });

  assert.equal(fin.freightStats.freteCobradoClientes, 50);
  assert.equal(fin.freightStats.freteRealPago, 70);
  assert.equal(fin.freightStats.freteEstimadoPix, 60);
  assert.equal(fin.freightStats.freteTotalCusto, 130);
  assert.equal(fin.freightStats.freteAbsorvidoBolso, 80); // max(0, 130 - 50)
  assert.deepEqual(fin.freightStats.pedidosSemFreteReal.map(o => o.id), ['o-pix-missing']);

  // When customer freight charged exceeds total freight cost, absorbed is clamped to 0
  const finProfitShip = computeVanguardFinancials({
    orders: [orders[2]],
    products: PRODUCTS,
    shippingCosts: { 'o-card-real': { cost: 32, carrier: 'SEDEX' } },
  });
  assert.equal(finProfitShip.freightStats.freteCobradoClientes, 50);
  assert.equal(finProfitShip.freightStats.freteTotalCusto, 32);
  assert.equal(finProfitShip.freightStats.freteAbsorvidoBolso, 0);
});

test('unitAverages returns zeros when confirmedCount is 0 and exact averages when orders exist', () => {
  const emptyFin = computeVanguardFinancials({ orders: [], products: PRODUCTS });
  assert.deepEqual(emptyFin.unitAverages, {
    confirmedCount: 0,
    avgReceitaPorPedido: 0,
    avgCustoPorPedido: 0,
    avgLucroPorPedido: 0,
    avgFretePorPedido: 0,
  });

  const orders = [
    {
      id: 'u-1',
      _supabase: true,
      status: 'pago',
      _total: 1000,
      _payment: 'pix',
      createdAt: '2026-12-01T10:00:00Z',
      _items: [{ peptideId: 'reta-10', qty: 1 }], // cogs 300
    },
    {
      id: 'u-2',
      _supabase: true,
      status: 'entregue',
      _total: 500,
      _payment: 'pix',
      createdAt: '2026-12-02T10:00:00Z',
      _items: [{ peptideId: 'bpc-10', qty: 1 }], // cogs 150
    },
  ];
  const shippingCosts = {
    'u-1': { cost: 40, carrier: 'Motoboy' },
    'u-2': { cost: 20, carrier: 'Motoboy' },
  };
  const despesas = [{ id: 1, desc: 'Caixas', valor: 90, categoria: 'embalagem', data: '02/12/2026' }];

  // receita = 1500, cogs = 450, frete = 60, desp = 90 -> totalDespesas = 600, lucro = 900
  const fin = computeVanguardFinancials({ orders, products: PRODUCTS, shippingCosts, despesas });
  assert.deepEqual(fin.unitAverages, {
    confirmedCount: 2,
    avgReceitaPorPedido: 750,
    avgCustoPorPedido: 300,
    avgLucroPorPedido: 450,
    avgFretePorPedido: 30,
  });
});

test('accuracy flags missing freight and distinct products without _custoVial, and reports isComplete when filled', () => {
  const mixedProducts = [
    { id: 'reta-10', name: 'Retatrutide 10mg', price: 1000, _custoVial: 300 },
    { id: 'bpc-10', name: 'BPC-157 10mg', price: 500, _custoVial: 0 },
    { id: 'ghk-50', name: 'GHK-Cu 50mg', price: 400 },
  ];
  const orders = [
    {
      id: 'acc-1',
      _supabase: true,
      status: 'pago',
      _total: 1500,
      _payment: 'pix',
      createdAt: '2026-12-01T10:00:00Z',
      _items: [{ peptideId: 'reta-10', qty: 1 }, { peptideId: 'bpc-10', qty: 1 }],
    },
    {
      id: 'acc-2',
      _supabase: true,
      status: 'enviado',
      _total: 900,
      _payment: 'pix',
      createdAt: '2026-12-02T10:00:00Z',
      // bpc-10 repeated -> must count only once; ghk-50 also missing cost -> total 2 distinct products
      _items: [{ peptideId: 'bpc-10', qty: 1 }, { peptideId: 'ghk-50', qty: 1 }],
    },
  ];

  const incomplete = computeVanguardFinancials({
    orders,
    products: mixedProducts,
    shippingCosts: { 'acc-1': { cost: 35, carrier: 'SEDEX' } },
  });
  assert.deepEqual(incomplete.accuracy, {
    missingFreightCount: 1,
    missingCostProductsCount: 2,
    isComplete: false,
  });

  const complete = computeVanguardFinancials({
    orders: [orders[0]],
    products: [
      { id: 'reta-10', name: 'Retatrutide 10mg', price: 1000, _custoVial: 300 },
      { id: 'bpc-10', name: 'BPC-157 10mg', price: 500, _custoVial: 150 },
    ],
    shippingCosts: { 'acc-1': { cost: 35, carrier: 'SEDEX' } },
  });
  assert.deepEqual(complete.accuracy, {
    missingFreightCount: 0,
    missingCostProductsCount: 0,
    isComplete: true,
  });
});
