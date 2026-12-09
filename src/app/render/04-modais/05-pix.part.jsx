// @fragmento do App() — render modais: PIX. Antes: 04-legal.part.jsx | depois: 06-etiqueta.part.jsx. Não é JS válido sozinho: tools/montar.js junta na ordem de src/manifest.json (esta linha é descartada).
      {/* PIX MODAL — Atenas Pay (baixa automática pelo webhook) */}
      {pixModal && (
        <div className="modal-overlay" onClick={()=>setPixModal(null)}>
          <div className="modal" onClick={e=>e.stopPropagation()} style={{maxWidth:460}}>
            <div style={{fontFamily:"'Space Mono',monospace",fontSize:'0.6rem',color:'var(--accent)',letterSpacing:'1.5px',marginBottom:16}}>💳 COBRANÇA PIX · ATENAS</div>

            {/* Info do pedido */}
            <div style={{padding:'10px 14px',background:'rgba(0,229,195,0.05)',border:'1px solid rgba(0,229,195,0.15)',borderRadius:10,marginBottom:14,fontSize:'0.82rem'}}>
              <div style={{fontWeight:700,color:'var(--accent)',marginBottom:2}}>{pixModal.buyerName}{pixModal._code ? ` · ${pixModal._code}` : ''}</div>
              <div style={{color:'var(--muted)',fontSize:'0.72rem'}}>{pixModal._phone||'—'} · CPF {pixModal._cpf||'—'}</div>
              <div style={{fontFamily:"'Space Mono',monospace",fontWeight:700,color:'var(--text)',marginTop:6,fontSize:'1rem'}}>
                {hideBal ? 'R$ ••••••' : `R$ ${(Number(pixModal._total) || 0).toLocaleString('pt-BR',{minimumFractionDigits:2})}`}
              </div>
            </div>

            {(!pixCode || pixCode === 'loading') && (
              <button disabled={pixCode === 'loading'} onClick={()=>gerarPixAtenas(pixModal)} style={{width:'100%',padding:'12px',background:'var(--accent)',border:'none',borderRadius:10,color:'#000',fontWeight:700,fontSize:'0.82rem',cursor: pixCode === 'loading' ? 'default' : 'pointer',fontFamily:"'Space Mono',monospace",marginBottom:10,opacity: pixCode === 'loading' ? 0.6 : 1}}>
                {pixCode === 'loading' ? 'GERANDO PIX...' : '⚡ GERAR PIX ATENAS'}
              </button>
            )}

            {pixCode && pixCode.error && (
              <div style={{marginBottom:10}}>
                <div style={{padding:'10px 12px',background:'rgba(220,80,80,0.1)',border:'1px solid rgba(220,80,80,0.3)',borderRadius:10,color:'#e05555',fontSize:'0.78rem',marginBottom:8}}>{pixCode.error}</div>
                <button onClick={()=>gerarPixAtenas(pixModal)} style={{width:'100%',padding:'10px',background:'none',border:'1px solid var(--accent)',borderRadius:10,color:'var(--accent)',fontWeight:700,fontSize:'0.78rem',cursor:'pointer',fontFamily:"'Space Mono',monospace"}}>TENTAR DE NOVO</button>
              </div>
            )}

            {pixCode && pixCode.paid && (
              <div style={{padding:'12px',background:'rgba(60,180,110,0.12)',border:'1px solid rgba(60,180,110,0.4)',borderRadius:10,color:'#3cb46e',fontWeight:700,fontSize:'0.85rem',textAlign:'center',marginBottom:10}}>
                ✅ PAGAMENTO CONFIRMADO · pedido marcado como pago
              </div>
            )}

            {pixCode && pixCode.copia_cola && !pixCode.paid && (
              <div>
                <div style={{display:'flex',gap:12,alignItems:'center',marginBottom:10}}>
                  {pixCode.qr && <img src={pixCode.qr} alt="QR Code do PIX" style={{width:130,height:130,background:'#fff',padding:6,borderRadius:8,flexShrink:0}} />}
                  <div style={{fontSize:'0.74rem',color:'var(--muted)',lineHeight:1.5}}>
                    {pixCode.reused ? 'PIX já gerado e ainda válido.' : 'PIX gerado.'}<br/>
                    Vence às <b style={{color:'var(--text)'}}>{pixCode.expires_at ? new Date(pixCode.expires_at).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}) : '—'}</b><br/>
                    A baixa é automática quando o cliente pagar.
                  </div>
                </div>
                <textarea readOnly value={pixCode.copia_cola} onFocus={e=>e.target.select()}
                  style={{width:'100%',minHeight:70,background:'var(--bg2)',border:'1px solid var(--border)',borderRadius:8,padding:'8px 10px',color:'var(--text)',fontSize:'0.7rem',fontFamily:"'Space Mono',monospace",resize:'vertical',boxSizing:'border-box',marginBottom:10}} />
                <div style={{display:'flex',gap:8,marginBottom:8}}>
                  <button
                    onClick={()=>{
                      const firstName = (pixModal.buyerName||'Cliente').split(' ')[0];
                      const tot = (Number(pixModal._total)||0).toLocaleString('pt-BR',{minimumFractionDigits:2});
                      const code = pixModal._code||'';
                      const msg = `✅ *Olá, ${firstName}! Segue o PIX para pagamento do seu pedido Vanguard Peptides.*${code?`\n\n📋 *Pedido:* ${code}`:''}
💰 *Valor:* R$ ${tot}

_Vou te mandar o código PIX agora, é só copiar e colar no seu banco!_
⚠️ _O código vence em 30 minutos. A confirmação do pagamento é automática._
_Vanguard Peptides_ 🧬`;
                      const digits = (pixModal._phone||'').replace(/\D/g,'');
                      const intl = digits.startsWith('55') ? digits : '55'+digits;
                      window.open(`https://wa.me/${intl}?text=${encodeURIComponent(msg)}`,'_blank');
                    }}
                    style={{flex:1,padding:'11px',background:'var(--accent)',border:'none',borderRadius:10,color:'#000',fontWeight:700,fontSize:'0.78rem',cursor:'pointer',fontFamily:"'Space Mono',monospace"}}
                  >
                    📲 ENVIAR MENSAGEM
                  </button>
                  <button
                    onClick={()=>{ navigator.clipboard.writeText(pixCode.copia_cola).then(()=>showToast('Código PIX copiado! Cole no WhatsApp.','success'), ()=>showToast('Selecione o código acima e copie','error')); }}
                    style={{flex:1,padding:'11px',background:'rgba(255,200,0,0.12)',border:'1px solid rgba(255,200,0,0.4)',borderRadius:10,color:'#ffc800',fontWeight:700,fontSize:'0.78rem',cursor:'pointer',fontFamily:"'Space Mono',monospace"}}
                  >
                    📋 COPIAR CÓDIGO
                  </button>
                </div>
                <div style={{fontSize:'0.65rem',color:'var(--muted)',textAlign:'center',marginBottom:8}}>Envie a mensagem → vá ao WhatsApp → cole o código como segunda mensagem</div>
                <button onClick={()=>{ if (window.confirm('Gerar um PIX novo?\n\nO código anterior continua pagável até vencer: se o cliente pagar os dois, entram dois pagamentos. Use só se o valor mudou ou o cliente perdeu o código.')) gerarPixAtenas(pixModal, true); }} style={{width:'100%',padding:'8px',background:'none',border:'none',color:'var(--muted)',fontSize:'0.7rem',cursor:'pointer',textDecoration:'underline',marginBottom:6}}>Gerar outro PIX</button>
              </div>
            )}

            <button onClick={()=>setPixModal(null)} style={{width:'100%',padding:'9px',background:'none',border:'1px solid var(--border)',borderRadius:10,color:'var(--muted)',fontSize:'0.78rem',cursor:'pointer'}}>Fechar</button>
          </div>
        </div>
      )}

