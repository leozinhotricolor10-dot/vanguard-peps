// @fragmento do App() — render admin: aba FINANCEIRO (P&L, importações, despesas). Antes: 06-avisos.part.jsx | depois: 08-importacao.part.jsx. Não é JS válido sozinho: tools/montar.js junta na ordem de src/manifest.json (esta linha é descartada).
            {/* TAB: FINANCEIRO */}
            {adminTab==="financeiro" && (
              <VanguardFinanceState>
                {({ catFilter, setCatFilter, freightForm, setFreightForm }) => {
                  const fmt = v => `${hideBal ? 'R$ ••••••' : 'R$ ' + (Number(v) || 0).toLocaleString('pt-BR')}`;
                  const fmt2 = v => `${hideBal ? 'R$ ••••••' : 'R$ ' + (Number(v) || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
                  const fmtSigned2 = (v, forcePlus) => {
                    if (hideBal) return 'R$ ••••••';
                    const n = Number(v) || 0;
                    const abs = Math.abs(n).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
                    if (n < 0) return `-R$ ${abs}`;
                    if (forcePlus && n > 0) return `+R$ ${abs}`;
                    return `R$ ${abs}`;
                  };

                  const fin = computeVanguardFinancials({
                    orders: amOrders,
                    allOrders: orders,
                    products,
                    stock,
                    despesas: amDespesas,
                    allDespesas: despesas,
                    importHistory: amImportHistory,
                    allImportHistory: importHistory,
                    preorders: amPreorders,
                    shippingCosts: amShippingCosts,
                    allShippingCosts: shippingCosts,
                    freteFixoPix: 60,
                  });

                  const {
                    confirmedOrds,
                    extraviadoOrds,
                    byStatus,
                    confirmed,
                    pending,
                    totalOrds,
                    ticket,
                    preorderProj,
                    cogs,
                    hasCost,
                    perdaExtravioRevenue,
                    perdaExtravioCogs,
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
                    poTotal,
                    poConcluidas,
                    taxaConversao,
                    poByProd,
                    trendData,
                    maxTrend,
                    freteFixoPix,
                    totalFreteEnvio,
                    totalTaxasMP,
                    pixOrdsConfirmed,
                    pixOrdsAbsorvidos,
                    totalFretePixAbsorvido,
                    totalDespManuais,
                    totalImportCost,
                    apreendidasList,
                    perdaApreensao,
                    receitaBruta,
                    cmvOuImport,
                    lucroBruto,
                    margemBrutaPct,
                    totalLogistica,
                    totalPerdas,
                    totalDespesas,
                    lucroOperacional,
                    margemOperacionalPct,
                    costsByCategory,
                    monthlySeries,
                  } = fin;

                  // Fallbacks defensivos para o contrato de metricas de precisao/frete/medias
                  const freightStats = fin.freightStats || (() => {
                    const freteCobradoClientes = confirmedOrds.reduce((s, o) => s + (Number(o._freight) || 0), 0);
                    const freteRealPago = totalFreteEnvio;
                    const freteEstimadoPix = totalFretePixAbsorvido;
                    const freteTotalCusto = Math.round((freteRealPago + freteEstimadoPix) * 100) / 100;
                    const freteAbsorvidoBolso = Math.round(Math.max(0, freteTotalCusto - freteCobradoClientes) * 100) / 100;
                    const pedidosSemFreteReal = confirmedOrds.filter(o => !shippingCosts[o.id]);
                    return {
                      freteCobradoClientes,
                      freteRealPago,
                      freteEstimadoPix,
                      freteTotalCusto,
                      freteAbsorvidoBolso,
                      pedidosSemFreteReal,
                    };
                  })();

                  const unitAverages = fin.unitAverages || (() => {
                    const confirmedCount = confirmedOrds.length;
                    if (!confirmedCount) {
                      return {
                        confirmedCount: 0,
                        avgReceitaPorPedido: 0,
                        avgCustoPorPedido: 0,
                        avgLucroPorPedido: 0,
                        avgFretePorPedido: 0,
                      };
                    }
                    return {
                      confirmedCount,
                      avgReceitaPorPedido: receitaBruta / confirmedCount,
                      avgCustoPorPedido: totalDespesas / confirmedCount,
                      avgLucroPorPedido: lucroOperacional / confirmedCount,
                      avgFretePorPedido: totalLogistica / confirmedCount,
                    };
                  })();

                  const accuracy = fin.accuracy || (() => {
                    const missingFreightCount = (freightStats.pedidosSemFreteReal || []).length;
                    const missingProds = new Set();
                    confirmedOrds.forEach(o => {
                      const items = o._items && o._items.length ? o._items : [{ peptideId: o.peptideId, qty: o.qty || 1 }];
                      items.forEach(it => {
                        const p = products.find(x => x.id === it.peptideId);
                        if (p && !(Number(p._custoVial) > 0)) missingProds.add(p.id);
                      });
                    });
                    const missingCostProductsCount = missingProds.size;
                    return {
                      missingFreightCount,
                      missingCostProductsCount,
                      isComplete: missingFreightCount === 0 && missingCostProductsCount === 0,
                    };
                  })();

                  const expenseCatsMap = EXPENSE_CATEGORIES_VG.rotulos
                    ? EXPENSE_CATEGORIES_VG
                    : {
                        operacional: EXPENSE_CATEGORIES_VG.operacional,
                        embalagem: EXPENSE_CATEGORIES_VG.embalagem,
                        rotulos: { key: 'rotulos', label: 'Rótulos', icon: '🏷️', fullLabel: '🏷️ Rótulos' },
                        marketing: EXPENSE_CATEGORIES_VG.marketing,
                        frete_manual: EXPENSE_CATEGORIES_VG.frete_manual,
                        laboratorio: EXPENSE_CATEGORIES_VG.laboratorio,
                        outros: EXPENSE_CATEGORIES_VG.outros,
                      };

                  const expensePresets = [
                    { key: 'embalagem', label: '📦 Caixas', desc: 'Caixas e embalagem' },
                    { key: 'rotulos', label: '🏷️ Rótulos', desc: 'Rótulos e adesivos' },
                    { key: 'frete_manual', label: '🏍️ Motoboy', desc: 'Motoboy / Frete avulso' },
                    { key: 'laboratorio', label: '🧪 Insumos', desc: 'Insumos laboratoriais' },
                    { key: 'marketing', label: '📣 Marketing', desc: 'Anúncios e marketing' },
                    { key: 'operacional', label: '⚙️ Outro', desc: '' },
                  ];

                  const periodLabel = adminMonthKey ? adminMonthLabel(adminMonthKey) : 'Todos os meses';

                  function scrollToSection(id) {
                    const el = document.getElementById(id);
                    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }

                  function openQuickExpenseOrScroll() {
                    if (typeof setQuickExpenseOpen === 'function') {
                      setQuickExpenseOpen(true);
                    } else {
                      scrollToSection('vgf-despesas-sec');
                      setTimeout(() => {
                        const inp = document.getElementById('vgf-exp-val');
                        if (inp) inp.focus();
                      }, 250);
                    }
                  }

                  function exportarDreCsv() {
                    const csv = buildVanguardFinanceCsv(fin, amOrders, amDespesas, periodLabel, products);
                    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `vanguard-dre-${adminMonthKey || 'todos'}.csv`;
                    document.body.appendChild(a);
                    a.click();
                    a.remove();
                    setTimeout(() => URL.revokeObjectURL(url), 1000);
                    showToast('DRE exportado em CSV ✓', 'success');
                  }

                  // Despesas CRUD
                  async function addDespesa(e) {
                    if (e && e.preventDefault) e.preventDefault();
                    const v = parseFloat(String(despesaForm.valor || '').replace(',', '.'));
                    const cleanDesc = (despesaForm.desc || '').trim();
                    const cleanForn = (despesaForm.fornecedor || '').trim();
                    if (!cleanDesc || isNaN(v) || v <= 0) { showToast('Preencha descrição e valor', 'error'); return; }
                    const finalDesc = cleanForn ? `[${cleanForn}] ${cleanDesc}` : cleanDesc;
                    const cat = despesaForm.categoria || 'outros';
                    const dt = despesaForm.data || new Date().toLocaleDateString('pt-BR');
                    if (sb) {
                      const { data } = await sb.from('expenses').insert({ description: finalDesc, value: v, category: cat, expense_date: dt }).select().single();
                      if (data) setDespesas(ds => [{ id: data.id, desc: data.description, valor: data.value, categoria: data.category, data: data.expense_date }, ...ds]);
                    } else {
                      persistDespesas([{ id: Date.now(), desc: finalDesc, valor: v, categoria: cat, data: dt }, ...despesas]);
                    }
                    setDespesaForm({ desc: '', fornecedor: '', valor: '', categoria: 'outros', data: new Date().toLocaleDateString('pt-BR') });
                    showToast('Despesa registrada ✓', 'success');
                  }

                  async function removeDespesa(d) {
                    const valHint = hideBal ? '' : ` (R$ ${(parseFloat(d.valor) || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })})`;
                    if (!window.confirm(`Excluir a despesa "${d.desc || 'sem descrição'}"${valHint}?\n\nEsta ação não pode ser desfeita.`)) return;
                    if (sb) { await sb.from('expenses').delete().eq('id', d.id); setDespesas(ds => ds.filter(x => x.id !== d.id)); }
                    else { persistDespesas(despesas.filter(x => x.id !== d.id)); }
                    showToast('Despesa removida', 'info');
                  }

                  function applyExpensePreset(preset) {
                    setDespesaForm(f => ({
                      ...f,
                      categoria: preset.key,
                      desc: preset.desc || f.desc || '',
                    }));
                    setTimeout(() => {
                      const el = document.getElementById(preset.desc ? 'vgf-exp-val' : 'vgf-exp-desc');
                      if (el) el.focus();
                    }, 20);
                  }

                  // Frete real (sincronizado com fin-core quando disponivel)
                  function saveFreightForOrder(orderObj, orderId, costNum, carrierLabel, dateStr) {
                    const cleanCost = Math.round((Number(costNum) || 0) * 100) / 100;
                    if (!Number.isFinite(cleanCost) || cleanCost <= 0) {
                      showToast('Informe um valor de frete válido', 'error');
                      return false;
                    }
                    const defaultCarrier = orderObj && typeof isMotoboyOrder === 'function' && isMotoboyOrder(orderObj) ? 'Motoboy' : 'Frete manual';
                    const carrier = (carrierLabel || '').trim() || defaultCarrier;
                    if (typeof setOrderShippingCost === 'function' && orderObj) {
                      setOrderShippingCost(orderObj, cleanCost, carrier);
                      return true;
                    }
                    const dt = (dateStr || '').trim() || new Date().toLocaleDateString('pt-BR');
                    persistShippingCosts({
                      ...shippingCosts,
                      [orderId]: { cost: cleanCost, carrier, orderId, date: dt, manual: true },
                    });
                    showToast('Frete real salvo ✓', 'success');
                    return true;
                  }

                  const freightOrderCandidates = [...confirmedOrds].sort((a, b) => {
                    const aHas = shippingCosts[a.id] ? 1 : 0;
                    const bHas = shippingCosts[b.id] ? 1 : 0;
                    if (aHas !== bHas) return aHas - bHas;
                    return String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
                  });

                  const inlineDrafts = (freightForm && freightForm._inline) || {};
                  function updateInlineDraft(oid, patch) {
                    setFreightForm(f => ({
                      ...f,
                      _inline: {
                        ...(f._inline || {}),
                        [oid]: { ...((f._inline && f._inline[oid]) || {}), ...patch },
                      },
                    }));
                  }

                  function saveInlineFreight(order) {
                    const draft = inlineDrafts[order.id] || {};
                    const costNum = parseFloat(String(draft.cost || '').replace(',', '.'));
                    const defaultCarrier = typeof isMotoboyOrder === 'function' && isMotoboyOrder(order) ? 'Motoboy' : 'Melhor Envios';
                    const ok = saveFreightForOrder(order, order.id, costNum, draft.carrier || defaultCarrier);
                    if (ok) {
                      setFreightForm(f => {
                        const nextInline = { ...(f._inline || {}) };
                        delete nextInline[order.id];
                        return { ...f, _inline: nextInline };
                      });
                    }
                  }

                  function addManualFreight(e) {
                    if (e && e.preventDefault) e.preventDefault();
                    const oid = freightForm.orderId;
                    const costNum = parseFloat(String(freightForm.cost || '').replace(',', '.'));
                    if (!oid) { showToast('Selecione o pedido', 'error'); return; }
                    const linkedOrder = orders.find(o => o.id === oid) || { id: oid };
                    const ok = saveFreightForOrder(linkedOrder, oid, costNum, freightForm.carrier || 'Motoboy', freightForm.date);
                    if (ok) setFreightForm(f => ({ ...f, orderId: '', cost: '' }));
                  }

                  function removeShippingCost(orderKey, entry) {
                    const info = `${entry.carrier || 'Frete'} · ${hideBal ? 'R$ ••••••' : fmt2(entry.cost)}`;
                    if (!window.confirm(`Remover o frete registrado (${info})?`)) return;
                    if (typeof setOrderShippingCost === 'function') {
                      const linked = orders.find(o => o.id === orderKey) || { id: orderKey };
                      setOrderShippingCost(linked, null);
                      return;
                    }
                    const next = { ...shippingCosts };
                    delete next[orderKey];
                    persistShippingCosts(next);
                    showToast('Frete removido', 'info');
                  }

                  const filteredDespesas = catFilter === 'all'
                    ? amDespesas
                    : amDespesas.filter(d => (expenseCatsMap[d.categoria] ? d.categoria : 'outros') === catFilter);
                  const filteredDespTotal = filteredDespesas.reduce((s, d) => s + (parseFloat(d.valor) || 0), 0);

                  const recentMonthly = monthlySeries.slice(-12);
                  const maxMonthlyVal = Math.max(1, ...recentMonthly.map(m => Math.max(m.receita, m.custos)));
                  const maxCatCost = Math.max(1, ...costsByCategory.map(c => c.amount));
                  const operacaoCosts = totalLogistica + totalTaxasMP + totalDespManuais + totalPerdas;
                  const missingFreightOrders = freightStats.pedidosSemFreteReal || [];

                  const statusRows = [
                    { key: 'pendente', label: 'Pendente', pill: 'warn' },
                    { key: 'pago', label: 'Pago', pill: 'ok' },
                    { key: 'enviado', label: 'Enviado', pill: 'info' },
                    { key: 'entregue', label: 'Entregue', pill: 'ok' },
                    { key: 'extraviado', label: 'Extraviado', pill: 'err' },
                  ];

                  return (
                    <div className="vgf-wrap">
                      {/* 1. HEADER TOOLBAR */}
                      <div className="vgf-head">
                        <div>
                          <span className="vgf-kick">CONTROLADORIA · R$</span>
                          <h1 className="vgf-title">Financeiro &amp; Lucro Real</h1>
                          <p className="vgf-sub">
                            {periodLabel} · {confirmedOrds.length} pedido{confirmedOrds.length !== 1 ? 's' : ''} confirmado{confirmedOrds.length !== 1 ? 's' : ''} · {amDespesas.length} lançamento{amDespesas.length !== 1 ? 's' : ''}
                          </p>
                        </div>
                        <div className="vgf-actions">
                          <button type="button" className="vgf-btn" onClick={openQuickExpenseOrScroll}>
                            + Lançar Gasto
                          </button>
                          <button type="button" className="vgf-btn2" onClick={exportarDreCsv}>
                            Exportar DRE (CSV)
                          </button>
                        </div>
                      </div>

                      {/* 2. ACCURACY / PRECISION BANNER */}
                      {accuracy.isComplete ? (
                        <div className="vgf-alert ok">
                          <div className="vgf-alert-main">
                            <span>✅ <b>100% dos custos preenchidos neste período</b> — fretes reais e custo por frasco completos.</span>
                          </div>
                        </div>
                      ) : (
                        <div className="vgf-alert warn">
                          <div className="vgf-alert-main">
                            <span>
                              ⚠️{' '}
                              {accuracy.missingFreightCount > 0 && (
                                <><b>{accuracy.missingFreightCount} pedido{accuracy.missingFreightCount !== 1 ? 's' : ''} sem frete real informado</b></>
                              )}
                              {accuracy.missingFreightCount > 0 && accuracy.missingCostProductsCount > 0 && ' · '}
                              {accuracy.missingCostProductsCount > 0 && (
                                <><b>{accuracy.missingCostProductsCount} produto{accuracy.missingCostProductsCount !== 1 ? 's' : ''} sem custo/frasco</b></>
                              )}
                            </span>
                            <small>Complete os custos abaixo para apuração exata do lucro líquido real.</small>
                          </div>
                          <div className="vgf-alert-acts">
                            {accuracy.missingFreightCount > 0 && (
                              <button type="button" className="vgf-btn2 vgf-btn-sm" onClick={() => scrollToSection('vgf-frete-sec')}>
                                Preencher fretes
                              </button>
                            )}
                            {accuracy.missingCostProductsCount > 0 && (
                              <button type="button" className="vgf-btn2 vgf-btn-sm" onClick={() => { setAdminTab('estoque'); window.scrollTo(0, 0); }}>
                                Ir para Estoque
                              </button>
                            )}
                          </div>
                        </div>
                      )}

                      {/* 3. PRIMARY KPI STRIP (4 CARDS) */}
                      <div className="vgf-kpis">
                        <div className="vgf-kpi">
                          <span className="vgf-kpi-lbl">Receita Confirmada</span>
                          <b className="vgf-kpi-val">{fmt2(receitaBruta)}</b>
                          <small className="vgf-kpi-sub">
                            Em aberto: {fmt2(pending)} ({byStatus.pendente.count} pend.)
                          </small>
                        </div>

                        <div className="vgf-kpi">
                          <span className="vgf-kpi-lbl">Custos &amp; Gastos Reais</span>
                          <b className="vgf-kpi-val warn">{fmt2(totalDespesas)}</b>
                          <small className="vgf-kpi-sub">
                            Produtos {fmt2(cmvOuImport)} · Operação {fmt2(operacaoCosts)}
                          </small>
                        </div>

                        <div className="vgf-kpi">
                          <span className="vgf-kpi-lbl">Lucro Líquido Real</span>
                          <b className={`vgf-kpi-val ${lucroOperacional >= 0 ? 'ac' : 'err'}`}>
                            {fmtSigned2(lucroOperacional)}
                          </b>
                          <small className="vgf-kpi-sub" style={{ color: margemOperacionalPct >= 0 ? '#00e5c3' : '#ff7b89' }}>
                            Margem líquida: {margemOperacionalPct.toFixed(1)}%
                          </small>
                        </div>

                        <div className="vgf-kpi">
                          <span className="vgf-kpi-lbl">Média por Pedido</span>
                          <b className={`vgf-kpi-val ${unitAverages.avgLucroPorPedido >= 0 ? 'ac' : 'err'}`}>
                            {fmtSigned2(unitAverages.avgLucroPorPedido)}
                          </b>
                          <small className="vgf-kpi-sub">
                            Entrou {fmt2(unitAverages.avgReceitaPorPedido)} · Custos {fmt2(unitAverages.avgCustoPorPedido)}
                          </small>
                        </div>
                      </div>

                      {/* 4. SECONDARY KPI STRIP (4 CARDS) */}
                      <div className="vgf-kpis">
                        <div className="vgf-kpi">
                          <span className="vgf-kpi-lbl">Frete Absorvido do Bolso</span>
                          <b className={`vgf-kpi-val ${freightStats.freteAbsorvidoBolso > 0 ? 'warn' : ''}`}>
                            {fmt2(freightStats.freteAbsorvidoBolso)}
                          </b>
                          <small className="vgf-kpi-sub">
                            Pago {fmt2(freightStats.freteTotalCusto)} · Cobrado {fmt2(freightStats.freteCobradoClientes)}
                          </small>
                        </div>

                        <div className="vgf-kpi">
                          <span className="vgf-kpi-lbl">Ticket Médio</span>
                          <b className="vgf-kpi-val">{fmt(ticket)}</b>
                          <small className="vgf-kpi-sub">
                            {totalOrds} pedido{totalOrds !== 1 ? 's' : ''} no período
                          </small>
                        </div>

                        <div className="vgf-kpi">
                          <span className="vgf-kpi-lbl">Estoque em Caixa</span>
                          <b className="vgf-kpi-val ac">{fmt(Math.round(estoqueVendaTotal))}</b>
                          <small className="vgf-kpi-sub">
                            Custo {fmt(Math.round(estoqueValorizado))} · Lucro latente {fmt(Math.round(estoqueLucroLatente))}
                          </small>
                        </div>

                        <div className="vgf-kpi">
                          <span className="vgf-kpi-lbl">Projeção Pré-Orders</span>
                          <b className="vgf-kpi-val">{fmt(preorderProj)}</b>
                          <small className="vgf-kpi-sub">
                            Conversão {taxaConversao}% · {amPreorders.length} reserva{amPreorders.length !== 1 ? 's' : ''}
                          </small>
                        </div>
                      </div>

                      {/* 5. DRE OPERACIONAL EM CASCATA */}
                      <section className="vgf-card accent">
                        <div className="vgf-card-head">
                          <div>
                            <span className="vgf-kick">Demonstrativo de Resultado</span>
                            <h2 className="vgf-card-title">DRE Operacional em Cascata</h2>
                          </div>
                          <span className="vgf-card-meta">
                            Custos totais: <strong style={{ color: '#ffc46b' }}>{fmt2(totalDespesas)}</strong>
                          </span>
                        </div>

                        <div className="vgf-dre">
                          <div className="vgf-dre-row">
                            <div>
                              <span>(+) Receita Bruta Confirmada</span>
                              <small>Pago + Enviado + Entregue ({confirmedOrds.length} pedido{confirmedOrds.length !== 1 ? 's' : ''})</small>
                            </div>
                            <b style={{ color: receitaBruta > 0 ? '#e2eaf0' : '#6f8b9a' }}>
                              {receitaBruta > 0 ? fmtSigned2(receitaBruta, true) : '—'}
                            </b>
                          </div>

                          <div className="vgf-dre-row">
                            <div>
                              <span>(−) {hasCost ? 'CMV — Custo das Mercadorias Vendidas' : 'Custo de Importações (Lotes)'}</span>
                              <small>
                                {hasCost
                                  ? (totalImportCost > 0 ? 'Custo/frasco reflete importações — veja detalhamento abaixo' : 'Calculado pelo custo por frasco dos produtos')
                                  : (totalImportCost === 0 ? 'Nenhuma importação registrada ainda' : `${amImportHistory.length} lote(s) no período`)}
                              </small>
                            </div>
                            <b style={{ color: cmvOuImport > 0 ? '#ff7b89' : '#6f8b9a' }}>
                              {cmvOuImport > 0 ? `−${fmt2(cmvOuImport)}` : '—'}
                            </b>
                          </div>

                          <div className="vgf-dre-row sub">
                            <div>
                              <strong>(=) Lucro Bruto</strong>
                              <small>Margem bruta sobre receita: {margemBrutaPct.toFixed(1)}%</small>
                            </div>
                            <b style={{ color: lucroBruto >= 0 ? '#00e5c3' : '#ff7b89' }}>
                              {fmtSigned2(lucroBruto)}
                            </b>
                          </div>

                          <div className="vgf-dre-row">
                            <div>
                              <span>(−) Fretes Reais Pagos (ME / Motoboy / Manual)</span>
                              <small>{Object.keys(amShippingCosts).length} envio{Object.keys(amShippingCosts).length !== 1 ? 's' : ''} com custo real registrado</small>
                            </div>
                            <b style={{ color: totalFreteEnvio > 0 ? '#ffc46b' : '#6f8b9a' }}>
                              {totalFreteEnvio > 0 ? `−${fmt2(totalFreteEnvio)}` : '—'}
                            </b>
                          </div>

                          <div className="vgf-dre-row">
                            <div>
                              <span>(−) Frete PIX Estimado (sem frete real informado)</span>
                              <small>
                                {pixOrdsAbsorvidos.length} de {pixOrdsConfirmed.length} pedido{pixOrdsConfirmed.length !== 1 ? 's' : ''} PIX × {fmt(freteFixoPix)}
                              </small>
                            </div>
                            <b style={{ color: totalFretePixAbsorvido > 0 ? '#ffc46b' : '#6f8b9a' }}>
                              {totalFretePixAbsorvido > 0 ? `−${fmt2(totalFretePixAbsorvido)}` : '—'}
                            </b>
                          </div>

                          <div className="vgf-dre-row">
                            <div>
                              <span>(−) Taxas Mercado Pago</span>
                              <small>Estimado por meio de pagamento (PIX isento)</small>
                            </div>
                            <b style={{ color: totalTaxasMP > 0 ? '#ffc46b' : '#6f8b9a' }}>
                              {totalTaxasMP > 0 ? `−${fmt2(totalTaxasMP)}` : '—'}
                            </b>
                          </div>

                          <div className="vgf-dre-row">
                            <div>
                              <span>(−) Caixas, Rótulos e Despesas Operacionais</span>
                              <small>
                                {amDespesas.length === 0
                                  ? (adminMonthKey ? 'Nenhum lançamento neste mês' : 'Nenhuma despesa lançada ainda')
                                  : `${amDespesas.length} lançamento${amDespesas.length !== 1 ? 's' : ''} no Livro de Despesas`}
                              </small>
                            </div>
                            <b style={{ color: totalDespManuais > 0 ? '#ffc46b' : '#6f8b9a' }}>
                              {totalDespManuais > 0 ? `−${fmt2(totalDespManuais)}` : '—'}
                            </b>
                          </div>

                          <div className="vgf-dre-row">
                            <div>
                              <span>(−) Perdas (Extravio / Apreensão)</span>
                              <small>
                                {totalPerdas > 0
                                  ? `Extravio CMV: ${fmt2(perdaExtravioCogs)}${hasCost && perdaApreensao > 0 ? ` · Apreensão: ${fmt2(perdaApreensao)}` : ''}`
                                  : (!hasCost && perdaApreensao > 0 ? 'Apreensões já contabilizadas no custo total de importações' : 'Nenhuma perda registrada no período')}
                              </small>
                            </div>
                            <b style={{ color: totalPerdas > 0 ? '#ff7b89' : '#6f8b9a' }}>
                              {totalPerdas > 0 ? `−${fmt2(totalPerdas)}` : '—'}
                            </b>
                          </div>

                          <div className="vgf-dre-row tot">
                            <div>
                              <span className="vgf-dre-tot-title">(=) LUCRO LÍQUIDO REAL</span>
                              <small>
                                Margem líquida:{' '}
                                <strong style={{ color: margemOperacionalPct >= 0 ? '#00e5c3' : '#ff7b89' }}>
                                  {margemOperacionalPct.toFixed(1)}%
                                </strong>
                              </small>
                            </div>
                            <div className="vgf-dre-tot-val" style={{ color: lucroOperacional >= 0 ? '#00e5c3' : '#ff7b89' }}>
                              {fmtSigned2(lucroOperacional)}
                            </div>
                          </div>
                        </div>
                      </section>

                      {/* 6. SAQUE AUTOMÁTICO · ATENAS */}
                      <SaqueAtenasCard showToast={showToast} oculto={hideBal} alternaOculto={toggleHideBal} />

                      {/* 7. 2-COL GRID 1: EVOLUÇÃO MENSAL + DISTRIBUIÇÃO DE CUSTOS */}
                      <div className="vgf-grid-2">
                        <section className="vgf-card">
                          <div className="vgf-card-head">
                            <div>
                              <span className="vgf-kick">Fluxo Mensal</span>
                              <h2 className="vgf-card-title">Evolução Mensal</h2>
                            </div>
                            <div className="vgf-legend">
                              <span><i style={{ background: '#00e5c3' }} />Receita</span>
                              <span><i style={{ background: '#ffc46b' }} />Custos</span>
                            </div>
                          </div>

                          {recentMonthly.length === 0 ? (
                            <div className="vgf-empty">Nenhuma movimentação mensal registrada ainda.</div>
                          ) : (
                            <div className="vgf-month-list">
                              {recentMonthly.map(pt => {
                                const revW = Math.round((pt.receita / maxMonthlyVal) * 100);
                                const costW = Math.round((pt.custos / maxMonthlyVal) * 100);
                                const isSel = adminMonthKey && pt.monthKey === adminMonthKey;
                                return (
                                  <div key={pt.monthKey} className={`vgf-month-item${isSel ? ' on' : ''}`}>
                                    <div className="vgf-month-top">
                                      <b style={{ color: isSel ? '#00e5c3' : '#e2eaf0' }}>{pt.label}</b>
                                      <span style={{ fontFamily: "'Space Mono',monospace", fontSize: 12, color: '#8fa9b6' }}>
                                        Lucro:{' '}
                                        <strong style={{ color: pt.lucro >= 0 ? '#00e5c3' : '#ff7b89' }}>
                                          {fmtSigned2(pt.lucro, true)}
                                        </strong>
                                      </span>
                                    </div>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                                      <div className="vgf-month-bar-row">
                                        <div className="vgf-bar-track">
                                          <div className="vgf-bar-fill ac" style={{ width: `${revW}%` }} />
                                        </div>
                                        <span className="vgf-month-num" style={{ color: '#e2eaf0' }}>{fmt2(pt.receita)}</span>
                                      </div>
                                      <div className="vgf-month-bar-row">
                                        <div className="vgf-bar-track">
                                          <div className="vgf-bar-fill warn" style={{ width: `${costW}%` }} />
                                        </div>
                                        <span className="vgf-month-num" style={{ color: '#ffc46b' }}>{fmt2(pt.custos)}</span>
                                      </div>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </section>

                        <section className="vgf-card">
                          <div className="vgf-card-head">
                            <div>
                              <span className="vgf-kick">Alocação de Custos</span>
                              <h2 className="vgf-card-title">Distribuição por Categoria</h2>
                            </div>
                            <span className="vgf-card-meta" style={{ color: '#ffc46b', fontWeight: 700 }}>
                              {fmt2(totalDespesas)}
                            </span>
                          </div>

                          {costsByCategory.length === 0 ? (
                            <div className="vgf-empty">Nenhum custo ou despesa computado neste período.</div>
                          ) : (
                            <div className="vgf-cat-list">
                              {costsByCategory.map(c => {
                                const barW = Math.max(3, Math.round((c.amount / maxCatCost) * 100));
                                const fillCls = (c.key === 'cmv_import' || c.key === 'perdas') ? 'err' : 'warn';
                                return (
                                  <div key={c.key} className="vgf-cat-item">
                                    <div className="vgf-cat-top">
                                      <span className="vgf-cat-name">{c.icon} {c.label}</span>
                                      <span style={{ fontFamily: "'Space Mono',monospace", fontSize: 12, whiteSpace: 'nowrap' }}>
                                        <strong style={{ color: '#e2eaf0' }}>{fmt2(c.amount)}</strong>{' '}
                                        <span style={{ color: '#6f8b9a' }}>({c.pct.toFixed(1)}%)</span>
                                      </span>
                                    </div>
                                    <div className="vgf-bar-track">
                                      <div className={`vgf-bar-fill ${fillCls}`} style={{ width: `${barW}%` }} />
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </section>
                      </div>

                      {/* 8. 2-COL GRID 2: RAIO-X DO FRETE & PREENCHIMENTO RÁPIDO + PEDIDOS POR STATUS & 7 DIAS */}
                      <div className="vgf-grid-2">
                        <section className="vgf-card" id="vgf-frete-sec">
                          <div className="vgf-card-head">
                            <div>
                              <span className="vgf-kick">Logística Real</span>
                              <h2 className="vgf-card-title">Raio-X do Frete &amp; Preenchimento Rápido</h2>
                            </div>
                            <span className="vgf-card-meta">
                              {missingFreightOrders.length} pendente{missingFreightOrders.length !== 1 ? 's' : ''}
                            </span>
                          </div>

                          <div className="vgf-mini-kpis">
                            <div className="vgf-mini-kpi">
                              <span>Cobrado clientes</span>
                              <b style={{ color: '#00e5c3' }}>{fmt2(freightStats.freteCobradoClientes)}</b>
                            </div>
                            <div className="vgf-mini-kpi">
                              <span>Custo total frete</span>
                              <b style={{ color: '#ffc46b' }}>{fmt2(freightStats.freteTotalCusto)}</b>
                            </div>
                            <div className="vgf-mini-kpi">
                              <span>Absorvido do bolso</span>
                              <b style={{ color: freightStats.freteAbsorvidoBolso > 0 ? '#ff7b89' : '#e2eaf0' }}>
                                {fmt2(freightStats.freteAbsorvidoBolso)}
                              </b>
                            </div>
                          </div>

                          {/* Pedidos sem frete real — preenchimento em 1 clique */}
                          {missingFreightOrders.length > 0 ? (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                              <div style={{ fontSize: 12, color: '#8fa9b6', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                                <span>Pedidos confirmados sem frete real (informe o valor pago):</span>
                              </div>
                              <div className="vgf-inline-list">
                                {missingFreightOrders.map(o => {
                                  const draft = inlineDrafts[o.id] || {};
                                  const isMoto = typeof isMotoboyOrder === 'function' && isMotoboyOrder(o);
                                  const isPix = isPixOrderPayment(o);
                                  const defaultCarrier = isMoto ? 'Motoboy' : 'Melhor Envios';
                                  return (
                                    <div key={o.id} className="vgf-inline-row">
                                      <div className="vgf-inline-who">
                                        <b>{o.buyerName || 'Cliente'}</b>
                                        <small>
                                          {o._code || '#' + o.id} · {isMoto ? 'Motoboy' : (isPix ? 'PIX' : 'Envio')}
                                        </small>
                                      </div>
                                      <input
                                        className="vgf-input"
                                        style={{ height: 38, fontSize: 13 }}
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        placeholder="R$ 0,00"
                                        aria-label={`Frete real do pedido ${o._code || o.id}`}
                                        value={draft.cost != null ? draft.cost : ''}
                                        onChange={e => updateInlineDraft(o.id, { cost: e.target.value })}
                                      />
                                      <select
                                        className="vgf-select"
                                        style={{ height: 38, fontSize: 12.5, padding: '0 8px' }}
                                        aria-label="Transportadora"
                                        value={draft.carrier || defaultCarrier}
                                        onChange={e => updateInlineDraft(o.id, { carrier: e.target.value })}
                                      >
                                        <option value="Motoboy">Motoboy</option>
                                        <option value="Melhor Envios">Melhor Envios</option>
                                        <option value="Correios">Correios</option>
                                        <option value="Outro">Outro</option>
                                      </select>
                                      <button
                                        type="button"
                                        className="vgf-btn vgf-btn-sm"
                                        onClick={() => saveInlineFreight(o)}
                                      >
                                        Salvar
                                      </button>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          ) : (
                            <div className="vgf-empty" style={{ color: '#5ff3dc', background: 'rgba(0,229,195,.05)', border: '1px solid rgba(0,229,195,.15)' }}>
                              Todos os pedidos confirmados já possuem frete real informado.
                            </div>
                          )}

                          {/* Formulário manual de frete (editar/lançar para qualquer pedido) */}
                          <form onSubmit={addManualFreight} className="vgf-form" style={{ padding: 12 }}>
                            <div className="vgf-field span-2">
                              <label htmlFor="vgf-fr-ord">Lançar ou editar frete por pedido</label>
                              <select
                                id="vgf-fr-ord"
                                className="vgf-select"
                                value={freightForm.orderId}
                                onChange={e => setFreightForm(f => ({ ...f, orderId: e.target.value }))}
                              >
                                <option value="">Selecione um pedido confirmado...</option>
                                {freightOrderCandidates.map(o => {
                                  const hasShip = !!shippingCosts[o.id];
                                  const isPix = isPixOrderPayment(o);
                                  const tag = hasShip ? 'já tem frete' : (isPix ? 'PIX · sem frete' : 'sem frete');
                                  return (
                                    <option key={o.id} value={o.id}>
                                      {(o._code || '#' + o.id)} · {o.buyerName || 'Cliente'} ({tag})
                                    </option>
                                  );
                                })}
                              </select>
                            </div>
                            <div className="vgf-field">
                              <label htmlFor="vgf-fr-car">Transportadora</label>
                              <input
                                id="vgf-fr-car"
                                className="vgf-input"
                                placeholder="Motoboy, Correios..."
                                value={freightForm.carrier}
                                onChange={e => setFreightForm(f => ({ ...f, carrier: e.target.value }))}
                              />
                            </div>
                            <div className="vgf-field">
                              <label htmlFor="vgf-fr-cost">Valor pago (R$)</label>
                              <input
                                id="vgf-fr-cost"
                                className="vgf-input"
                                type="number"
                                min="0"
                                step="0.01"
                                placeholder="0,00"
                                value={freightForm.cost}
                                onChange={e => setFreightForm(f => ({ ...f, cost: e.target.value }))}
                              />
                            </div>
                            <div className="vgf-field">
                              <label htmlFor="vgf-fr-dt">Data</label>
                              <input
                                id="vgf-fr-dt"
                                className="vgf-input"
                                value={freightForm.date}
                                onChange={e => setFreightForm(f => ({ ...f, date: e.target.value }))}
                              />
                            </div>
                            <button type="submit" className="vgf-btn2" style={{ width: '100%' }}>
                              + Registrar Frete
                            </button>
                          </form>

                          {/* Fretes registrados */}
                          {Object.keys(amShippingCosts).length > 0 && (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                              <span style={{ fontSize: 12, color: '#8fa9b6' }}>
                                Fretes registrados no período ({Object.keys(amShippingCosts).length} · {fmt2(totalFreteEnvio)}):
                              </span>
                              <div className="vgf-tags">
                                {Object.entries(amShippingCosts).map(([oid, s]) => {
                                  const linkedOrd = orders.find(o => o.id === (s.orderId || oid));
                                  const codeTag = linkedOrd ? (linkedOrd._code || '#' + linkedOrd.id) + ' · ' : '';
                                  return (
                                    <span key={oid} className="vgf-tag">
                                      <span>
                                        {s.date} · {codeTag}{s.carrier} · <strong>{fmt2(s.cost)}</strong>
                                      </span>
                                      <button
                                        type="button"
                                        title="Remover frete registrado"
                                        aria-label="Remover frete registrado"
                                        onClick={() => removeShippingCost(oid, s)}
                                      >
                                        ✕
                                      </button>
                                    </span>
                                  );
                                })}
                              </div>
                            </div>
                          )}
                        </section>

                        <section className="vgf-card">
                          <div className="vgf-card-head">
                            <div>
                              <span className="vgf-kick">Funil &amp; Ritmo</span>
                              <h2 className="vgf-card-title">Pedidos por Status &amp; Últimos 7 Dias</h2>
                            </div>
                            <span className="vgf-card-meta">{totalOrds} pedido{totalOrds !== 1 ? 's' : ''}</span>
                          </div>

                          <div className="vgf-table-wrap">
                            <table className="vgf-table">
                              <thead>
                                <tr>
                                  <th>Status</th>
                                  <th style={{ textAlign: 'right' }}>Qtd</th>
                                  <th style={{ textAlign: 'right' }}>Receita (R$)</th>
                                </tr>
                              </thead>
                              <tbody>
                                {statusRows.map(row => {
                                  const bucket = byStatus[row.key] || { count: 0, revenue: 0 };
                                  const isExtravio = row.key === 'extraviado';
                                  return (
                                    <tr key={row.key}>
                                      <td>
                                        <span className={`vgf-pill ${row.pill}`}>{row.label}</span>
                                        {isExtravio && hasCost && perdaExtravioCogs > 0 && (
                                          <div style={{ fontSize: 11, color: '#ff7b89', marginTop: 4, fontFamily: "'Space Mono',monospace" }}>
                                            Perda CMV: {fmt(Math.round(perdaExtravioCogs))}
                                          </div>
                                        )}
                                      </td>
                                      <td className="num">{bucket.count}</td>
                                      <td className="num" style={{ color: isExtravio && bucket.revenue > 0 ? '#ff7b89' : '#e2eaf0' }}>
                                        {fmt(bucket.revenue)}
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>

                          <div className="vgf-sep" />

                          <div>
                            <span className="vgf-kick" style={{ marginBottom: 8 }}>Últimos 7 Dias (Receita)</span>
                            <div className="vgf-7d">
                              {trendData.map((d, i) => (
                                <div className="vgf-7d-col" key={i}>
                                  <div className="vgf-7d-val">
                                    {d.rev > 0 ? (hideBal ? 'R$ ••••••' : `R$ ${(d.rev / 1000).toFixed(1)}k`) : '—'}
                                  </div>
                                  <div className="vgf-7d-bar-wrap">
                                    <div
                                      className="vgf-7d-bar"
                                      style={{ height: `${Math.max(d.rev > 0 ? 10 : 4, Math.round((d.rev / maxTrend) * 100))}%` }}
                                    />
                                  </div>
                                  <div className="vgf-7d-lbl">{d.label}</div>
                                </div>
                              ))}
                            </div>
                          </div>
                        </section>
                      </div>

                      {/* 9. LIVRO DE COMPRAS & DESPESAS (CAIXAS, RÓTULOS, INSUMOS) */}
                      <section className="vgf-card" id="vgf-despesas-sec">
                        <div className="vgf-card-head">
                          <div>
                            <span className="vgf-kick">Livro de Compras &amp; Despesas</span>
                            <h2 className="vgf-card-title">Caixas, Rótulos, Motoboy &amp; Operação</h2>
                          </div>
                          <select
                            aria-label="Filtrar despesas por categoria"
                            value={catFilter}
                            onChange={e => setCatFilter(e.target.value)}
                            className="vgf-select"
                            style={{ width: 'auto', minWidth: 180, maxWidth: '100%' }}
                          >
                            <option value="all">Todas as categorias ({amDespesas.length})</option>
                            {Object.values(expenseCatsMap).map(cat => (
                              <option key={cat.key} value={cat.key}>{cat.fullLabel}</option>
                            ))}
                          </select>
                        </div>

                        {/* 1-tap Presets */}
                        <div className="vgf-presets">
                          {expensePresets.map(p => (
                            <button
                              key={p.key}
                              type="button"
                              className={`vgf-preset${despesaForm.categoria === p.key ? ' on' : ''}`}
                              onClick={() => applyExpensePreset(p)}
                            >
                              {p.label}
                            </button>
                          ))}
                        </div>

                        {/* Form */}
                        <form onSubmit={addDespesa} className="vgf-form">
                          <div className="vgf-field span-2">
                            <label htmlFor="vgf-exp-desc">Descrição</label>
                            <input
                              id="vgf-exp-desc"
                              className="vgf-input"
                              placeholder="ex: Caixas térmicas, rótulos adesivos, insumo..."
                              value={despesaForm.desc || ''}
                              onChange={e => setDespesaForm(f => ({ ...f, desc: e.target.value }))}
                            />
                          </div>

                          <div className="vgf-field">
                            <label htmlFor="vgf-exp-forn">Fornecedor / Ref. (opcional)</label>
                            <input
                              id="vgf-exp-forn"
                              className="vgf-input"
                              placeholder="ex: Gráfica, PackBR"
                              value={despesaForm.fornecedor || ''}
                              onChange={e => setDespesaForm(f => ({ ...f, fornecedor: e.target.value }))}
                            />
                          </div>

                          <div className="vgf-field">
                            <label htmlFor="vgf-exp-val">Valor (R$)</label>
                            <input
                              id="vgf-exp-val"
                              className="vgf-input"
                              type="number"
                              min="0.01"
                              step="0.01"
                              placeholder="0,00"
                              value={despesaForm.valor || ''}
                              onChange={e => setDespesaForm(f => ({ ...f, valor: e.target.value }))}
                            />
                          </div>

                          <div className="vgf-field">
                            <label htmlFor="vgf-exp-cat">Categoria</label>
                            <select
                              id="vgf-exp-cat"
                              className="vgf-select"
                              value={despesaForm.categoria || 'outros'}
                              onChange={e => setDespesaForm(f => ({ ...f, categoria: e.target.value }))}
                            >
                              {Object.values(expenseCatsMap).map(cat => (
                                <option key={cat.key} value={cat.key}>{cat.fullLabel}</option>
                              ))}
                            </select>
                          </div>

                          <div className="vgf-field">
                            <label htmlFor="vgf-exp-dt">Data</label>
                            <input
                              id="vgf-exp-dt"
                              className="vgf-input"
                              value={despesaForm.data || ''}
                              onChange={e => setDespesaForm(f => ({ ...f, data: e.target.value }))}
                            />
                          </div>

                          <button type="submit" className="vgf-btn" style={{ width: '100%' }}>
                            + Registrar Gasto
                          </button>
                        </form>

                        {/* Ledger Table */}
                        <div className="vgf-table-wrap">
                          <table className="vgf-table">
                            <thead>
                              <tr>
                                <th>Data</th>
                                <th>Categoria</th>
                                <th>Descrição</th>
                                <th style={{ textAlign: 'right' }}>Valor (R$)</th>
                                <th style={{ textAlign: 'right' }}>Ação</th>
                              </tr>
                            </thead>
                            <tbody>
                              {filteredDespesas.length === 0 ? (
                                <tr>
                                  <td colSpan={5} style={{ color: '#8fa9b6', textAlign: 'center', padding: 18 }}>
                                    {amDespesas.length === 0
                                      ? 'Nenhuma despesa registrada neste período.'
                                      : 'Nenhuma despesa nesta categoria no período selecionado.'}
                                  </td>
                                </tr>
                              ) : filteredDespesas.map(d => {
                                const catInfo = expenseCatsMap[d.categoria] || expenseCatsMap.outros;
                                return (
                                  <tr key={d.id}>
                                    <td className="mono" style={{ color: '#8fa9b6', fontSize: 12 }}>{d.data}</td>
                                    <td><span className="vgf-pill">{catInfo.fullLabel}</span></td>
                                    <td style={{ maxWidth: 340, overflowWrap: 'anywhere' }}>{d.desc}</td>
                                    <td className="num" style={{ color: '#ffc46b', fontWeight: 700 }}>
                                      {fmt2(parseFloat(d.valor) || 0)}
                                    </td>
                                    <td style={{ textAlign: 'right' }}>
                                      <button
                                        type="button"
                                        className="vgf-del-btn"
                                        title="Excluir despesa"
                                        aria-label="Excluir despesa"
                                        onClick={() => removeDespesa(d)}
                                      >
                                        ✕
                                      </button>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                            {amDespesas.length > 0 && (
                              <tfoot>
                                <tr>
                                  <td colSpan={3} style={{ color: '#8fa9b6', fontSize: 12.5 }}>
                                    {catFilter === 'all'
                                      ? 'Total de despesas lançadas no período'
                                      : `Subtotal (${(expenseCatsMap[catFilter] || {}).label || catFilter})`}
                                  </td>
                                  <td className="num" style={{ color: '#ffc46b' }}>
                                    {fmt2(catFilter === 'all' ? totalDespManuais : filteredDespTotal)}
                                    {catFilter !== 'all' && (
                                      <span style={{ color: '#6f8b9a', fontWeight: 400 }}> / {fmt2(totalDespManuais)}</span>
                                    )}
                                  </td>
                                  <td />
                                </tr>
                              </tfoot>
                            )}
                          </table>
                        </div>
                      </section>

                      {/* 10. 2-COL GRID 3: LUCRATIVIDADE POR PRODUTO + RANKING DE PRODUTOS */}
                      <div className="vgf-grid-2">
                        <section className="vgf-card">
                          <div className="vgf-card-head">
                            <div>
                              <span className="vgf-kick">Margem por SKU</span>
                              <h2 className="vgf-card-title">Lucratividade por Produto</h2>
                            </div>
                            {!hasCost && (
                              <button type="button" className="vgf-btn2 vgf-btn-sm" onClick={() => { setAdminTab('estoque'); window.scrollTo(0, 0); }}>
                                Definir custos
                              </button>
                            )}
                          </div>

                          {prodLucList.length === 0 ? (
                            <div className="vgf-empty">Nenhuma venda confirmada neste período.</div>
                          ) : (
                            <div className="vgf-table-wrap">
                              <table className="vgf-table">
                                <thead>
                                  <tr>
                                    <th>Produto</th>
                                    <th style={{ textAlign: 'right' }}>Qtd</th>
                                    <th style={{ textAlign: 'right' }}>Receita</th>
                                    <th style={{ textAlign: 'right' }}>CMV</th>
                                    <th style={{ textAlign: 'right' }}>Lucro</th>
                                    <th style={{ textAlign: 'right' }}>Margem</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {prodLucList.map(p => {
                                    const lucro = p.rev - p.cogs;
                                    const margem = p.rev > 0 && p.cogs > 0 ? Math.round((lucro / p.rev) * 100) : null;
                                    return (
                                      <tr key={p.name}>
                                        <td style={{ fontWeight: 600 }}>{p.name}</td>
                                        <td className="num" style={{ color: '#8fa9b6' }}>×{p.qty}</td>
                                        <td className="num">{fmt(Math.round(p.rev))}</td>
                                        {p.custo > 0 ? (
                                          <>
                                            <td className="num" style={{ color: '#ff7b89' }}>{fmt(Math.round(p.cogs))}</td>
                                            <td className="num" style={{ color: lucro >= 0 ? '#00e5c3' : '#ff7b89', fontWeight: 700 }}>
                                              {fmt(Math.round(lucro))}
                                            </td>
                                            <td className="num">
                                              <span className={`vgf-pill ${margem >= 30 ? 'ok' : margem >= 15 ? 'warn' : 'err'}`}>
                                                {margem}%
                                              </span>
                                            </td>
                                          </>
                                        ) : (
                                          <td colSpan={3} style={{ textAlign: 'right', color: '#6f8b9a', fontSize: 12 }}>
                                            custo não definido
                                          </td>
                                        )}
                                      </tr>
                                    );
                                  })}
                                </tbody>
                              </table>
                            </div>
                          )}
                        </section>

                        <section className="vgf-card">
                          <div className="vgf-card-head">
                            <div>
                              <span className="vgf-kick">Volume de Vendas</span>
                              <h2 className="vgf-card-title">Ranking de Produtos</h2>
                            </div>
                            <span className="vgf-card-meta">{allRankList.length} SKU{allRankList.length !== 1 ? 's' : ''}</span>
                          </div>

                          {allRankList.length === 0 ? (
                            <div className="vgf-empty">Nenhum pedido registrado neste período.</div>
                          ) : (
                            <div className="vgf-rank-list">
                              {allRankList.map(([name, rev], i) => (
                                <div className="vgf-rank-row" key={name}>
                                  <span className="vgf-rank-pos">#{i + 1}</span>
                                  <span className="vgf-rank-name">{name}</span>
                                  <div className="vgf-bar-track">
                                    <div className="vgf-bar-fill ac" style={{ width: `${Math.round((rev / allMaxRev) * 100)}%` }} />
                                  </div>
                                  <span style={{ fontFamily: "'Space Mono',monospace", fontSize: 12, color: '#8fa9b6', textAlign: 'right' }}>
                                    ×{allProdQty[name]}
                                  </span>
                                  <span style={{ fontFamily: "'Space Mono',monospace", fontSize: 12.5, color: '#00e5c3', fontWeight: 700, textAlign: 'right', whiteSpace: 'nowrap' }}>
                                    {fmt(rev)}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                        </section>
                      </div>

                      {/* 11A. IMPORTAÇÕES — CUSTO vs RECEITA RECUPERADA */}
                      {amImportHistory.length > 0 && (
                        <section className="vgf-card">
                          <div className="vgf-card-head">
                            <div>
                              <span className="vgf-kick">Lotes &amp; Reposição</span>
                              <h2 className="vgf-card-title">Importações — Custo vs Receita Recuperada</h2>
                            </div>
                            <span className="vgf-card-meta">
                              Investido: <strong style={{ color: '#ff7b89' }}>{fmt2(totalImportCost)}</strong> · Recuperado:{' '}
                              <strong style={{ color: confirmed >= totalImportCost ? '#00e5c3' : '#ffc46b' }}>
                                {totalImportCost > 0 ? Math.round((confirmed / totalImportCost) * 100) : 0}%
                              </strong>
                            </span>
                          </div>

                          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                            {amImportHistory.map(h => {
                              const totalCusto = calcImportCostBrl(h);
                              const st = h.status || 'aguardando';
                              const pillCls = st === 'entregue' ? 'ok' : st === 'em_transito' ? 'info' : st === 'apreendida' ? 'err' : 'warn';

                              const lotSkus = (h.items || []).map(it => (it.sku || '').toUpperCase()).filter(Boolean);
                              const lotProds = products.filter(p => lotSkus.includes((p.sku || '').toUpperCase()));
                              const lotProdIds = new Set(lotProds.map(p => p.id));
                              const receitaLote = confirmedOrds.reduce((s, o) => {
                                const items = o._items && o._items.length ? o._items : [{ peptideId: o.peptideId, qty: o.qty || 1 }];
                                return s + items.reduce((s2, it) => {
                                  if (!lotProdIds.has(it.peptideId)) return s2;
                                  const p = products.find(x => x.id === it.peptideId);
                                  return s2 + (p ? p.price * (it.qty || 1) : 0);
                                }, 0);
                              }, 0);
                              const saldo = receitaLote - totalCusto;
                              const pct = totalCusto > 0 ? Math.round((receitaLote / totalCusto) * 100) : 0;
                              const barW = Math.min(100, pct);

                              return (
                                <div key={h.id} className="vgf-lot">
                                  <div className="vgf-lot-top">
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                                      <span style={{ fontFamily: "'Space Mono',monospace", fontSize: 12.5, color: '#00e5c3', fontWeight: 700 }}>{h.date}</span>
                                      {h.label && <span style={{ fontSize: 13, fontWeight: 600 }}>{h.label}</span>}
                                      <span className={`vgf-pill ${pillCls}`}>{st}</span>
                                    </div>
                                    <span style={{ fontFamily: "'Space Mono',monospace", fontSize: 13.5, fontWeight: 700, color: saldo >= 0 ? '#00e5c3' : '#ff7b89' }}>
                                      {fmtSigned2(saldo, true)}
                                    </span>
                                  </div>

                                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontFamily: "'Space Mono',monospace", flexWrap: 'wrap', gap: 6 }}>
                                      <span style={{ color: '#8fa9b6' }}>
                                        Recuperado:{' '}
                                        <strong style={{ color: pct >= 100 ? '#00e5c3' : '#ffc46b' }}>
                                          {fmt2(receitaLote)} ({pct}%)
                                        </strong>
                                      </span>
                                      <span style={{ color: '#ff7b89' }}>Custo: {fmt2(totalCusto)}</span>
                                    </div>
                                    <div className="vgf-bar-track" style={{ background: '#0a1219' }}>
                                      <div className={`vgf-bar-fill ${pct >= 100 ? 'ac' : 'warn'}`} style={{ width: `${barW}%` }} />
                                    </div>
                                  </div>

                                  <div className="vgf-tags">
                                    {(h.items || []).map((it, i) => (
                                      <span key={i} className="vgf-pill">
                                        {it.sku} ×{it.vials || ((it.boxes || 0) * 10)} vials
                                      </span>
                                    ))}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </section>
                      )}

                      {/* 11B. ESTOQUE EM TRÂNSITO */}
                      {transitList.length > 0 && (
                        <section className="vgf-card">
                          <div className="vgf-card-head">
                            <div>
                              <span className="vgf-kick">Chegando no Estoque</span>
                              <h2 className="vgf-card-title">Estoque em Trânsito</h2>
                            </div>
                            <span className="vgf-card-meta">
                              Estimado: <strong style={{ color: '#ffc46b' }}>{fmt(Math.round(transitTotalRev))}</strong> · {transitTotalVials.toLocaleString('pt-BR')} vials
                            </span>
                          </div>

                          <div className="vgf-table-wrap">
                            <table className="vgf-table">
                              <thead>
                                <tr>
                                  <th>SKU</th>
                                  <th>Produto</th>
                                  <th style={{ textAlign: 'right' }}>Vials</th>
                                  <th style={{ textAlign: 'right' }}>Faturamento Estimado</th>
                                </tr>
                              </thead>
                              <tbody>
                                {transitList.map(t => (
                                  <tr key={t.sku}>
                                    <td><span className="vgf-pill warn">{t.sku}</span></td>
                                    <td style={{ fontWeight: 600 }}>{t.name}</td>
                                    <td className="num" style={{ color: '#00e5c3' }}>×{t.vials}</td>
                                    <td className="num" style={{ color: '#e2eaf0', fontWeight: 700 }}>{fmt(Math.round(t.rev))}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </section>
                      )}

                      {/* 11C. PRÉ-ORDERS (CONVERSÃO & PROJEÇÃO) + 11D. PERDAS (APREENSÃO / EXTRAVIO) */}
                      <div className="vgf-grid-2">
                        <section className="vgf-card">
                          <div className="vgf-card-head">
                            <div>
                              <span className="vgf-kick">Demanda Futura</span>
                              <h2 className="vgf-card-title">Pré-Orders — Conversão &amp; Projeção</h2>
                            </div>
                            <span className="vgf-card-meta" style={{ color: '#00e5c3', fontWeight: 700 }}>
                              {taxaConversao}% conversão
                            </span>
                          </div>

                          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                            <div className="vgf-bar-track">
                              <div className="vgf-bar-fill ac" style={{ width: `${taxaConversao}%` }} />
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#8fa9b6', flexWrap: 'wrap', gap: 8 }}>
                              <span>Convertidas: <strong style={{ color: '#00e5c3' }}>{poConcluidas}</strong></span>
                              <span>Abertas / expiradas: <strong>{poTotal - poConcluidas}</strong></span>
                              <span>Projeção: <strong style={{ color: '#e2eaf0' }}>{fmt(preorderProj)}</strong></span>
                            </div>
                          </div>

                          {Object.keys(poByProd).length === 0 ? (
                            <div className="vgf-empty">Nenhuma reserva de pré-order neste período.</div>
                          ) : (
                            <div className="vgf-table-wrap">
                              <table className="vgf-table">
                                <thead>
                                  <tr>
                                    <th>Produto</th>
                                    <th style={{ textAlign: 'right' }}>Reservas</th>
                                    <th style={{ textAlign: 'right' }}>Projeção (R$)</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {Object.entries(poByProd).sort((a, b) => b[1].proj - a[1].proj).map(([name, { qty, proj }]) => (
                                    <tr key={name}>
                                      <td style={{ fontWeight: 600 }}>{name}</td>
                                      <td className="num" style={{ color: '#8fa9b6' }}>{qty}</td>
                                      <td className="num" style={{ color: '#ffc46b', fontWeight: 700 }}>{fmt(proj)}</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          )}
                        </section>

                        {(apreendidasList.length > 0 || extraviadoOrds.length > 0) && (
                          <section className="vgf-card" style={{ borderColor: 'rgba(255,123,137,.22)' }}>
                            <div className="vgf-card-head">
                              <div>
                                <span className="vgf-kick" style={{ color: '#ff7b89' }}>Ocorrências</span>
                                <h2 className="vgf-card-title">Perdas — Apreensão &amp; Extravio</h2>
                              </div>
                              <span className="vgf-card-meta" style={{ color: '#ff7b89', fontWeight: 700 }}>
                                {fmt2(totalPerdas)}
                              </span>
                            </div>

                            {apreendidasList.length > 0 && (
                              <div className="vgf-lot">
                                <div className="vgf-lot-top">
                                  <span className="vgf-pill err">
                                    Apreensão Alfandegária ({apreendidasList.length})
                                  </span>
                                  <strong style={{ fontFamily: "'Space Mono',monospace", fontSize: 13, color: '#ff7b89' }}>
                                    {fmt(Math.round(perdaApreensao))}
                                  </strong>
                                </div>
                                {apreendidasList.map(h => {
                                  const custo = calcImportCostBrl(h);
                                  return (
                                    <div key={h.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, fontFamily: "'Space Mono',monospace", gap: 8 }}>
                                      <span style={{ color: '#8fa9b6' }}>{h.label || h.date} · {h.date}</span>
                                      <span style={{ color: '#ff7b89', fontWeight: 700 }}>{fmt(Math.round(custo))}</span>
                                    </div>
                                  );
                                })}
                              </div>
                            )}

                            {extraviadoOrds.length > 0 && (
                              <div className="vgf-lot">
                                <div className="vgf-lot-top">
                                  <span className="vgf-pill err">
                                    Pedidos Extraviados ({extraviadoOrds.length})
                                  </span>
                                  <strong style={{ fontFamily: "'Space Mono',monospace", fontSize: 13, color: '#ff7b89' }}>
                                    {fmt2(perdaExtravioRevenue)}
                                  </strong>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, fontFamily: "'Space Mono',monospace" }}>
                                  <span style={{ color: '#8fa9b6' }}>Faturamento perdido</span>
                                  <span style={{ color: '#ff9aa6' }}>{fmt2(perdaExtravioRevenue)}</span>
                                </div>
                                {hasCost && perdaExtravioCogs > 0 && (
                                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, fontFamily: "'Space Mono',monospace" }}>
                                    <span style={{ color: '#8fa9b6' }}>CMV (frascos perdidos)</span>
                                    <span style={{ color: '#ff7b89', fontWeight: 700 }}>{fmt2(perdaExtravioCogs)}</span>
                                  </div>
                                )}
                              </div>
                            )}
                          </section>
                        )}
                      </div>
                    </div>
                  );
                }}
              </VanguardFinanceState>
            )}
