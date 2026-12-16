// @fragmento do App() — render admin: aba CONFIG + fecha a view admin. Antes: 13-sorteio.part.jsx | depois: 03-fecha-main.part.jsx. Não é JS válido sozinho: tools/montar.js junta na ordem de src/manifest.json (esta linha é descartada).
            {/* TAB: CONFIG */}
            {adminTab==="config" && <>
              <div style={{fontFamily:"'Space Mono',monospace",fontSize:"0.6rem",color:"var(--accent)",letterSpacing:"2px",marginBottom:16}}>⚙️ CONFIGURAÇÕES</div>

              {/* CEP Origem Simulador */}
              <div style={{padding:'16px',background:'rgba(255,255,255,0.03)',border:'1px solid rgba(255,255,255,0.08)',borderRadius:12,marginBottom:16}}>
                <div style={{fontFamily:"'Space Mono',monospace",fontSize:"0.62rem",color:"var(--accent)",letterSpacing:"1.5px",marginBottom:6}}>📍 CEP DE ORIGEM — SIMULADOR DE FRETE</div>
                <div style={{fontSize:"0.78rem",color:"var(--muted)",marginBottom:12}}>CEP usado como origem no simulador público <code style={{color:'var(--accent)'}}>vanguardpep.com/#/frete</code>. Configure com o seu CEP de envio.</div>
                <div style={{display:'flex',gap:8}}>
                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder="Ex: 09750-000"
                    value={freteOriginCep}
                    onChange={e=>setFreteOriginCep(e.target.value.replace(/[^\d-]/g,'').slice(0,9))}
                    style={{flex:1,padding:'10px 12px',background:'rgba(255,255,255,0.05)',border:'1px solid rgba(255,255,255,0.15)',borderRadius:8,color:'var(--text)',fontSize:'0.88rem',fontFamily:"'Space Mono',monospace"}}
                  />
                  <button onClick={async()=>{
                    const cep = freteOriginCep.replace(/\D/g,'');
                    if(cep.length!==8){showToast('CEP inválido','error');return;}
                    if(sb) await sb.from('site_config').upsert({key:'origin_cep',value:freteOriginCep});
                    showToast('CEP de origem salvo!','success');
                  }} style={{padding:'10px 18px',background:'var(--accent)',border:'none',borderRadius:8,color:'#000',fontWeight:700,cursor:'pointer',fontFamily:"'Space Mono',monospace",fontSize:'0.72rem'}}>
                    SALVAR
                  </button>
                </div>
                <div style={{marginTop:10,fontSize:'0.72rem',color:'var(--muted)'}}>
                  Link do simulador para enviar ao cliente: <button onClick={()=>{navigator.clipboard.writeText('https://vanguardpep.com/#/frete');showToast('Link copiado!','success');}} style={{background:'none',border:'none',color:'var(--accent)',cursor:'pointer',fontSize:'0.72rem',padding:0,fontFamily:"'Space Mono',monospace"}}>copiar link</button>
                </div>
              </div>

              {/* WhatsApp da Loja */}
              {(() => {
                const previewWa = cleanWaPhone(cfgWhatsapp);
                const digitsOnly = String(cfgWhatsapp || '').replace(/\D/g, '');
                return (
                  <div style={{padding:'16px',background:'rgba(255,255,255,0.03)',border:'1px solid rgba(255,255,255,0.08)',borderRadius:12,marginBottom:16}}>
                    <div style={{fontFamily:"'Space Mono',monospace",fontSize:"0.62rem",color:"var(--accent)",letterSpacing:"1.5px",marginBottom:6}}>💬 WHATSAPP DA LOJA</div>
                    <div style={{fontSize:"0.78rem",color:"var(--muted)",marginBottom:12}}>Número com DDI usado no checkout, reservas, rodapé e botão flutuante da loja. Informe apenas dígitos (ex: <code style={{color:'var(--accent)'}}>5511999999999</code> ou <code style={{color:'var(--accent)'}}>447418333521</code>).</div>
                    <div style={{display:'flex',gap:8}}>
                      <input
                        type="text"
                        inputMode="numeric"
                        placeholder="Ex: 5511999999999"
                        value={cfgWhatsapp}
                        onChange={e=>setCfgWhatsapp(e.target.value.replace(/\D/g,'').slice(0,15))}
                        style={{flex:1,padding:'10px 12px',background:'rgba(255,255,255,0.05)',border:'1px solid rgba(255,255,255,0.15)',borderRadius:8,color:'var(--text)',fontSize:'0.88rem',fontFamily:"'Space Mono',monospace"}}
                      />
                      <button
                        disabled={cfgSaving}
                        onClick={async()=>{
                          if (digitsOnly.length < 10) { showToast('Informe o número completo com DDI (mín. 10 dígitos)','error'); return; }
                          await saveSiteSettings({ ...siteSettings, whatsapp: digitsOnly }, 'WhatsApp da loja salvo!');
                        }}
                        style={{padding:'10px 18px',background:'var(--accent)',border:'none',borderRadius:8,color:'#000',fontWeight:700,cursor:cfgSaving?'not-allowed':'pointer',opacity:cfgSaving?0.6:1,fontFamily:"'Space Mono',monospace",fontSize:'0.72rem'}}
                      >
                        {cfgSaving ? 'SALVANDO...' : 'SALVAR'}
                      </button>
                    </div>
                    <div style={{marginTop:10,fontSize:'0.72rem',color:'var(--muted)',display:'flex',alignItems:'center',gap:8,flexWrap:'wrap'}}>
                      <span>Prévia do link:</span>
                      <a href={`https://wa.me/${previewWa}`} target="_blank" rel="noopener noreferrer" style={{color:'var(--accent)',fontFamily:"'Space Mono',monospace",textDecoration:'none'}}>wa.me/{previewWa}</a>
                      {digitsOnly.length < 8 && <span style={{color:'#ffb347'}}>(usando padrão até completar)</span>}
                    </div>
                  </div>
                );
              })()}

              {/* Pop-up de Entrada (18+ / Uso em Pesquisa) */}
              <div style={{padding:'16px',background:'rgba(255,255,255,0.03)',border:'1px solid rgba(255,255,255,0.08)',borderRadius:12,marginBottom:16}}>
                <div style={{fontFamily:"'Space Mono',monospace",fontSize:"0.62rem",color:"var(--accent)",letterSpacing:"1.5px",marginBottom:6}}>🛡️ POP-UP DE ENTRADA (18+ / USO EM PESQUISA)</div>
                <div style={{fontSize:"0.78rem",color:"var(--muted)",marginBottom:12}}>Aviso obrigatório de maioridade e uso exclusivo para pesquisa científica exibido uma vez por sessão na abertura da loja.</div>

                <label style={{display:'flex',alignItems:'center',gap:10,padding:'10px 12px',borderRadius:8,background:cfgGateEnabled?'rgba(0,229,195,0.07)':'rgba(255,255,255,0.02)',border:`1px solid ${cfgGateEnabled?'rgba(0,229,195,0.32)':'rgba(255,255,255,0.1)'}`,cursor:'pointer',marginBottom:12}}>
                  <input
                    type="checkbox"
                    checked={cfgGateEnabled}
                    onChange={e=>setCfgGateEnabled(e.target.checked)}
                    style={{accentColor:'var(--accent)',width:16,height:16,cursor:'pointer',flexShrink:0}}
                  />
                  <span style={{fontSize:'0.82rem',color:'var(--text)',fontWeight:600}}>
                    {cfgGateEnabled ? 'Ativado — pop-up exibido ao entrar na loja' : 'Desativado — acesso direto sem pop-up'}
                  </span>
                </label>

                <div style={{marginBottom:12}}>
                  <label style={{display:'block',fontFamily:"'Space Mono',monospace",fontSize:'0.62rem',color:'var(--muted)',letterSpacing:'0.8px',marginBottom:5}}>TÍTULO</label>
                  <input
                    type="text"
                    value={cfgGateTitle}
                    onChange={e=>setCfgGateTitle(e.target.value)}
                    placeholder={DEFAULT_SITE_SETTINGS.entryGate.title}
                    style={{width:'100%',boxSizing:'border-box',padding:'10px 12px',background:'rgba(255,255,255,0.05)',border:'1px solid rgba(255,255,255,0.15)',borderRadius:8,color:'var(--text)',fontSize:'0.86rem'}}
                  />
                </div>

                <div style={{marginBottom:14}}>
                  <label style={{display:'block',fontFamily:"'Space Mono',monospace",fontSize:'0.62rem',color:'var(--muted)',letterSpacing:'0.8px',marginBottom:5}}>TEXTO DO AVISO</label>
                  <textarea
                    rows={4}
                    value={cfgGateBody}
                    onChange={e=>setCfgGateBody(e.target.value)}
                    placeholder={DEFAULT_SITE_SETTINGS.entryGate.body}
                    style={{width:'100%',boxSizing:'border-box',padding:'10px 12px',background:'rgba(255,255,255,0.05)',border:'1px solid rgba(255,255,255,0.15)',borderRadius:8,color:'var(--text)',fontSize:'0.84rem',lineHeight:1.5,resize:'vertical',fontFamily:'inherit'}}
                  />
                </div>

                <div style={{display:'flex',gap:10,flexWrap:'wrap',alignItems:'center'}}>
                  <button
                    disabled={cfgSaving}
                    onClick={async()=>{
                      await saveSiteSettings({
                        ...siteSettings,
                        entryGate: {
                          enabled: !!cfgGateEnabled,
                          title: cfgGateTitle.trim() || DEFAULT_SITE_SETTINGS.entryGate.title,
                          body: cfgGateBody.trim() || DEFAULT_SITE_SETTINGS.entryGate.body,
                        }
                      }, 'Pop-up de entrada salvo!');
                    }}
                    style={{padding:'10px 18px',background:'var(--accent)',border:'none',borderRadius:8,color:'#000',fontWeight:700,cursor:cfgSaving?'not-allowed':'pointer',opacity:cfgSaving?0.6:1,fontFamily:"'Space Mono',monospace",fontSize:'0.72rem'}}
                  >
                    {cfgSaving ? 'SALVANDO...' : 'SALVAR POP-UP'}
                  </button>
                  <button
                    type="button"
                    onClick={()=>{
                      try { sessionStorage.removeItem('vg-gate-ok'); } catch {}
                      showToast('Sessão resetada! Volte à loja para testar o pop-up.', 'info');
                    }}
                    style={{padding:'10px 14px',background:'rgba(0,229,195,0.08)',border:'1px solid rgba(0,229,195,0.28)',borderRadius:8,color:'var(--accent)',fontWeight:700,cursor:'pointer',fontFamily:"'Space Mono',monospace",fontSize:'0.72rem'}}
                  >
                    TESTAR / RESETAR MINHA SESSÃO
                  </button>
                </div>
              </div>
            </>}

            </>}
          </div>

