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
                    lucroLiq,
                    margemMedia,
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

                  const periodLabel = adminMonthKey ? adminMonthLabel(adminMonthKey) : 'Todos os meses';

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
                  async function addDespesa() {
                    const v = parseFloat(despesaForm.valor);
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

                  // Frete manual (Motoboy / Outro) — grava em shippingCosts[order.id] para não duplicar R$60 de PIX
                  const freightOrderCandidates = [...confirmedOrds].sort((a, b) => {
                    const aHas = shippingCosts[a.id] ? 1 : 0;
                    const bHas = shippingCosts[b.id] ? 1 : 0;
                    if (aHas !== bHas) return aHas - bHas;
                    return String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
                  });

                  function addManualFreight() {
                    const oid = freightForm.orderId;
                    const costNum = parseFloat(String(freightForm.cost || '').replace(',', '.'));
                    if (!oid) { showToast('Selecione o pedido', 'error'); return; }
                    if (isNaN(costNum) || costNum <= 0) { showToast('Informe um valor de frete válido', 'error'); return; }
                    const carrier = (freightForm.carrier || '').trim() || 'Motoboy';
                    const dt = (freightForm.date || '').trim() || new Date().toLocaleDateString('pt-BR');
                    const next = {
                      ...shippingCosts,
                      [oid]: { cost: costNum, carrier, orderId: oid, date: dt },
                    };
                    persistShippingCosts(next);
                    setFreightForm(f => ({ ...f, orderId: '', cost: '' }));
                    showToast('Frete manual registrado ✓', 'success');
                  }

                  function removeShippingCost(orderKey, entry) {
                    const info = `${entry.carrier || 'Frete'} · ${hideBal ? 'R$ ••••••' : 'R$ ' + (Number(entry.cost) || 0).toFixed(2)}`;
                    if (!window.confirm(`Remover o frete registrado (${info})?`)) return;
                    const next = { ...shippingCosts };
                    delete next[orderKey];
                    persistShippingCosts(next);
                    showToast('Frete removido', 'info');
                  }

                  const filteredDespesas = catFilter === 'all'
                    ? amDespesas
                    : amDespesas.filter(d => (EXPENSE_CATEGORIES_VG[d.categoria] ? d.categoria : 'outros') === catFilter);
                  const filteredDespTotal = filteredDespesas.reduce((s, d) => s + (parseFloat(d.valor) || 0), 0);

                  const recentMonthly = monthlySeries.slice(-12);
                  const maxMonthlyVal = Math.max(1, ...recentMonthly.map(m => Math.max(m.receita, m.custos)));
                  const maxCatCost = Math.max(1, ...costsByCategory.map(c => c.amount));

                  const inpStyle = { background: 'var(--bg2)', border: '1px solid var(--border)', borderRadius: 6, padding: '7px 10px', color: 'var(--text)', fontSize: '0.8rem', width: '100%' };

                  return (
                    <>
                      {/* ── TOOLBAR FINANCEIRO ── */}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 14, padding: '10px 14px', background: 'rgba(0,229,195,0.04)', border: '1px solid rgba(0,229,195,0.18)', borderRadius: 12 }}>
                        <div>
                          <div style={{ fontFamily: "'Space Mono',monospace", fontSize: '0.58rem', color: 'var(--accent)', letterSpacing: '1.5px', textTransform: 'uppercase' }}>CONTROLADORIA · {periodLabel}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--muted)', marginTop: 2 }}>
                            {confirmedOrds.length} pedido{confirmedOrds.length !== 1 ? 's' : ''} confirmado{confirmedOrds.length !== 1 ? 's' : ''} · {amDespesas.length} despesa{amDespesas.length !== 1 ? 's' : ''} manua{amDespesas.length !== 1 ? 'is' : 'l'}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={exportarDreCsv}
                          style={{ padding: '8px 16px', background: 'var(--accent)', border: 'none', borderRadius: 8, color: '#000', fontWeight: 700, fontSize: '0.72rem', cursor: 'pointer', fontFamily: "'Space Mono',monospace", whiteSpace: 'nowrap', display: 'inline-flex', alignItems: 'center', gap: 6 }}
                        >
                          ⬇ Exportar DRE (CSV)
                        </button>
                      </div>

                      {/* ── DRE EM CASCATA ── */}
                      <div style={{ background: 'rgba(0,0,0,0.28)', border: '1px solid rgba(0,229,195,0.25)', borderRadius: 14, padding: '16px 20px', marginBottom: 20 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
                          <div style={{ fontFamily: "'Space Mono',monospace", fontSize: '0.62rem', color: 'var(--accent)', letterSpacing: '1.5px' }}>💼 DRE EM CASCATA — RESULTADO OPERACIONAL</div>
                          <span style={{ fontFamily: "'Space Mono',monospace", fontSize: '0.62rem', color: 'var(--muted)' }}>
                            Despesas totais: <strong style={{ color: '#ffa040' }}>{fmt2(totalDespesas)}</strong>
                          </span>
                        </div>

                        {/* (+) Receita Bruta */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', padding: '7px 0', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                          <div>
                            <span style={{ fontSize: '0.82rem', color: 'var(--text)', fontWeight: 600 }}>(+) Receita Bruta Confirmada</span>
                            <span style={{ display: 'block', fontSize: '0.62rem', color: 'var(--muted)', marginTop: 1 }}>
                              Pago + Enviado + Entregue ({confirmedOrds.length} pedido{confirmedOrds.length !== 1 ? 's' : ''})
                            </span>
                          </div>
                          <span style={{ fontFamily: "'Space Mono',monospace", fontSize: '0.84rem', color: receitaBruta > 0 ? '#4cffb0' : 'var(--muted)', fontWeight: 700 }}>
                            {receitaBruta > 0 ? `+ ${fmt2(receitaBruta)}` : '—'}
                          </span>
                        </div>

                        {/* (-) CMV / Importações */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', padding: '7px 0', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                          <div>
                            <span style={{ fontSize: '0.8rem', color: 'var(--text)' }}>
                              {hasCost ? '(-) CMV — custo das mercadorias vendidas' : '(-) Custo de importações (total lotes)'}
                            </span>
                            <span style={{ display: 'block', fontSize: '0.6rem', color: 'var(--muted)', marginTop: 1 }}>
                              {hasCost
                                ? (totalImportCost > 0 ? '✓ Custo/vial reflete importações — veja breakdown abaixo' : 'Baseado no custo por vial dos produtos')
                                : (totalImportCost === 0 ? 'Nenhuma importação registrada ainda' : `${amImportHistory.length} lote(s) no período`)}
                            </span>
                          </div>
                          <span style={{ fontFamily: "'Space Mono',monospace", fontSize: '0.8rem', color: cmvOuImport > 0 ? '#ff5050' : 'var(--muted)', fontWeight: 700 }}>
                            {cmvOuImport > 0 ? `- ${fmt2(cmvOuImport)}` : '—'}
                          </span>
                        </div>

                        {/* (=) SUBTOTAL: LUCRO BRUTO */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', padding: '9px 12px', margin: '6px -12px', background: 'rgba(0,229,195,0.06)', borderTop: '1px solid rgba(0,229,195,0.18)', borderBottom: '1px solid rgba(0,229,195,0.18)', borderRadius: 8 }}>
                          <div>
                            <span style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text)' }}>(=) Lucro Bruto</span>
                            <span style={{ display: 'block', fontSize: '0.62rem', color: lucroBruto >= 0 ? 'var(--accent)' : '#ff5050', fontFamily: "'Space Mono',monospace", marginTop: 1 }}>
                              Margem Bruta: {margemBrutaPct.toFixed(1)}%
                            </span>
                          </div>
                          <span style={{ fontFamily: "'Space Mono',monospace", fontSize: '0.9rem', fontWeight: 700, color: lucroBruto >= 0 ? '#4cffb0' : '#ff5050' }}>
                            {fmtSigned2(lucroBruto)}
                          </span>
                        </div>

                        {/* (-) Logística ME + PIX */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', padding: '7px 0', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                          <div>
                            <span style={{ fontSize: '0.8rem', color: 'var(--text)' }}>(-) Logística — Envios ME/Manual + Frete PIX</span>
                            <span style={{ display: 'block', fontSize: '0.6rem', color: 'var(--muted)', marginTop: 1 }}>
                              Envios registrados: {fmt2(totalFreteEnvio)} · PIX absorvido ({pixOrdsAbsorvidos.length} de {pixOrdsConfirmed.length} PIX × {fmt(freteFixoPix)} sem frete): {fmt2(totalFretePixAbsorvido)}
                            </span>
                          </div>
                          <span style={{ fontFamily: "'Space Mono',monospace", fontSize: '0.8rem', color: totalLogistica > 0 ? '#ffa040' : 'var(--muted)', fontWeight: 700 }}>
                            {totalLogistica > 0 ? `- ${fmt2(totalLogistica)}` : '—'}
                          </span>
                        </div>

                        {/* (-) Taxas MP */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', padding: '7px 0', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                          <div>
                            <span style={{ fontSize: '0.8rem', color: 'var(--text)' }}>(-) Taxas Mercado Pago</span>
                            <span style={{ display: 'block', fontSize: '0.6rem', color: 'var(--muted)', marginTop: 1 }}>Estimado por tipo de pagamento (PIX isento)</span>
                          </div>
                          <span style={{ fontFamily: "'Space Mono',monospace", fontSize: '0.8rem', color: totalTaxasMP > 0 ? '#ffa040' : 'var(--muted)', fontWeight: 700 }}>
                            {totalTaxasMP > 0 ? `- ${fmt2(totalTaxasMP)}` : '—'}
                          </span>
                        </div>

                        {/* (-) Despesas Manuais */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', padding: '7px 0', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                          <div>
                            <span style={{ fontSize: '0.8rem', color: 'var(--text)' }}>(-) Despesas Manuais</span>
                            <span style={{ display: 'block', fontSize: '0.6rem', color: 'var(--muted)', marginTop: 1 }}>
                              {amDespesas.length === 0 ? (adminMonthKey ? 'Nenhuma neste mês' : 'Nenhuma lançada ainda') : `${amDespesas.length} lançamento${amDespesas.length !== 1 ? 's' : ''} no período`}
                            </span>
                          </div>
                          <span style={{ fontFamily: "'Space Mono',monospace", fontSize: '0.8rem', color: totalDespManuais > 0 ? '#ffa040' : 'var(--muted)', fontWeight: 700 }}>
                            {totalDespManuais > 0 ? `- ${fmt2(totalDespManuais)}` : '—'}
                          </span>
                        </div>

                        {/* (-) Perdas */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', padding: '7px 0', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                          <div>
                            <span style={{ fontSize: '0.8rem', color: 'var(--text)' }}>(-) Perdas (Extravio / Apreensão)</span>
                            <span style={{ display: 'block', fontSize: '0.6rem', color: 'var(--muted)', marginTop: 1 }}>
                              {totalPerdas > 0
                                ? `Extravio CMV: ${fmt2(perdaExtravioCogs)}${hasCost && perdaApreensao > 0 ? ` · Apreensão: ${fmt2(perdaApreensao)}` : ''}`
                                : (!hasCost && perdaApreensao > 0 ? 'Apreensões já contabilizadas no custo total de importações' : 'Nenhuma perda registrada no período')}
                            </span>
                          </div>
                          <span style={{ fontFamily: "'Space Mono',monospace", fontSize: '0.8rem', color: totalPerdas > 0 ? '#ff6b81' : 'var(--muted)', fontWeight: 700 }}>
                            {totalPerdas > 0 ? `- ${fmt2(totalPerdas)}` : '—'}
                          </span>
                        </div>

                        {/* (=) TOTAL: LUCRO LÍQUIDO OPERACIONAL */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', padding: '12px 0 0', marginTop: 4 }}>
                          <div>
                            <span style={{ fontFamily: "'Syne',sans-serif", fontSize: '1.02rem', fontWeight: 800, color: 'var(--text)' }}>(=) LUCRO LÍQUIDO OPERACIONAL</span>
                            <span style={{ display: 'block', fontSize: '0.64rem', color: 'var(--muted)', marginTop: 2 }}>
                              Receita confirmada menos CMV/importações, logística, taxas, despesas e perdas
                            </span>
                          </div>
                          <div style={{ textAlign: 'right' }}>
                            <span style={{ fontFamily: "'Space Mono',monospace", fontSize: '1.15rem', fontWeight: 700, color: lucroOperacional >= 0 ? '#4cffb0' : '#ff5050' }}>
                              {fmtSigned2(lucroOperacional)}
                            </span>
                            <span style={{ display: 'block', fontSize: '0.7rem', color: lucroOperacional >= 0 ? '#4cffb0' : '#ff5050', fontFamily: "'Space Mono',monospace" }}>
                              {margemOperacionalPct.toFixed(1)}% de margem líquida
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* ── ANALYTICS 2 COLUNAS: EVOLUÇÃO MENSAL + DISTRIBUIÇÃO DE CUSTOS ── */}
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: 16, marginBottom: 20 }}>
                        {/* Coluna 1: Evolução Mensal */}
                        <div style={{ background: 'rgba(0,0,0,0.22)', border: '1px solid var(--border)', borderRadius: 14, padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 12 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8, flexWrap: 'wrap' }}>
                            <div>
                              <div style={{ fontFamily: "'Space Mono',monospace", fontSize: '0.58rem', color: 'var(--accent)', letterSpacing: '1.5px', textTransform: 'uppercase' }}>📈 EVOLUÇÃO MENSAL</div>
                              <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text)', marginTop: 2 }}>Receita vs Custos vs Lucro</div>
                            </div>
                            <div style={{ display: 'flex', gap: 10, fontSize: '0.64rem', color: 'var(--muted)', fontFamily: "'Space Mono',monospace" }}>
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                                <span style={{ width: 8, height: 8, borderRadius: 2, background: 'var(--accent)', display: 'inline-block' }} />Receita
                              </span>
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                                <span style={{ width: 8, height: 8, borderRadius: 2, background: '#ffa040', display: 'inline-block' }} />Custos
                              </span>
                            </div>
                          </div>

                          {recentMonthly.length === 0 ? (
                            <div style={{ fontSize: '0.78rem', color: 'var(--muted)', padding: '12px 0' }}>Nenhuma movimentação mensal registrada ainda.</div>
                          ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                              {recentMonthly.map(pt => {
                                const revW = Math.round((pt.receita / maxMonthlyVal) * 100);
                                const costW = Math.round((pt.custos / maxMonthlyVal) * 100);
                                const isSel = adminMonthKey && pt.monthKey === adminMonthKey;
                                return (
                                  <div key={pt.monthKey} style={{ padding: '10px 12px', borderRadius: 10, background: isSel ? 'rgba(0,229,195,0.06)' : 'rgba(255,255,255,0.02)', border: `1px solid ${isSel ? 'rgba(0,229,195,0.35)' : 'rgba(255,255,255,0.06)'}` }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6, gap: 8, flexWrap: 'wrap' }}>
                                      <span style={{ fontFamily: "'Space Mono',monospace", fontSize: '0.72rem', fontWeight: 700, color: isSel ? 'var(--accent)' : 'var(--text)' }}>{pt.label}</span>
                                      <span style={{ fontFamily: "'Space Mono',monospace", fontSize: '0.68rem', color: 'var(--muted)' }}>
                                        Lucro: <strong style={{ color: pt.lucro >= 0 ? '#4cffb0' : '#ff5050' }}>{fmtSigned2(pt.lucro, true)}</strong>
                                      </span>
                                    </div>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                        <div style={{ flex: 1, height: 7, borderRadius: 4, background: 'rgba(255,255,255,0.06)', overflow: 'hidden' }}>
                                          <div style={{ height: '100%', width: `${revW}%`, borderRadius: 4, background: 'linear-gradient(90deg, var(--accent), #4cffb0)', transition: 'width 0.4s' }} />
                                        </div>
                                        <span style={{ fontFamily: "'Space Mono',monospace", fontSize: '0.64rem', color: '#4cffb0', minWidth: 82, textAlign: 'right' }}>{fmt2(pt.receita)}</span>
                                      </div>
                                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                        <div style={{ flex: 1, height: 7, borderRadius: 4, background: 'rgba(255,255,255,0.06)', overflow: 'hidden' }}>
                                          <div style={{ height: '100%', width: `${costW}%`, borderRadius: 4, background: 'linear-gradient(90deg, #ffa040, #ff6b6b)', transition: 'width 0.4s' }} />
                                        </div>
                                        <span style={{ fontFamily: "'Space Mono',monospace", fontSize: '0.64rem', color: '#ffa040', minWidth: 82, textAlign: 'right' }}>{fmt2(pt.custos)}</span>
                                      </div>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>

                        {/* Coluna 2: Distribuição de Custos por Categoria */}
                        <div style={{ background: 'rgba(0,0,0,0.22)', border: '1px solid var(--border)', borderRadius: 14, padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 12 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                            <div>
                              <div style={{ fontFamily: "'Space Mono',monospace", fontSize: '0.58rem', color: 'var(--accent)', letterSpacing: '1.5px', textTransform: 'uppercase' }}>📊 DISTRIBUIÇÃO DE CUSTOS</div>
                              <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text)', marginTop: 2 }}>Composição por Categoria</div>
                            </div>
                            <span style={{ fontFamily: "'Space Mono',monospace", fontSize: '0.68rem', color: '#ffa040', fontWeight: 700 }}>
                              {fmt2(totalDespesas)}
                            </span>
                          </div>

                          {costsByCategory.length === 0 ? (
                            <div style={{ fontSize: '0.78rem', color: 'var(--muted)', padding: '12px 0' }}>Nenhum custo ou despesa computado neste período.</div>
                          ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                              {costsByCategory.map(c => {
                                const barW = Math.max(3, Math.round((c.amount / maxCatCost) * 100));
                                return (
                                  <div key={c.key} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8, fontSize: '0.74rem' }}>
                                      <span style={{ color: 'var(--text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.icon} {c.label}</span>
                                      <span style={{ fontFamily: "'Space Mono',monospace", fontSize: '0.68rem', flexShrink: 0 }}>
                                        <strong style={{ color: c.color }}>{fmt2(c.amount)}</strong>{' '}
                                        <span style={{ color: 'var(--muted)' }}>({c.pct.toFixed(1)}%)</span>
                                      </span>
                                    </div>
                                    <div style={{ height: 6, borderRadius: 4, background: 'rgba(255,255,255,0.06)', overflow: 'hidden' }}>
                                      <div style={{ height: '100%', width: `${barW}%`, borderRadius: 4, background: c.color, transition: 'width 0.4s' }} />
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* ── SAQUE AUTOMÁTICO · ATENAS (src/novo/saque-admin.jsx) ── */}
                      <SaqueAtenasCard showToast={showToast} oculto={hideBal} alternaOculto={toggleHideBal} />

                      {/* ── BREAKDOWN IMPORTAÇÕES ── */}
                      {amImportHistory.length > 0 && (
                        <div style={{ marginBottom: 20 }}>
                          <div style={{ fontFamily: "'Space Mono',monospace", fontSize: '0.6rem', color: 'var(--muted)', letterSpacing: '1.5px', marginBottom: 10 }}>📦 IMPORTAÇÕES — CUSTO vs RECEITA RECUPERADA</div>
                          {amImportHistory.map(h => {
                            const totalCusto = calcImportCostBrl(h);
                            const st = h.status || 'aguardando';
                            const stColor = st === 'entregue' ? '#4ade80' : st === 'alfandega' ? '#ff9f43' : st === 'em_transito' ? '#78aaff' : st === 'apreendida' ? '#ff5050' : '#ffaa00';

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
                              <div key={h.id} style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border)', borderRadius: 10, padding: '12px 16px', marginBottom: 8 }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                    <span style={{ fontFamily: "'Space Mono',monospace", fontSize: '0.65rem', color: 'var(--accent)' }}>{h.date}</span>
                                    <span style={{ fontSize: '0.58rem', fontWeight: 700, padding: '1px 7px', borderRadius: 20, color: stColor, border: `1px solid ${stColor}`, background: `${stColor}18`, fontFamily: "'Space Mono',monospace" }}>{st}</span>
                                  </div>
                                  <span style={{ fontFamily: "'Space Mono',monospace", fontSize: '0.72rem', fontWeight: 700, color: saldo >= 0 ? '#4cffb0' : '#ff5050' }}>
                                    {hideBal ? '••••••' : (saldo >= 0 ? '+' : '') + saldo.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                                  </span>
                                </div>
                                <div style={{ marginBottom: 8 }}>
                                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.6rem', fontFamily: "'Space Mono',monospace", marginBottom: 3 }}>
                                    <span style={{ color: 'var(--muted)' }}>Recuperado: <strong style={{ color: pct >= 100 ? '#4cffb0' : '#ffaa00' }}>{fmt2(receitaLote)} ({pct}%)</strong></span>
                                    <span style={{ color: '#ff5050' }}>Custo: {fmt2(totalCusto)}</span>
                                  </div>
                                  <div style={{ height: 6, borderRadius: 4, background: 'rgba(255,255,255,0.06)', overflow: 'hidden' }}>
                                    <div style={{ height: '100%', width: `${barW}%`, borderRadius: 4, background: pct >= 100 ? '#4cffb0' : 'linear-gradient(90deg,#ffaa00,#ff8800)', transition: 'width 0.4s' }} />
                                  </div>
                                </div>
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                                  {(h.items || []).map((it, i) => (
                                    <span key={i} style={{ fontSize: '0.62rem', fontFamily: "'Space Mono',monospace", background: 'rgba(0,229,195,0.06)', border: '1px solid rgba(0,229,195,0.15)', borderRadius: 4, padding: '2px 7px', color: 'var(--muted)' }}>
                                      {it.sku} ×{it.vials || ((it.boxes || 0) * 10)} vials
                                    </span>
                                  ))}
                                </div>
                              </div>
                            );
                          })}
                          <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 8, borderTop: '1px solid var(--border)' }}>
                            <span style={{ fontFamily: "'Space Mono',monospace", fontSize: '0.72rem', color: '#ff5050', fontWeight: 700 }}>Total investido: {fmt2(totalImportCost)}</span>
                            <span style={{ fontFamily: "'Space Mono',monospace", fontSize: '0.72rem', color: confirmed >= totalImportCost ? '#4cffb0' : '#ffaa00', fontWeight: 700 }}>
                              Recuperado: {totalImportCost > 0 ? Math.round((confirmed / totalImportCost) * 100) : 0}%
                            </span>
                          </div>
                        </div>
                      )}

                      {/* ── DESPESAS MANUAIS & FRETES ── */}
                      <div style={{ marginBottom: 20 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
                          <div style={{ fontFamily: "'Space Mono',monospace", fontSize: '0.6rem', color: 'var(--muted)', letterSpacing: '1.5px' }}>📌 LANÇAR DESPESA</div>
                          <select
                            aria-label="Filtrar despesas por categoria"
                            value={catFilter}
                            onChange={e => setCatFilter(e.target.value)}
                            style={{ background: 'var(--bg2)', border: '1px solid var(--border)', borderRadius: 6, padding: '5px 10px', color: 'var(--text)', fontSize: '0.72rem', cursor: 'pointer' }}
                          >
                            <option value="all">Todas as categorias ({amDespesas.length})</option>
                            {Object.values(EXPENSE_CATEGORIES_VG).map(cat => (
                              <option key={cat.key} value={cat.key}>{cat.fullLabel}</option>
                            ))}
                          </select>
                        </div>

                        <div className="nva-wrapgrid" style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.9fr 105px 140px 95px auto', gap: 8, alignItems: 'flex-end', marginBottom: 10 }}>
                          <div>
                            <div style={{ fontSize: '0.6rem', color: 'var(--muted)', marginBottom: 3 }}>Descrição</div>
                            <input
                              style={inpStyle}
                              placeholder="ex: Embalagem bubble wrap"
                              value={despesaForm.desc || ''}
                              onChange={e => setDespesaForm(f => ({ ...f, desc: e.target.value }))}
                            />
                          </div>
                          <div>
                            <div style={{ fontSize: '0.6rem', color: 'var(--muted)', marginBottom: 3 }}>Fornecedor / Ref. (opcional)</div>
                            <input
                              style={inpStyle}
                              placeholder="ex: PackBR, Janoshik"
                              value={despesaForm.fornecedor || ''}
                              onChange={e => setDespesaForm(f => ({ ...f, fornecedor: e.target.value }))}
                            />
                          </div>
                          <div>
                            <div style={{ fontSize: '0.6rem', color: 'var(--muted)', marginBottom: 3 }}>Valor (R$)</div>
                            <input
                              style={inpStyle}
                              type="number"
                              min="0"
                              step="0.01"
                              placeholder="0.00"
                              value={despesaForm.valor || ''}
                              onChange={e => setDespesaForm(f => ({ ...f, valor: e.target.value }))}
                            />
                          </div>
                          <div>
                            <div style={{ fontSize: '0.6rem', color: 'var(--muted)', marginBottom: 3 }}>Categoria</div>
                            <select
                              style={inpStyle}
                              value={despesaForm.categoria || 'outros'}
                              onChange={e => setDespesaForm(f => ({ ...f, categoria: e.target.value }))}
                            >
                              {Object.values(EXPENSE_CATEGORIES_VG).map(cat => (
                                <option key={cat.key} value={cat.key}>{cat.fullLabel}</option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <div style={{ fontSize: '0.6rem', color: 'var(--muted)', marginBottom: 3 }}>Data</div>
                            <input
                              style={inpStyle}
                              value={despesaForm.data || ''}
                              onChange={e => setDespesaForm(f => ({ ...f, data: e.target.value }))}
                            />
                          </div>
                          <button
                            type="button"
                            onClick={addDespesa}
                            style={{ padding: '7px 16px', background: 'var(--accent)', border: 'none', borderRadius: 6, color: '#000', fontWeight: 700, fontSize: '0.72rem', cursor: 'pointer', fontFamily: "'Space Mono',monospace", whiteSpace: 'nowrap' }}
                          >
                            + Adicionar
                          </button>
                        </div>

                        {/* Lista de despesas manuais (filtrada por categoria) */}
                        {amDespesas.length > 0 && (
                          <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border)', borderRadius: 10, overflow: 'hidden' }}>
                            {filteredDespesas.length === 0 ? (
                              <div style={{ padding: '12px 14px', fontSize: '0.74rem', color: 'var(--muted)' }}>
                                Nenhuma despesa nesta categoria no período selecionado.
                              </div>
                            ) : filteredDespesas.map(d => {
                              const catInfo = EXPENSE_CATEGORIES_VG[d.categoria] || EXPENSE_CATEGORIES_VG.outros;
                              return (
                                <div key={d.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '9px 14px', borderBottom: '1px solid rgba(255,255,255,0.03)', fontSize: '0.78rem' }}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, minWidth: 0 }}>
                                    <span style={{ fontSize: '0.72rem', whiteSpace: 'nowrap' }}>{catInfo.fullLabel}</span>
                                    <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{d.desc}</span>
                                    <span style={{ fontFamily: "'Space Mono',monospace", fontSize: '0.62rem', color: 'var(--muted)', flexShrink: 0 }}>{d.data}</span>
                                  </div>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0, marginLeft: 12 }}>
                                    <span style={{ fontFamily: "'Space Mono',monospace", fontSize: '0.78rem', color: '#ff5050', fontWeight: 700 }}>
                                      {fmt2(parseFloat(d.valor) || 0)}
                                    </span>
                                    <button
                                      type="button"
                                      title="Excluir despesa"
                                      onClick={() => removeDespesa(d)}
                                      style={{ background: 'none', border: 'none', color: 'var(--muted)', cursor: 'pointer', fontSize: '0.85rem', padding: '2px 4px' }}
                                    >
                                      ✕
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                            <div style={{ padding: '8px 14px', background: 'rgba(255,80,80,0.04)', display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', fontFamily: "'Space Mono',monospace", flexWrap: 'wrap', gap: 6 }}>
                              <span style={{ color: 'var(--muted)' }}>
                                {catFilter === 'all'
                                  ? 'Total despesas manuais'
                                  : `Subtotal (${(EXPENSE_CATEGORIES_VG[catFilter] || {}).label || catFilter})`}
                              </span>
                              <span style={{ color: '#ff5050', fontWeight: 700 }}>
                                {fmt2(catFilter === 'all' ? totalDespManuais : filteredDespTotal)}
                                {catFilter !== 'all' && <span style={{ color: 'var(--muted)', fontWeight: 400 }}> / {fmt2(totalDespManuais)}</span>}
                              </span>
                            </div>
                          </div>
                        )}

                        {/* Perdas por apreensão alfandegária */}
                        {apreendidasList.length > 0 && (
                          <div style={{ marginTop: 10, padding: '10px 14px', background: 'rgba(255,80,80,0.06)', border: '1px solid rgba(255,80,80,0.25)', borderRadius: 10 }}>
                            <div style={{ fontSize: '0.6rem', color: '#ff5050', fontFamily: "'Space Mono',monospace", letterSpacing: '1.5px', marginBottom: 8 }}>🛃 PERDAS POR APREENSÃO — {apreendidasList.length} importaç{apreendidasList.length !== 1 ? 'ões' : 'ão'}</div>
                            {apreendidasList.map(h => {
                              const custo = calcImportCostBrl(h);
                              return (
                                <div key={h.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', fontFamily: "'Space Mono',monospace", marginBottom: 3 }}>
                                  <span style={{ color: 'var(--muted)' }}>{h.label || h.date} · {h.date}</span>
                                  <span style={{ color: '#ff5050', fontWeight: 700 }}>{fmt(Math.round(custo))}</span>
                                </div>
                              );
                            })}
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', fontFamily: "'Space Mono',monospace", marginTop: 6, paddingTop: 6, borderTop: '1px solid rgba(255,80,80,0.2)' }}>
                              <span style={{ color: 'var(--muted)' }}>Total apreendido (100% prejuízo)</span>
                              <span style={{ color: '#ff5050', fontWeight: 700 }}>{fmt(Math.round(perdaApreensao))}</span>
                            </div>
                          </div>
                        )}

                        {/* Perdas por extravio */}
                        {extraviadoOrds.length > 0 && (
                          <div style={{ marginTop: 10, padding: '10px 14px', background: 'rgba(255,80,80,0.06)', border: '1px solid rgba(255,80,80,0.25)', borderRadius: 10 }}>
                            <div style={{ fontSize: '0.6rem', color: '#ff5050', fontFamily: "'Space Mono',monospace", letterSpacing: '1.5px', marginBottom: 6 }}>⚠️ PERDAS POR EXTRAVIO — {extraviadoOrds.length} pedido{extraviadoOrds.length !== 1 ? 's' : ''}</div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', fontFamily: "'Space Mono',monospace" }}>
                              <span style={{ color: 'var(--muted)' }}>Faturamento perdido</span>
                              <span style={{ color: '#ff8080' }}>{fmt2(perdaExtravioRevenue)}</span>
                            </div>
                            {hasCost && perdaExtravioCogs > 0 && (
                              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', fontFamily: "'Space Mono',monospace", marginTop: 3 }}>
                                <span style={{ color: 'var(--muted)' }}>CMV (vials perdidos)</span>
                                <span style={{ color: '#ff5050', fontWeight: 700 }}>{fmt2(perdaExtravioCogs)}</span>
                              </div>
                            )}
                          </div>
                        )}

                        {/* Fretes ME & Frete Manual (Motoboy / Outro) */}
                        <div style={{ marginTop: 12, padding: '12px 14px', background: 'rgba(255,160,64,0.04)', border: '1px solid rgba(255,160,64,0.2)', borderRadius: 10 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
                            <div style={{ fontSize: '0.6rem', color: '#ffa040', fontFamily: "'Space Mono',monospace", letterSpacing: '1.2px' }}>
                              🏍️ FRETES REGISTRADOS (ME + MOTOBOY/OUTRO) — {fmt2(totalFreteEnvio)} total
                            </div>
                            <span style={{ fontSize: '0.6rem', color: 'var(--muted)' }}>
                              Vincular ao pedido evita duplicar R$ {freteFixoPix} no frete absorvido PIX
                            </span>
                          </div>

                          {/* Formulário rápido: Registrar frete manual */}
                          <div className="nva-wrapgrid" style={{ display: 'grid', gridTemplateColumns: '1.4fr 0.9fr 95px 95px auto', gap: 8, alignItems: 'flex-end', marginBottom: Object.keys(amShippingCosts).length > 0 ? 10 : 0 }}>
                            <div>
                              <div style={{ fontSize: '0.6rem', color: 'var(--muted)', marginBottom: 3 }}>Registrar frete manual · Pedido</div>
                              <select
                                style={inpStyle}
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
                            <div>
                              <div style={{ fontSize: '0.6rem', color: 'var(--muted)', marginBottom: 3 }}>Tipo / Transportadora</div>
                              <input
                                style={inpStyle}
                                placeholder="Motoboy, Uber Flash..."
                                value={freightForm.carrier}
                                onChange={e => setFreightForm(f => ({ ...f, carrier: e.target.value }))}
                              />
                            </div>
                            <div>
                              <div style={{ fontSize: '0.6rem', color: 'var(--muted)', marginBottom: 3 }}>Valor (R$)</div>
                              <input
                                style={inpStyle}
                                type="number"
                                min="0"
                                step="0.01"
                                placeholder="0.00"
                                value={freightForm.cost}
                                onChange={e => setFreightForm(f => ({ ...f, cost: e.target.value }))}
                              />
                            </div>
                            <div>
                              <div style={{ fontSize: '0.6rem', color: 'var(--muted)', marginBottom: 3 }}>Data</div>
                              <input
                                style={inpStyle}
                                value={freightForm.date}
                                onChange={e => setFreightForm(f => ({ ...f, date: e.target.value }))}
                              />
                            </div>
                            <button
                              type="button"
                              onClick={addManualFreight}
                              style={{ padding: '7px 14px', background: 'rgba(255,160,64,0.18)', border: '1px solid rgba(255,160,64,0.45)', borderRadius: 6, color: '#ffa040', fontWeight: 700, fontSize: '0.7rem', cursor: 'pointer', fontFamily: "'Space Mono',monospace", whiteSpace: 'nowrap' }}
                            >
                              + Frete Manual
                            </button>
                          </div>

                          {Object.keys(amShippingCosts).length > 0 && (
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                              {Object.entries(amShippingCosts).map(([oid, s]) => {
                                const linkedOrd = orders.find(o => o.id === (s.orderId || oid));
                                const codeTag = linkedOrd ? (linkedOrd._code || '#' + linkedOrd.id) + ' · ' : '';
                                return (
                                  <span key={oid} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.65rem', fontFamily: "'Space Mono',monospace", background: 'rgba(255,160,64,0.08)', border: '1px solid rgba(255,160,64,0.22)', borderRadius: 6, padding: '3px 8px', color: 'var(--muted)' }}>
                                    <span>{s.date} · {codeTag}{s.carrier} · <strong style={{ color: '#ffa040' }}>{hideBal ? 'R$ ••••••' : `R$${(Number(s.cost) || 0).toFixed(2)}`}</strong></span>
                                    <button
                                      type="button"
                                      title="Remover frete registrado"
                                      onClick={() => removeShippingCost(oid, s)}
                                      style={{ background: 'none', border: 'none', color: 'var(--muted)', cursor: 'pointer', fontSize: '0.72rem', padding: 0, lineHeight: 1 }}
                                    >
                                      ✕
                                    </button>
                                  </span>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Cards principais */}
                      <div className="fin-cards">
                        <div className="fin-card green">
                          <div className="fin-card-label">Faturamento Confirmado</div>
                          <div className="fin-card-value">{fmt(confirmed)}</div>
                          <div className="fin-card-sub">Pago + Enviado + Entregue</div>
                        </div>
                        <div className="fin-card yellow">
                          <div className="fin-card-label">Em Aberto</div>
                          <div className="fin-card-value">{fmt(pending)}</div>
                          <div className="fin-card-sub">{byStatus.pendente.count} pedido{byStatus.pendente.count !== 1 ? 's' : ''} pendente{byStatus.pendente.count !== 1 ? 's' : ''}</div>
                        </div>
                        {hasCost ? <>
                          <div className="fin-card" style={{ borderColor: 'rgba(76,255,176,0.3)', background: 'rgba(76,255,176,0.04)' }}>
                            <div className="fin-card-label">Lucro Líquido</div>
                            <div className="fin-card-value" style={{ color: lucroLiq >= 0 ? '#4cffb0' : '#ff5050' }}>{fmt(Math.round(lucroLiq))}</div>
                            <div className="fin-card-sub">CMV: {fmt(Math.round(cogs))}</div>
                          </div>
                          <div className="fin-card" style={{ borderColor: 'rgba(255,150,0,0.3)', background: 'rgba(255,150,0,0.04)' }}>
                            <div className="fin-card-label">Margem Média</div>
                            <div className="fin-card-value" style={{ color: '#ff9600' }}>{margemMedia}%</div>
                            <div className="fin-card-sub">Sobre faturamento confirmado</div>
                          </div>
                        </> : <>
                          <div className="fin-card purple">
                            <div className="fin-card-label">Projeção Pré-Orders</div>
                            <div className="fin-card-value">{fmt(preorderProj)}</div>
                            <div className="fin-card-sub">{amPreorders.length} reserva{amPreorders.length !== 1 ? 's' : ''} em fila</div>
                          </div>
                          <div className="fin-card blue">
                            <div className="fin-card-label">Ticket Médio</div>
                            <div className="fin-card-value">{fmt(ticket)}</div>
                            <div className="fin-card-sub">{totalOrds} pedido{totalOrds !== 1 ? 's' : ''} no total</div>
                          </div>
                        </>}
                      </div>

                      {/* Segunda linha quando há dados de custo */}
                      {hasCost && <div className="fin-cards" style={{ gridTemplateColumns: 'repeat(3,1fr)' }}>
                        <div className="fin-card purple">
                          <div className="fin-card-label">Projeção Pré-Orders</div>
                          <div className="fin-card-value">{fmt(preorderProj)}</div>
                          <div className="fin-card-sub">{amPreorders.length} reserva{amPreorders.length !== 1 ? 's' : ''} em fila</div>
                        </div>
                        <div className="fin-card blue">
                          <div className="fin-card-label">Ticket Médio</div>
                          <div className="fin-card-value">{fmt(ticket)}</div>
                          <div className="fin-card-sub">{totalOrds} pedido{totalOrds !== 1 ? 's' : ''} no total</div>
                        </div>
                        <div className="fin-card" style={{ borderColor: 'rgba(0,200,100,0.3)', background: 'rgba(0,200,100,0.04)' }}>
                          <div className="fin-card-label">Estoque em Caixa</div>
                          <div className="fin-card-value" style={{ color: '#00c864' }}>{fmt(Math.round(estoqueVendaTotal))}</div>
                          <div className="fin-card-sub" style={{ lineHeight: 1.6 }}>
                            <span style={{ color: '#ff7070' }}>Custo: {fmt(Math.round(estoqueValorizado))}</span><br />
                            <span style={{ color: '#4cffb0' }}>Lucro latente: {fmt(Math.round(estoqueLucroLatente))}</span>
                          </div>
                        </div>
                      </div>}

                      {/* Estoque em Trânsito */}
                      {transitList.length > 0 && (
                        <div className="fin-section">
                          <div className="fin-section-title">📦 Estoque em Trânsito (chegando)</div>
                          <div style={{ padding: '16px 20px', background: 'rgba(255,170,0,0.04)', border: '1px solid rgba(255,170,0,0.25)', borderRadius: 12 }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 14, paddingBottom: 12, borderBottom: '1px solid rgba(255,170,0,0.15)' }}>
                              <div>
                                <div style={{ fontSize: '0.62rem', color: 'var(--muted)', fontFamily: "'Space Mono',monospace", letterSpacing: '1.5px', marginBottom: 4 }}>FATURAMENTO ESTIMADO TOTAL</div>
                                <div style={{ fontFamily: "'Syne',sans-serif", fontSize: '1.6rem', fontWeight: 800, color: '#ffc107' }}>{fmt(Math.round(transitTotalRev))}</div>
                              </div>
                              <div style={{ textAlign: 'right' }}>
                                <div style={{ fontSize: '0.62rem', color: 'var(--muted)', fontFamily: "'Space Mono',monospace", letterSpacing: '1.5px', marginBottom: 4 }}>VIALS</div>
                                <div style={{ fontFamily: "'Space Mono',monospace", fontSize: '1.2rem', fontWeight: 700, color: 'var(--text)' }}>{transitTotalVials.toLocaleString('pt-BR')}</div>
                              </div>
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                              {transitList.map(t => (
                                <div key={t.sku} style={{ display: 'grid', gridTemplateColumns: 'auto 1fr auto auto', alignItems: 'center', gap: 12, fontSize: '0.78rem' }}>
                                  <span style={{ fontFamily: "'Space Mono',monospace", fontSize: '0.65rem', background: 'rgba(255,170,0,0.1)', border: '1px solid rgba(255,170,0,0.25)', borderRadius: 4, padding: '2px 7px', color: '#ffc107' }}>{t.sku}</span>
                                  <span style={{ color: 'var(--text)' }}>{t.name}</span>
                                  <span style={{ fontFamily: "'Space Mono',monospace", fontSize: '0.72rem', color: 'var(--accent)' }}>×{t.vials}</span>
                                  <span style={{ fontFamily: "'Space Mono',monospace", fontSize: '0.78rem', fontWeight: 700, color: '#4cffb0', minWidth: 90, textAlign: 'right' }}>{fmt(Math.round(t.rev))}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Por Status */}
                      <div className="fin-section">
                        <div className="fin-section-title">Por Status</div>
                        <div className="fin-status-grid">
                          {[{ status: 'pendente', emoji: '🟡', label: 'Pendente' }, { status: 'pago', emoji: '✅', label: 'Pago' }, { status: 'enviado', emoji: '📦', label: 'Enviado' }, { status: 'entregue', emoji: '🎉', label: 'Entregue' }, { status: 'extraviado', emoji: '⚠️', label: 'Extraviado' }].map(({ status, emoji, label }) => {
                            const isExtravio = status === 'extraviado';
                            const bucket = byStatus[status] || { count: 0, revenue: 0 };
                            return (
                              <div className="fin-status-card" key={status} style={isExtravio ? { borderColor: 'rgba(255,80,80,0.35)', background: 'rgba(255,80,80,0.04)' } : {}}>
                                <div className="fin-status-emoji">{emoji}</div>
                                <div className="fin-status-label" style={isExtravio ? { color: '#ff5050' } : {}}>{label}</div>
                                <div className="fin-status-count">{bucket.count}</div>
                                <div className="fin-status-revenue" style={isExtravio ? { color: '#ff5050' } : {}}>{fmt(bucket.revenue)}</div>
                                {isExtravio && hasCost && perdaExtravioCogs > 0 && <div style={{ fontSize: '0.62rem', color: '#ff8080', marginTop: 4, fontFamily: "'Space Mono',monospace" }}>Perda CMV: {fmt(Math.round(perdaExtravioCogs))}</div>}
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Lucratividade por Produto — só aparece quando há _custoVial */}
                      {hasCost && prodLucList.length > 0 && (
                        <div className="fin-section">
                          <div className="fin-section-title">Lucratividade por Produto</div>
                          {prodLucList.map(p => {
                            const lucro = p.rev - p.cogs;
                            const margem = p.rev > 0 && p.cogs > 0 ? Math.round((lucro / p.rev) * 100) : null;
                            return (
                              <div className="fin-luc-row" key={p.name}>
                                <div className="fin-luc-name">{p.name}</div>
                                <div className="fin-luc-qty">×{p.qty}</div>
                                <div className="fin-luc-rev">{fmt(Math.round(p.rev))}</div>
                                {p.custo > 0 ? <>
                                  <div className="fin-luc-custo">CMV {fmt(Math.round(p.cogs))}</div>
                                  <div className="fin-luc-lucro" style={{ color: lucro >= 0 ? '#4cffb0' : '#ff5050' }}>{fmt(Math.round(lucro))}</div>
                                  <div className="fin-luc-margem" style={{ color: margem >= 30 ? '#4cffb0' : margem >= 15 ? '#ffc107' : '#ff5050' }}>{margem}%</div>
                                </> : <div className="fin-luc-no-cost">custo não definido</div>}
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {/* Ranking de Produtos */}
                      <div className="fin-section">
                        <div className="fin-section-title">Ranking de Produtos</div>
                        {allRankList.length === 0
                          ? <div style={{ color: 'var(--muted)', fontSize: '0.85rem' }}>Nenhum pedido ainda</div>
                          : allRankList.map(([name, rev], i) => (
                            <div className="fin-rank-row" key={name}>
                              <div className="fin-rank-pos">#{i + 1}</div>
                              <div className="fin-rank-name">{name}</div>
                              <div className="fin-rank-bar-wrap"><div className="fin-rank-bar" style={{ width: `${(rev / allMaxRev) * 100}%` }} /></div>
                              <div className="fin-rank-qty">×{allProdQty[name]}</div>
                              <div className="fin-rank-rev">{fmt(rev)}</div>
                            </div>
                          ))
                        }
                      </div>

                      {/* Taxa de Conversão Pré-Orders */}
                      <div className="fin-section">
                        <div className="fin-section-title">Taxa de Conversão — Pré-Orders</div>
                        <div style={{ padding: '16px 20px', background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 12 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
                            <div style={{ flex: 1 }}>
                              <div style={{ height: 8, background: 'rgba(255,255,255,0.06)', borderRadius: 4, overflow: 'hidden' }}>
                                <div style={{ height: '100%', width: `${taxaConversao}%`, background: 'linear-gradient(90deg,var(--accent),#00ffd6)', borderRadius: 4, transition: 'width 0.6s ease' }} />
                              </div>
                              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, fontSize: '0.72rem', color: 'var(--muted)' }}>
                                <span>✅ {poConcluidas} convertidas</span>
                                <span>⏳ {poTotal - poConcluidas} abertas/expiradas</span>
                              </div>
                            </div>
                            <div style={{ fontFamily: "'Syne',sans-serif", fontSize: '2rem', fontWeight: 800, color: 'var(--accent)', minWidth: 70, textAlign: 'right' }}>{taxaConversao}%</div>
                          </div>
                        </div>
                      </div>

                      {/* Projeção Pré-Orders por Produto */}
                      <div className="fin-section">
                        <div className="fin-section-title">Projeção Pré-Orders por Produto</div>
                        {Object.keys(poByProd).length === 0
                          ? <div style={{ color: 'var(--muted)', fontSize: '0.85rem' }}>Nenhuma reserva ainda</div>
                          : Object.entries(poByProd).sort((a, b) => b[1].proj - a[1].proj).map(([name, { qty, proj }]) => (
                            <div className="fin-preorder-row" key={name}>
                              <div className="fin-preorder-name">{name}</div>
                              <div className="fin-preorder-qty">{qty} reserva{qty !== 1 ? 's' : ''}</div>
                              <div className="fin-preorder-proj">{fmt(proj)}</div>
                            </div>
                          ))
                        }
                      </div>

                      {/* Últimos 7 Dias */}
                      <div className="fin-section">
                        <div className="fin-section-title">Últimos 7 Dias</div>
                        <div className="fin-trend-grid">
                          {trendData.map((d, i) => (
                            <div className="fin-trend-day" key={i}>
                              <div className="fin-trend-val">{d.rev > 0 ? (hideBal ? 'R$ ••••••' : `R$${(d.rev / 1000).toFixed(1)}k`) : '-'}</div>
                              <div className="fin-trend-bar-wrap">
                                <div className="fin-trend-bar-fill" style={{ height: `${(d.rev / maxTrend) * 100}%` }} />
                              </div>
                              <div className="fin-trend-label">{d.label}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </>
                  );
                }}
              </VanguardFinanceState>
            )}
