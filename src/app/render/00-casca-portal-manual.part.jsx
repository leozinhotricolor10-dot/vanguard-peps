// @fragmento do App() — render: return(, toast, casca do layout novo (NovaLoja/NovaAdminShell, tag de versão), portal de pré-order, formulário de pedido manual, nav do cadeado do admin (tag de versão), abre .app/main do admin. Antes: logica/08-carrinho-admin.part.jsx | depois: 02-admin/00-cabecalho.part.jsx. Não é JS válido sozinho: tools/montar.js junta na ordem de src/manifest.json (esta linha é descartada).
  return (
    <div className={novoActive ? 'novo-mode' : novoAdmin ? 'novo-admin' : ''}>
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}

      {novoAdmin && <style>{NOVO_ADMIN_CSS}</style>}
      {novoAdmin && <NovaAdminShell active={nvaActive} onPick={nvaPick} badges={nvaBadges} onExit={() => { setView('catalog'); window.scrollTo(0, 0); }} versionTag="v2.148c66c" />}

      {novoActive && <NovaLoja
        products={products} categories={CATEGORIES} effectivePrice={effectivePrice} availableStock={availableStock}
        myOrders={myOrders} myTotal={myTotal} cartCount={cartCount}
        quickAdd={quickAdd} updateQtyInCart={updateQtyInCart} removeFromCart={removeFromCart} addPackToCart={addPackToCart} savePreorder={savePreorder}
        addBundleToCart={addBundleToCart} bundleInfo={bundleInfo} bundles={bundles} bestsellers={bestsellers} articles={articles}
        pointsBalance={pointsBalance} setPointsBalance={setPointsBalance} appliedPoints={appliedPoints} setAppliedPoints={setAppliedPoints} pointsConfig={pointsConfig} checkPoints={checkPoints}
        checkout={checkout} updateCheckout={updateCheckout} fetchCep={fetchCep} checkoutErrors={checkoutErrors} calcFreight={calcFreight}
        couponInput={couponInput} setCouponInput={setCouponInput} appliedCoupon={appliedCoupon} setAppliedCoupon={setAppliedCoupon} applyCouponCode={applyCouponCode}
        disclaimer={disclaimer} setDisclaimer={setDisclaimer} isSubmitting={isSubmitting} submitOrder={sendToWhatsApp}
        orderSuccessCode={orderSuccessCode} setOrderSuccessCode={setOrderSuccessCode} orderSuccessPix={orderSuccessPix} setOrderSuccessPix={setOrderSuccessPix}
        trackQuery={trackQuery} setTrackQuery={setTrackQuery} searchOrders={searchOrders} trackResults={trackResults} trackLoading={trackLoading} statusLabel={statusLabel}
        freteDestCep={freteDestCep} setFreteDestCep={setFreteDestCep} freteResults={freteResults} freteLoading={freteLoading} freteError={freteError} calcularFrete={calcularFrete}
        notices={notices.filter(n => !dismissedNotices.includes(n.id))} onVersionTap={versionTap} versionTag="v2.148c66c"
      />}

      {/* ── CUSTOMER PORTAL ── */}
      {portalToken && (() => {
        const po = preorders.find(x => x.token === portalToken);
        if (!po) return (
          <div style={{minHeight:'100vh',display:'flex',alignItems:'center',justifyContent:'center',flexDirection:'column',gap:16,padding:24}}>
            <div style={{fontSize:"2rem"}}>🔍</div>
            <div style={{fontFamily:"'Space Mono',monospace",fontSize:"0.9rem",color:"var(--muted)"}}>Reserva não encontrada ou expirada.</div>
            <button onClick={()=>{setPortalToken(null);window.history.replaceState({},'',window.location.pathname);}} style={{padding:"10px 24px",background:"var(--accent)",border:"none",borderRadius:8,color:"#000",fontWeight:700,cursor:"pointer"}}>Voltar à loja</button>
          </div>
        );
        return <PortalView po={po} preorders={preorders} persistPreorders={persistPreorders} cancelPreorderByToken={cancelPreorderByToken} showToast={showToast} setPortalToken={setPortalToken} setView={setView} orders={orders} stock={stock} persistOrders={persistOrders} saveStock={saveStock} setStock={setStock} setCheckoutOpen={setCheckoutOpen} setCheckout={setCheckout} setMyName={setMyName} />;
      })()}



      {/* ── MANUAL ORDER VIEW ── */}
      {manualOrderView && !portalToken && (() => {
        if (manualSuccess) return (
          <div style={{minHeight:'100vh',display:'flex',alignItems:'center',justifyContent:'center',flexDirection:'column',gap:20,padding:24,textAlign:'center'}}>
            <div style={{fontSize:'3rem'}}>✅</div>
            <div style={{fontFamily:"'Syne',sans-serif",fontSize:'1.4rem',fontWeight:700,color:'var(--accent)'}}>Pedido enviado!</div>
            <div style={{color:'var(--muted)',fontSize:'0.9rem',maxWidth:380}}>Seu pedido foi registrado com sucesso. Guarde o código abaixo para acompanhar o status.</div>
            <div style={{fontFamily:"'Space Mono',monospace",fontSize:'1.6rem',fontWeight:700,color:'var(--accent)',background:'rgba(0,229,195,0.08)',border:'1px solid rgba(0,229,195,0.25)',borderRadius:12,padding:'14px 32px',letterSpacing:2}}>{manualSuccess.code}</div>
            <div style={{color:'var(--muted)',fontSize:'0.85rem'}}>Total: <strong style={{color:'var(--text)'}}>R$ {manualSuccess.total.toLocaleString('pt-BR')}</strong></div>
            <div style={{color:'var(--muted)',fontSize:'0.78rem',maxWidth:340}}>Em breve o vendedor entrará em contato pelo WhatsApp para confirmar o pagamento.</div>
          </div>
        );
        const mf = manualForm;
        const setMf = (field, val) => setManualForm(f => ({...f, [field]: val}));
        const availableProducts = products.filter(p => availableStock(p.id) === null || availableStock(p.id) > 0);

        function toggleItem(pId) {
          setManualItems(prev => prev.find(x=>x.peptideId===pId) ? prev.filter(x=>x.peptideId!==pId) : [...prev, {peptideId:pId, qty:1}]);
        }
        function setItemQty(pId, qty) {
          setManualItems(prev => prev.map(x => x.peptideId===pId ? {...x, qty: Math.max(1, parseInt(qty)||1)} : x));
        }

        const isPix = mf.pagamento === 'pix';
        const subtotal = manualItems.reduce((s, item) => {
          const p = products.find(x=>x.id===item.peptideId);
          return s + (p ? effectivePrice(p) * item.qty : 0);
        }, 0);
        const freightInfo = calcFreight(mf.estado, subtotal);
        const freight = isPix ? 0 : freightInfo.value;
        const pixDiscount = isPix ? Math.round(subtotal * 0.10) : 0;
        const total = subtotal - pixDiscount + freight;

        async function fetchCepManual(cep) {
          const clean = cep.replace(/\D/g,'');
          if (clean.length !== 8) return;
          try {
            const r = await fetch(`https://viacep.com.br/ws/${clean}/json/`);
            const d = await r.json();
            if (!d.erro) setManualForm(f => ({...f, estado: d.uf, cidade: d.localidade, bairro: d.bairro, rua: d.logradouro}));
          } catch {}
        }

        async function submitManualOrder() {
          const errs = {};
          if (!mf.nomeCompleto.trim()) errs.nomeCompleto = true;
          if (!mf.telefone.trim()) errs.telefone = true;
          if (!mf.pagamento) errs.pagamento = true;
          if (!mf.cep.replace(/\D/g,'').length === 8) errs.cep = true;
          if (!mf.rua.trim()) errs.rua = true;
          if (!mf.numero.trim()) errs.numero = true;
          if (!mf.cidade.trim()) errs.cidade = true;
          if (!mf.estado.trim()) errs.estado = true;
          if (manualItems.length === 0) errs.items = true;
          setManualErrors(errs);
          if (Object.keys(errs).length > 0) { showToast('Preencha todos os campos obrigatórios', 'error'); return; }
          if (manualSubmitting) return;
          setManualSubmitting(true);
          let resv = null;
          try {
            const orderItems = manualItems.map(item => ({ peptideId: item.peptideId, name: (products.find(x=>x.id===item.peptideId)||{}).name||item.peptideId, qty: item.qty }));
            // Reserva o estoque como o carrinho faz; devolve se o pedido não for gravado
            resv = await reserveOrderStock(orderItems);
            if (!resv.ok) { showToast(resv.error, 'error'); resv = null; setManualSubmitting(false); return; }
            const res = await fetch('https://aumubzvdhzvtnqfzqeqd.supabase.co/functions/v1/create-order', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', 'apikey': SUPABASE_KEY },
              body: JSON.stringify({
                buyer_name: mf.nomeCompleto,
                phone: mf.telefone,
                email: mf.email || null,
                cpf: mf.cpf || null,
                address: { rua: mf.rua, numero: mf.numero, complemento: mf.complemento, bairro: mf.bairro, cidade: mf.cidade, estado: mf.estado, cep: mf.cep },
                items: orderItems,
                payment: mf.pagamento,
                notes: mf.observacoes || null,
              }),
            });
            const data = await res.json();
            if (!data.ok) { await releaseOrderStock(resv.reserved); resv = null; showToast('Erro ao registrar pedido: ' + (data.error||'tente novamente'), 'error'); setManualSubmitting(false); return; }
            resv = null;
            setManualSuccess({ code: data.code, total: data.validatedTotal });
          } catch {
            if (resv) { await releaseOrderStock(resv.reserved); resv = null; }
            showToast('Erro de conexão. Tente novamente.', 'error'); setManualSubmitting(false);
          }
        }

        const inputStyle = (err) => ({ width:'100%', background:'rgba(255,255,255,0.04)', border:`1px solid ${err?'#ff6b35':'rgba(0,229,195,0.15)'}`, borderRadius:8, padding:'10px 14px', color:'var(--text)', fontSize:'0.88rem', fontFamily:"'DM Sans',sans-serif", outline:'none' });
        const labelStyle = { fontSize:'0.75rem', color:'var(--muted)', fontFamily:"'Space Mono',monospace", letterSpacing:'0.5px', marginBottom:4, display:'block' };
        const sectionStyle = { background:'rgba(10,18,25,0.85)', border:'1px solid rgba(0,229,195,0.1)', borderRadius:12, padding:20, marginBottom:16 };

        return (
          <div style={{minHeight:'100vh',padding:'80px 16px 40px',maxWidth:560,margin:'0 auto'}}>
            <div style={{marginBottom:24}}>
              <div style={{fontFamily:"'Syne',sans-serif",fontSize:'1.3rem',fontWeight:700,color:'var(--accent)',marginBottom:4}}>Formulário de Pedido</div>
              <div style={{color:'var(--muted)',fontSize:'0.82rem'}}>Preencha os dados abaixo para registrar seu pedido. Após enviar, o vendedor entrará em contato para confirmar o pagamento.</div>
            </div>

            {/* Produtos */}
            <div style={sectionStyle}>
              <div style={{fontFamily:"'Space Mono',monospace",fontSize:'0.72rem',color:'var(--accent)',letterSpacing:'1px',marginBottom:14}}>PRODUTOS</div>
              {manualErrors.items && <div style={{color:'#ff6b35',fontSize:'0.78rem',marginBottom:10}}>Selecione ao menos um produto</div>}
              {availableProducts.length === 0 && <div style={{color:'var(--muted)',fontSize:'0.85rem'}}>Nenhum produto disponível no momento.</div>}
              {availableProducts.map(p => {
                const selected = manualItems.find(x=>x.peptideId===p.id);
                const price = effectivePrice(p);
                return (
                  <div key={p.id} style={{display:'flex',alignItems:'center',gap:12,padding:'10px 0',borderBottom:'1px solid rgba(0,229,195,0.07)'}}>
                    <input type="checkbox" checked={!!selected} onChange={()=>toggleItem(p.id)} style={{accentColor:'var(--accent)',width:18,height:18,cursor:'pointer',flexShrink:0}} />
                    <div style={{flex:1,minWidth:0}}>
                      <div style={{fontSize:'0.88rem',fontWeight:600,color:selected?'var(--text)':'var(--muted)',whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{p.name}</div>
                      <div style={{fontSize:'0.75rem',color:'var(--accent)',fontFamily:"'Space Mono',monospace"}}>R$ {price.toLocaleString('pt-BR')}/amp</div>
                    </div>
                    {selected && (
                      <div style={{display:'flex',alignItems:'center',gap:8,flexShrink:0}}>
                        <button onClick={()=>setItemQty(p.id, selected.qty-1)} style={{width:28,height:28,border:'1px solid rgba(0,229,195,0.3)',borderRadius:6,background:'transparent',color:'var(--accent)',cursor:'pointer',fontSize:'1rem',lineHeight:1}}>−</button>
                        <span style={{fontFamily:"'Space Mono',monospace",fontSize:'0.85rem',color:'var(--text)',minWidth:20,textAlign:'center'}}>{selected.qty}</span>
                        <button onClick={()=>setItemQty(p.id, selected.qty+1)} style={{width:28,height:28,border:'1px solid rgba(0,229,195,0.3)',borderRadius:6,background:'transparent',color:'var(--accent)',cursor:'pointer',fontSize:'1rem',lineHeight:1}}>+</button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Dados pessoais */}
            <div style={sectionStyle}>
              <div style={{fontFamily:"'Space Mono',monospace",fontSize:'0.72rem',color:'var(--accent)',letterSpacing:'1px',marginBottom:14}}>DADOS PESSOAIS</div>
              <div style={{display:'grid',gap:12}}>
                <div><label style={labelStyle}>NOME COMPLETO *</label><input style={inputStyle(manualErrors.nomeCompleto)} value={mf.nomeCompleto} onChange={e=>setMf('nomeCompleto',e.target.value)} placeholder="Seu nome completo" /></div>
                <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
                  <div><label style={labelStyle}>TELEFONE / WHATSAPP *</label><input style={inputStyle(manualErrors.telefone)} value={mf.telefone} onChange={e=>setMf('telefone',e.target.value)} placeholder="(11) 99999-9999" /></div>
                  <div><label style={labelStyle}>CPF</label><input style={inputStyle(false)} value={mf.cpf} onChange={e=>setMf('cpf',e.target.value)} placeholder="000.000.000-00" /></div>
                </div>
                <div><label style={labelStyle}>E-MAIL</label><input style={inputStyle(false)} value={mf.email} onChange={e=>setMf('email',e.target.value)} placeholder="seu@email.com" type="email" /></div>
              </div>
            </div>

            {/* Endereço */}
            <div style={sectionStyle}>
              <div style={{fontFamily:"'Space Mono',monospace",fontSize:'0.72rem',color:'var(--accent)',letterSpacing:'1px',marginBottom:14}}>ENDEREÇO DE ENTREGA</div>
              <div style={{display:'grid',gap:12}}>
                <div><label style={labelStyle}>CEP *</label><input style={inputStyle(manualErrors.cep)} value={mf.cep} onChange={e=>{ setMf('cep',e.target.value); if(e.target.value.replace(/\D/g,'').length===8) fetchCepManual(e.target.value); }} placeholder="00000-000" /></div>
                <div style={{display:'grid',gridTemplateColumns:'1fr auto',gap:12}}>
                  <div><label style={labelStyle}>RUA *</label><input style={inputStyle(manualErrors.rua)} value={mf.rua} onChange={e=>setMf('rua',e.target.value)} placeholder="Rua..." /></div>
                  <div style={{width:90}}><label style={labelStyle}>NÚMERO *</label><input style={inputStyle(manualErrors.numero)} value={mf.numero} onChange={e=>setMf('numero',e.target.value)} placeholder="123" /></div>
                </div>
                <div><label style={labelStyle}>COMPLEMENTO</label><input style={inputStyle(false)} value={mf.complemento} onChange={e=>setMf('complemento',e.target.value)} placeholder="Apto, bloco..." /></div>
                <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
                  <div><label style={labelStyle}>BAIRRO</label><input style={inputStyle(false)} value={mf.bairro} onChange={e=>setMf('bairro',e.target.value)} placeholder="Bairro" /></div>
                  <div><label style={labelStyle}>CIDADE *</label><input style={inputStyle(manualErrors.cidade)} value={mf.cidade} onChange={e=>setMf('cidade',e.target.value)} placeholder="São Paulo" /></div>
                </div>
                <div style={{width:100}}><label style={labelStyle}>ESTADO *</label><input style={inputStyle(manualErrors.estado)} value={mf.estado} onChange={e=>setMf('estado',e.target.value.toUpperCase())} placeholder="SP" maxLength={2} /></div>
              </div>
            </div>

            {/* Pagamento */}
            <div style={sectionStyle}>
              <div style={{fontFamily:"'Space Mono',monospace",fontSize:'0.72rem',color:'var(--accent)',letterSpacing:'1px',marginBottom:14}}>FORMA DE PAGAMENTO</div>
              <div style={{display:'grid',gap:10}}>
                {[{v:'pix',l:'PIX',sub:'10% de desconto + frete grátis'},{v:'boleto',l:'Boleto / Transferência',sub:'Frete calculado após confirmação'},{v:'cartao',l:'Cartão (2x sem juros)',sub:'Parcelamento disponível'}].map(opt=>(
                  <div key={opt.v} onClick={()=>setMf('pagamento',opt.v)} style={{display:'flex',alignItems:'center',gap:12,padding:'12px 16px',border:`1px solid ${mf.pagamento===opt.v?'rgba(0,229,195,0.5)':'rgba(0,229,195,0.1)'}`,borderRadius:10,cursor:'pointer',background:mf.pagamento===opt.v?'rgba(0,229,195,0.06)':'transparent',transition:'all 0.15s'}}>
                    <div style={{width:16,height:16,borderRadius:'50%',border:`2px solid ${mf.pagamento===opt.v?'var(--accent)':'rgba(0,229,195,0.3)'}`,background:mf.pagamento===opt.v?'var(--accent)':'transparent',flexShrink:0}} />
                    <div>
                      <div style={{fontSize:'0.88rem',fontWeight:600,color:mf.pagamento===opt.v?'var(--accent)':'var(--text)'}}>{opt.l}</div>
                      <div style={{fontSize:'0.72rem',color:'var(--muted)'}}>{opt.sub}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Observações */}
            <div style={sectionStyle}>
              <div style={{fontFamily:"'Space Mono',monospace",fontSize:'0.72rem',color:'var(--accent)',letterSpacing:'1px',marginBottom:10}}>OBSERVAÇÕES</div>
              <textarea value={mf.observacoes} onChange={e=>setMf('observacoes',e.target.value)} placeholder="Informações adicionais (opcional)..." rows={3} style={{...inputStyle(false),resize:'vertical'}} />
            </div>

            {/* Resumo */}
            {manualItems.length > 0 && (
              <div style={{...sectionStyle,background:'rgba(0,229,195,0.04)'}}>
                <div style={{fontFamily:"'Space Mono',monospace",fontSize:'0.72rem',color:'var(--accent)',letterSpacing:'1px',marginBottom:12}}>RESUMO</div>
                {manualItems.map(item => {
                  const p = products.find(x=>x.id===item.peptideId);
                  if (!p) return null;
                  return <div key={item.peptideId} style={{display:'flex',justifyContent:'space-between',fontSize:'0.85rem',marginBottom:6}}>
                    <span style={{color:'var(--text)'}}>{p.name} ×{item.qty}</span>
                    <span style={{color:'var(--muted)',fontFamily:"'Space Mono',monospace"}}>R$ {(effectivePrice(p)*item.qty).toLocaleString('pt-BR')}</span>
                  </div>;
                })}
                <div style={{borderTop:'1px solid rgba(0,229,195,0.1)',marginTop:10,paddingTop:10}}>
                  <div style={{display:'flex',justifyContent:'space-between',fontSize:'0.8rem',color:'var(--muted)',marginBottom:4}}>
                    <span>Subtotal</span><span style={{fontFamily:"'Space Mono',monospace"}}>R$ {subtotal.toLocaleString('pt-BR')}</span>
                  </div>
                  {isPix && pixDiscount > 0 && <div style={{display:'flex',justifyContent:'space-between',fontSize:'0.8rem',color:'var(--accent)',marginBottom:4}}>
                    <span>Desconto PIX 10%</span><span style={{fontFamily:"'Space Mono',monospace"}}>− R$ {pixDiscount.toLocaleString('pt-BR')}</span>
                  </div>}
                  {!isPix && freight > 0 && <div style={{display:'flex',justifyContent:'space-between',fontSize:'0.8rem',color:'var(--muted)',marginBottom:4}}>
                    <span>Frete</span><span style={{fontFamily:"'Space Mono',monospace"}}>R$ {freight.toLocaleString('pt-BR')}</span>
                  </div>}
                  {(isPix || freight === 0) && !isPix && <div style={{display:'flex',justifyContent:'space-between',fontSize:'0.8rem',color:'var(--accent)',marginBottom:4}}>
                    <span>Frete</span><span style={{fontFamily:"'Space Mono',monospace"}}>Grátis</span>
                  </div>}
                  <div style={{display:'flex',justifyContent:'space-between',fontSize:'1rem',fontWeight:700,color:'var(--accent)',marginTop:6}}>
                    <span>Total</span><span style={{fontFamily:"'Space Mono',monospace"}}>R$ {total.toLocaleString('pt-BR')}</span>
                  </div>
                </div>
              </div>
            )}

            <button onClick={submitManualOrder} disabled={manualSubmitting} style={{width:'100%',padding:'16px',background:manualSubmitting?'rgba(0,229,195,0.3)':'var(--accent)',border:'none',borderRadius:12,color:'#050a0e',fontWeight:700,fontSize:'1rem',fontFamily:"'Syne',sans-serif",cursor:manualSubmitting?'not-allowed':'pointer',letterSpacing:'0.5px'}}>
              {manualSubmitting ? 'Enviando...' : 'CONFIRMAR PEDIDO →'}
            </button>
            <div style={{textAlign:'center',color:'var(--muted)',fontSize:'0.72rem',marginTop:12}}>Após confirmar, o vendedor entrará em contato pelo WhatsApp para finalizar o pagamento.</div>
          </div>
        );
      })()}

      {!portalToken && !manualOrderView && <>


      {/* NAV */}
      <nav>
        <div className="logo" onClick={()=>setView("catalog")} style={{cursor:"pointer"}}>
          <div className="logo-dot"></div>
          VANGUARD
          <span className="logo-sub">PEPTIDES</span>
          <span onClick={()=>{
            const now = Date.now();
            const key = '__vtaps';
            const taps = (window[key] || []).filter(t => now - t < 2000);
            taps.push(now);
            window[key] = taps;
            if (taps.length >= 5) { window[key] = []; adminUnlocked ? setView('admin') : handleAdminUnlock(); }
          }} style={{fontSize:'0.5rem',fontFamily:"'Space Mono',monospace",color:'var(--muted)',letterSpacing:'0.05em',marginLeft:6,opacity:0.6,alignSelf:'flex-end',marginBottom:2,cursor:'default',userSelect:'none'}}>v2.148c66c</span>
        </div>
        <div className="nav-right">
          <button className="nav-btn" onClick={()=>{ setView("catalog"); window.scrollTo(0,0); }}>← LOJA</button>
        </div>
      </nav>

      <div className="app">
        <main>
