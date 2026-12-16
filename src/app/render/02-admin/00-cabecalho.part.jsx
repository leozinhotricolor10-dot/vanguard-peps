// @fragmento do App() — render admin: abre a view admin, cadeado/login, cabeçalho e botões das abas. Antes: 00-casca-portal-manual.part.jsx | depois: 01-pedidos.part.jsx. Não é JS válido sozinho: tools/montar.js junta na ordem de src/manifest.json (esta linha é descartada).
          {/* ADMIN */}
          <div className={`view ${view==="admin"?"visible":""}`}>
            {!adminUnlocked ? (
              <div style={{textAlign:'center',padding:'60px 20px'}}>
                <div style={{fontSize:'3rem',marginBottom:16}}>🔒</div>
                <div style={{fontFamily:"'Syne',sans-serif",fontSize:'1.2rem',fontWeight:700,marginBottom:12}}>Acesso restrito</div>
                <div style={{color:'var(--muted)',fontSize:'0.85rem',marginBottom:24}}>Esta área é exclusiva para administradores.</div>
                <button onClick={handleAdminUnlock} style={{padding:'12px 32px',background:'var(--accent)',border:'none',borderRadius:10,color:'#000',fontWeight:700,cursor:'pointer',fontFamily:"'Space Mono',monospace",fontSize:'0.75rem',letterSpacing:'0.05em'}}>
                  🔑 ENTRAR COMO ADMIN
                </button>
              </div>
            ) : <>
            <div className="nva-topbar" style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:10,flexWrap:'wrap',marginBottom:0}}>
              <div>
                <div className="page-tag">▸ ADMINISTRADOR</div>
                <div className="page-title">{novoAdmin ? (NVA_ITEMS.find(i => i.id === nvaActive) || {}).label : 'Painel Admin'}</div>
              </div>
              {/* 🔔 Bell icon */}
              <div className="nva-topbar-acts" style={{position:'relative',marginTop:novoAdmin?0:8,display:'flex',gap:8,alignItems:'center'}}>
                {novoAdmin && <button className="nva-exit" onClick={()=>{ setView('catalog'); window.scrollTo(0,0); }}>← Loja</button>}
                <button
                  type="button"
                  onClick={() => setQuickExpenseOpen(true)}
                  title="Lançar gasto rápido"
                  style={{background:'var(--accent, #00e5c3)',border:'none',borderRadius:10,padding:'8px 13px',cursor:'pointer',color:'#04110e',fontWeight:700,fontSize:'0.78rem',fontFamily:"'DM Sans',sans-serif",lineHeight:1.15,whiteSpace:'nowrap',minHeight:36}}
                >+ Gasto</button>
                <button onClick={toggleHideBal} aria-label={hideBal ? 'Mostrar saldo' : 'Esconder saldo'} title={hideBal ? 'Mostrar saldo' : 'Esconder saldo'} style={{background:'var(--card)',border:'1px solid var(--border)',borderRadius:10,padding:'8px 13px',cursor:'pointer',color:'var(--text)',fontSize:'1.1rem',lineHeight:1}}>{hideBal ? '🙈' : '👁'}</button>
                <button
                  onClick={() => { setNotifOpen(o => { if (!o) markAllRead(); return !o; }); }}
                  style={{background:'var(--card)',border:'1px solid var(--border)',borderRadius:10,padding:'8px 13px',cursor:'pointer',color:'var(--text)',fontSize:'1.1rem',position:'relative',lineHeight:1}}>
                  🔔
                  {unreadCount > 0 && (
                    <span style={{position:'absolute',top:-6,right:-6,background:'#e74c3c',color:'#fff',borderRadius:'50%',fontSize:'0.6rem',fontWeight:700,minWidth:18,height:18,display:'flex',alignItems:'center',justifyContent:'center',fontFamily:"'Space Mono',monospace",padding:'0 3px'}}>
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </button>
                {notifOpen && (
                  <>
                  <div onClick={()=>setNotifOpen(false)} style={{position:'fixed',inset:0,zIndex:1999}} />
                  <div style={{position:'absolute',right:0,top:'calc(100% + 8px)',width:320,background:'var(--card)',border:'1px solid var(--border)',borderRadius:14,boxShadow:'0 8px 32px rgba(0,0,0,0.5)',zIndex:2000,maxHeight:440,display:'flex',flexDirection:'column'}}>
                    <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'11px 16px',borderBottom:'1px solid var(--border)',flexShrink:0}}>
                      <span style={{fontFamily:"'Space Mono',monospace",fontSize:'0.6rem',letterSpacing:'1.5px',textTransform:'uppercase',color:'var(--muted)'}}>NOTIFICAÇÕES</span>
                      <button onClick={clearNotifs} style={{background:'transparent',border:'none',cursor:'pointer',color:'var(--muted)',fontSize:'0.68rem',fontFamily:"'Space Mono',monospace",padding:0}}>Limpar tudo</button>
                    </div>
                    <div style={{overflowY:'auto',flex:1}}>
                      {notifs.length === 0 ? (
                        <div style={{padding:'28px 16px',textAlign:'center',color:'var(--muted)',fontSize:'0.8rem'}}>Nenhuma notificação</div>
                      ) : notifs.map(n => (
                        <div key={n.id} style={{padding:'11px 16px',borderBottom:'1px solid rgba(255,255,255,0.04)',background:n.read?'transparent':'rgba(0,229,195,0.04)',transition:'background 0.2s'}}>
                          <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',gap:8}}>
                            <div style={{flex:1,minWidth:0}}>
                              <div style={{fontSize:'0.8rem',fontWeight:600,marginBottom:2,lineHeight:1.3}}>{n.title}</div>
                              <div style={{fontSize:'0.72rem',color:'var(--muted)',lineHeight:1.4,wordBreak:'break-word'}}>{n.body}</div>
                            </div>
                            <div style={{fontSize:'0.6rem',color:'var(--muted)',fontFamily:"'Space Mono',monospace",whiteSpace:'nowrap',flexShrink:0,marginTop:2}}>{timeAgo(n.ts)}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                  </>
                )}
              </div>
            </div>

            {quickExpenseOpen && (() => {
              const QUICK_EXP_PRESETS = [
                { key: 'embalagem',    label: '📦 Caixas / Embalagem', desc: 'Caixas e embalagem' },
                { key: 'rotulos',      label: '🏷️ Rótulos / Adesivos',  desc: 'Rótulos e adesivos' },
                { key: 'frete_manual', label: '🏍️ Motoboy / Frete',     desc: 'Motoboy / Frete avulso' },
                { key: 'laboratorio',  label: '🧪 Insumos / Lab',       desc: 'Insumos laboratoriais' },
                { key: 'marketing',    label: '📣 Anúncios',            desc: 'Anúncios e marketing' },
                { key: 'operacional',  label: '⚙️ Outro',               desc: '' },
              ];
              const qInp = { width: '100%', boxSizing: 'border-box', padding: '10px 12px', borderRadius: 10, border: '1px solid rgba(0,229,195,0.18)', background: '#0f1c28', color: '#eaf4f7', fontSize: '0.88rem', fontFamily: "'DM Sans',sans-serif", outline: 'none' };
              const qLbl = { display: 'block', fontSize: '0.68rem', fontFamily: "'Space Mono',monospace", letterSpacing: '0.6px', textTransform: 'uppercase', color: '#8aa4b2', marginBottom: 5 };
              return (
                <div
                  className="vgf-qmodal-back"
                  onClick={() => setQuickExpenseOpen(false)}
                  onKeyDown={e => { if (e.key === 'Escape') setQuickExpenseOpen(false); }}
                  style={{ position: 'fixed', inset: 0, zIndex: 2600, background: 'rgba(3,8,12,0.78)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}
                >
                  <form
                    className="vgf-qmodal"
                    onClick={e => e.stopPropagation()}
                    onSubmit={submitQuickExpense}
                    style={{ width: '100%', maxWidth: 460, background: '#0a1219', border: '1px solid rgba(0,229,195,0.22)', borderRadius: 16, padding: 20, boxShadow: '0 20px 50px rgba(0,0,0,0.6)', color: '#eaf4f7' }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
                      <div>
                        <div style={{ fontFamily: "'Space Mono',monospace", fontSize: '0.62rem', letterSpacing: '1.4px', textTransform: 'uppercase', color: '#00e5c3' }}>DESPESA RÁPIDA</div>
                        <div style={{ fontFamily: "'Syne',sans-serif", fontSize: '1.15rem', fontWeight: 700, marginTop: 2 }}>Lançar gasto rápido</div>
                      </div>
                      <button
                        type="button"
                        aria-label="Fechar"
                        onClick={() => setQuickExpenseOpen(false)}
                        style={{ background: 'transparent', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 8, width: 34, height: 34, color: '#8aa4b2', cursor: 'pointer', fontSize: '0.95rem' }}
                      >✕</button>
                    </div>

                    <div className="vgf-presets" style={{ display: 'flex', flexWrap: 'wrap', gap: 7, marginBottom: 16 }}>
                      {QUICK_EXP_PRESETS.map(p => {
                        const active = quickExpDraft.categoria === p.key;
                        return (
                          <button
                            key={p.key}
                            type="button"
                            className={`vgf-preset${active ? ' on' : ''}`}
                            onClick={() => {
                              setQuickExpDraft(d => ({ ...d, categoria: p.key, desc: p.desc }));
                              setTimeout(() => { try { quickExpValRef.current && quickExpValRef.current.focus(); } catch {} }, 10);
                            }}
                            style={{
                              padding: '7px 11px', borderRadius: 999, cursor: 'pointer', fontSize: '0.76rem', fontWeight: 600,
                              fontFamily: "'DM Sans',sans-serif",
                              border: `1px solid ${active ? '#00e5c3' : 'rgba(0,229,195,0.16)'}`,
                              background: active ? 'rgba(0,229,195,0.14)' : '#0f1c28',
                              color: active ? '#00e5c3' : '#cfe3ec',
                            }}
                          >{p.label}</button>
                        );
                      })}
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 130px', gap: 10, marginBottom: 12 }}>
                      <div>
                        <label style={qLbl}>Valor (R$)</label>
                        <input
                          ref={quickExpValRef}
                          autoFocus
                          type="number"
                          step="0.01"
                          min="0.01"
                          required
                          placeholder="0,00"
                          value={quickExpDraft.valor}
                          onChange={e => setQuickExpDraft(d => ({ ...d, valor: e.target.value }))}
                          style={{ ...qInp, fontFamily: "'Space Mono',monospace", fontSize: '1rem', fontWeight: 700, borderColor: 'rgba(0,229,195,0.38)' }}
                        />
                      </div>
                      <div>
                        <label style={qLbl}>Data</label>
                        <input
                          type="text"
                          placeholder="DD/MM/AAAA"
                          value={quickExpDraft.data}
                          onChange={e => setQuickExpDraft(d => ({ ...d, data: e.target.value }))}
                          style={{ ...qInp, fontFamily: "'Space Mono',monospace", fontSize: '0.82rem' }}
                        />
                      </div>
                    </div>

                    <div style={{ marginBottom: 12 }}>
                      <label style={qLbl}>Descrição</label>
                      <input
                        type="text"
                        required
                        placeholder="ex: Caixas térmicas 50un, Motoboy centro..."
                        value={quickExpDraft.desc}
                        onChange={e => setQuickExpDraft(d => ({ ...d, desc: e.target.value }))}
                        style={qInp}
                      />
                    </div>

                    <div style={{ marginBottom: 16 }}>
                      <label style={qLbl}>Fornecedor / Obs (opcional)</label>
                      <input
                        type="text"
                        placeholder="ex: PackBR, Gráfica, Uber Flash..."
                        value={quickExpDraft.fornecedor}
                        onChange={e => setQuickExpDraft(d => ({ ...d, fornecedor: e.target.value }))}
                        style={qInp}
                      />
                    </div>

                    <div style={{ display: 'flex', gap: 10 }}>
                      <button
                        type="button"
                        onClick={() => setQuickExpenseOpen(false)}
                        style={{ flex: 1, height: 42, borderRadius: 10, border: '1px solid rgba(255,255,255,0.12)', background: 'transparent', color: '#8aa4b2', fontWeight: 600, fontSize: '0.84rem', cursor: 'pointer' }}
                      >Cancelar</button>
                      <button
                        type="submit"
                        disabled={quickExpDraft.saving}
                        style={{ flex: 2, height: 42, borderRadius: 10, border: 'none', background: '#00e5c3', color: '#04110e', fontWeight: 700, fontSize: '0.86rem', cursor: quickExpDraft.saving ? 'wait' : 'pointer', fontFamily: "'DM Sans',sans-serif" }}
                      >{quickExpDraft.saving ? 'Salvando...' : '✓ Salvar gasto'}</button>
                    </div>
                  </form>
                </div>
              );
            })()}

            {/* FILTRO DE MÊS GLOBAL — vale para pedidos, financeiro, pré-orders, mapa (não afeta estoque/produtos) */}
            <div style={{display:'flex',alignItems:'center',gap:8,flexWrap:'wrap',margin:'12px 0',padding:'8px 12px',borderRadius:10,border:`1px solid ${adminMonthKey?'rgba(255,170,0,0.45)':'var(--border)'}`,background:adminMonthKey?'rgba(255,170,0,0.08)':'var(--card)'}}>
              <span style={{fontFamily:"'Space Mono',monospace",fontSize:'0.62rem',letterSpacing:'1px',textTransform:'uppercase',color:'var(--muted)'}}>📅 Período</span>
              <select value={adminMonthKey && !['cur','prev'].includes(adminMonth) ? adminMonthKey : adminMonth} onChange={e=>{ setAdminMonth(e.target.value); setAdminPage(1); }}
                style={{padding:'6px 10px',borderRadius:8,border:'1px solid var(--border)',background:'var(--bg, #0b0f14)',color:'var(--text)',fontSize:'0.8rem',fontFamily:"'DM Sans',sans-serif",cursor:'pointer'}}>
                <option value="all">Todos</option>
                <option value="cur">Mês atual ({adminMonthLabel(adminMonthKeyOf(new Date()))})</option>
                <option value="prev">Mês anterior ({adminMonthLabel(adminMonthKeyOf(new Date(new Date().getFullYear(), new Date().getMonth()-1, 1)))})</option>
                {(adminMonthKey && !adminMonthOptions.includes(adminMonthKey) && !['cur','prev'].includes(adminMonth) ? [adminMonthKey, ...adminMonthOptions] : adminMonthOptions).map(k => <option key={k} value={k}>{adminMonthLabel(k)}</option>)}
              </select>
              {adminMonthKey ? <>
                <span style={{fontSize:'0.78rem',fontWeight:700,color:'#ffaa00'}}>Mostrando: {adminMonthLabel(adminMonthKey)}</span>
                <span style={{fontSize:'0.68rem',color:'var(--muted)'}}>pedidos, financeiro, pré-orders e mapa filtrados · estoque e produtos não</span>
                <button onClick={()=>{ setAdminMonth('all'); setAdminPage(1); }} style={{marginLeft:'auto',background:'transparent',border:'1px solid rgba(255,170,0,0.45)',borderRadius:8,padding:'4px 10px',color:'#ffaa00',cursor:'pointer',fontSize:'0.7rem',fontFamily:"'Space Mono',monospace"}}>✕ Ver todos</button>
              </> : <span style={{fontSize:'0.68rem',color:'var(--muted)'}}>Mostrando todos os meses</span>}
            </div>

            {novoAdmin && <NovaAdminSub active={nvaActive} onPick={nvaPick} badges={nvaBadges} />}
            {novoAdmin && <NovaAdminInnerTabs active={nvaActive} adminTab={adminTab} setAdminTab={setAdminTab} />}
            {novoAdmin && adminTab === 'pedidos' && (() => {
              const ao = sb ? amOrders.filter(o => o._supabase) : amOrders;
              const n = s => ao.filter(o => (o.status || 'pendente') === s).length;
              return (
                <div className="nvp-kpis">
                  <div><span>Aguardando pagamento</span><b className="nvp-c-warn">{n('pendente')}</b></div>
                  <div><span>Pagos para enviar</span><b className="nvp-c-ok">{n('pago')}</b></div>
                  <div><span>Em trânsito</span><b>{n('enviado')}</b></div>
                  <div><span>Receita bruta</span><b>{hideBal ? 'R$ ••••••' : 'R$ ' + totalRevenue.toLocaleString('pt-BR')}</b></div>
                </div>
              );
            })()}
            <label style={{display:'flex',alignItems:'center',gap:8,fontSize:'0.72rem',color:'var(--muted)',margin:'0 0 12px',cursor:'pointer'}}><input type="checkbox" checked={waAuto} onChange={e=>toggleWaAuto(e.target.checked)} /> Abrir WhatsApp ao mudar status (desligado: use o botão 💬 do pedido)</label>
            {!novoAdmin && <div className="admin-grid" style={{marginBottom:24}}>
              <div className="admin-stat"><div className="admin-stat-label">Compradores</div><div className="admin-stat-value">{totalBuyers}</div></div>
              <div className="admin-stat"><div className="admin-stat-label">Total unidades</div><div className="admin-stat-value">{totalUnits}</div></div>
              <div className="admin-stat"><div className="admin-stat-label">Receita bruta</div><div className="admin-stat-value">{hideBal ? 'R$ ••••••' : 'R$ ' + totalRevenue.toLocaleString("pt-BR")}</div></div>
              <div className="admin-stat"><div className="admin-stat-label">Produtos</div><div className="admin-stat-value">{products.length}</div></div>
            </div>}

            {/* TABS */}
            <div className="admin-tabs">
              <button className={`admin-tab ${adminTab==="pedidos"?"active":""}`} onClick={()=>setAdminTab("pedidos")}>📋 PEDIDOS</button>
              <button className={`admin-tab ${adminTab==="estoque"?"active":""}`} onClick={()=>setAdminTab("estoque")}>📦 ESTOQUE</button>
              <button className={`admin-tab ${adminTab==="produtos"?"active":""}`} onClick={()=>setAdminTab("produtos")}>⚗️ PRODUTOS</button>
              <button className={`admin-tab ${adminTab==="combos"?"active":""}`} onClick={()=>setAdminTab("combos")}>🎁 COMBOS</button>
              <button className={`admin-tab ${adminTab==="artigos"?"active":""}`} onClick={()=>setAdminTab("artigos")}>📝 ARTIGOS</button>
              <button className={`admin-tab ${adminTab==="preorders"?"active":""}`} onClick={()=>setAdminTab("preorders")}>📋 PRÉ-ORDERS</button>
              <button className={`admin-tab ${adminTab==="avisos"?"active":""}`} onClick={()=>setAdminTab("avisos")}>📢 AVISOS</button>
              <button className={`admin-tab ${adminTab==="financeiro"?"active":""}`} onClick={()=>setAdminTab("financeiro")}>💰 FINANCEIRO</button>
              <button className={`admin-tab ${adminTab==="importacao"?"active":""}`} onClick={()=>setAdminTab("importacao")}>📦 IMPORTAÇÃO</button>
  <button className={`admin-tab ${adminTab==="cupons"?"active":""}`} onClick={()=>setAdminTab("cupons")}>🏷️ CUPONS</button>
              <button className={`admin-tab ${adminTab==="clientes"?"active":""}`} onClick={()=>setAdminTab("clientes")}>👥 CLIENTES</button>
              <button className={`admin-tab ${adminTab==="mapa"?"active":""}`} onClick={()=>setAdminTab("mapa")}>🗺️ MAPA</button>
              <button className={`admin-tab ${adminTab==="sorteio"?"active":""}`} onClick={()=>setAdminTab("sorteio")}>🎲 SORTEIO</button>
              <button className="admin-tab" onClick={openSenderPool}>📮 REMETENTES</button>
              <button className={`admin-tab ${adminTab==="config"?"active":""}`} onClick={()=>setAdminTab("config")}>⚙️ CONFIG</button>
            </div>

