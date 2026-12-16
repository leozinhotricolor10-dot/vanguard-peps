const nvFmt =v => 'R$ ' + (Number(v) || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function NvIcon({ d, size = 22, w = 1.9 }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>;
}
const NV_ICONS = {
  back: <path d="M15 6l-6 6 6 6" />,
  cart: <><path d="M6 6h15l-1.5 9h-12z" /><path d="M6 6L5 3H2" /><circle cx="9" cy="20" r="1.4" /><circle cx="18" cy="20" r="1.4" /></>,
  box: <><path d="M3 7l9-4 9 4-9 4-9-4z" /><path d="M3 7v10l9 4 9-4V7" /><path d="M12 11v10" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
  search: <><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></>,
  arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
  check: <path d="M5 12l5 5 9-10" />,
  chev: <path d="M6 9l6 6 6-6" />,
  chevLeft: <path d="M15 6l-6 6 6 6" />,
  chevRight: <path d="M9 6l6 6-6 6" />,
  x: <path d="M6 6l12 12M18 6L6 18" />,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  shield: <path d="M12 3l8 3v6c0 4.5-3.4 8.2-8 9-4.6-.8-8-4.5-8-9V6z" />,
  flask: <><path d="M9 3h6M10 3v6L4.5 19a1.5 1.5 0 001.3 2h12.4a1.5 1.5 0 001.3-2L14 9V3" /><path d="M7 15h10" /></>,
  whatsapp: <path fill="currentColor" stroke="none" d="M12.04 2C6.54 2 2.08 6.46 2.08 11.96c0 1.94.55 3.75 1.52 5.29L2 22l4.89-1.56a9.92 9.92 0 005.15 1.44h.01c5.5 0 9.96-4.46 9.96-9.96C22.01 6.46 17.54 2 12.04 2zm5.8 14.15c-.24.68-1.41 1.3-1.96 1.38-.5.08-1.13.11-1.82-.11-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.8-4.18-4.95-4.38-.14-.2-1.18-1.57-1.18-3 0-1.43.75-2.13 1.02-2.42.27-.29.59-.36.79-.36h.57c.18 0 .43-.07.67.51.24.59.82 2.04.89 2.19.07.15.12.33.02.53-.1.2-.15.32-.3.5-.14.18-.31.4-.44.54-.15.15-.3.31-.13.61.17.3.76 1.25 1.63 2.03 1.12 1 2.07 1.31 2.37 1.46.3.15.47.12.64-.08.18-.2.74-.86.94-1.15.2-.3.4-.25.67-.15.27.1 1.72.81 2.01.96.3.15.49.22.57.34.08.12.08.7-.16 1.38z" />,
  calc: <><rect x="5" y="3" width="14" height="18" rx="2" /><path d="M8 7h8" /><path d="M8 12h.01M12 12h.01M16 12h.01M8 16h.01M12 16h.01M16 16h.01" /></>,
};

// Carrossel continuo "Mais vendidos": rAF mexe no scrollLeft (leve), copias aria-hidden emendam o loop.
// Pausa: hover (mouse), toque/arraste, roda/scroll manual; retoma ~2,5s depois. reduced-motion = estatico.
function NvMarquee({ items, render, scrollRef }) {
  const ref = React.useRef(null);
  const setEl = React.useCallback((node) => {
    ref.current = node;
    if (typeof scrollRef === 'function') scrollRef(node);
    else if (scrollRef && typeof scrollRef === 'object') scrollRef.current = node;
  }, [scrollRef]);
  const [reduced] = React.useState(() => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } });
  const [sets, setSets] = React.useState(3);
  const n = items.length;
  React.useEffect(() => {
    if (reduced) return;
    const calc = () => setSets(Math.max(3, Math.ceil((window.innerWidth || 1200) / (Math.max(n, 1) * 300)) + 2));
    calc(); window.addEventListener('resize', calc);
    return () => window.removeEventListener('resize', calc);
  }, [reduced, n]);
  // copias nao focaveis (aria-hidden) - roda a cada render pois os botoes podem ser recriados
  React.useEffect(() => {
    const el = ref.current; if (!el || reduced) return;
    el.querySelectorAll('[data-copy="1"] button, [data-copy="1"] a, [data-copy="1"] input, [data-copy="1"] select').forEach(x => x.setAttribute('tabindex', '-1'));
  });
  React.useEffect(() => {
    const el = ref.current; if (!el || reduced || n === 0) return;
    const SPEED = 32; // px/s
    let raf = 0, last = 0, pos = 0, setPos = -1, holdUntil = 0, hover = false, down = false, loop = 0, drag = null, moved = false;
    const hold = (ms) => { holdUntil = Math.max(holdUntil, performance.now() + (ms || 2500)); };
    const measure = () => {
      const kids = el.children;
      if (kids.length > n) loop = kids[n].offsetLeft - kids[0].offsetLeft; // largura de um conjunto (com gap)
      if (loop > 0 && (el.scrollLeft < loop - 1)) { pos = el.scrollLeft + loop; el.scrollLeft = pos; setPos = el.scrollLeft; }
    };
    const wrap = (v) => { if (loop <= 0) return v; while (v >= 2 * loop) v -= loop; while (v < loop) v += loop; return v; };
    const tick = (t) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (t - (last || t)) / 1000); last = t;
      if (loop <= 0) { measure(); return; }
      if (Math.abs(el.scrollLeft - setPos) > 2) { // usuario mexeu (toque/roda/arraste)
        hold(); pos = el.scrollLeft;
      }
      if (hover || down || t < holdUntil || document.hidden) { pos = el.scrollLeft; setPos = el.scrollLeft; const w = wrap(pos); if (w !== pos) { pos = w; el.scrollLeft = w; setPos = el.scrollLeft; } return; }
      pos = wrap(pos + SPEED * dt);
      el.scrollLeft = pos; setPos = el.scrollLeft;
    };
    const onEnter = (e) => { if (e.pointerType === 'mouse') hover = true; };
    const onLeave = (e) => { if (e.pointerType === 'mouse') { hover = false; hold(1500); } };
    const onDown = (e) => {
      if (e.pointerType === 'mouse') { if (e.button !== 0) return; drag = { x: e.clientX, s: el.scrollLeft }; moved = false; down = true; }
      else { down = true; }
    };
    const onMove = (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      if (Math.abs(dx) > 5) { moved = true; el.classList.add('drag'); }
      if (moved) el.scrollLeft = drag.s - dx;
    };
    const onUp = () => { if (down) { down = false; hold(); } if (drag) { drag = null; el.classList.remove('drag'); } };
    const onClickCap = (e) => { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } };
    const onWheel = () => hold();
    const onFocusIn = () => hold(6000);
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => { loop = 0; }) : null;
    if (ro) ro.observe(el);
    el.addEventListener('pointerenter', onEnter); el.addEventListener('pointerleave', onLeave);
    el.addEventListener('pointerdown', onDown); el.addEventListener('wheel', onWheel, { passive: true });
    el.addEventListener('click', onClickCap, true); el.addEventListener('focusin', onFocusIn);
    window.addEventListener('pointermove', onMove); window.addEventListener('pointerup', onUp); window.addEventListener('pointercancel', onUp);
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf); if (ro) ro.disconnect();
      el.removeEventListener('pointerenter', onEnter); el.removeEventListener('pointerleave', onLeave);
      el.removeEventListener('pointerdown', onDown); el.removeEventListener('wheel', onWheel);
      el.removeEventListener('click', onClickCap, true); el.removeEventListener('focusin', onFocusIn);
      window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); window.removeEventListener('pointercancel', onUp);
    };
  }, [reduced, n, sets]);
  if (reduced) return <div className="nv-hotrow" ref={setEl}>{items.map((p, i) => render(p, i, p.id, false))}</div>;
  const out = [];
  for (let s = 0; s < sets; s++) items.forEach((p, i) => out.push(render(p, i, p.id + '~' + s, s > 0)));
  return <div className="nv-hotrow nv-marq" ref={setEl}>{out}</div>;
}

function NvEntryGate({ gate, onAccept }) {
  const [ageOk, setAgeOk] = React.useState(false);
  const [ruoOk, setRuoOk] = React.useState(false);
  const [declined, setDeclined] = React.useState(false);
  const canEnter = ageOk && ruoOk;
  const title = (gate && gate.title) || 'Verificação de idade e uso em pesquisa';
  const body = (gate && gate.body) || 'A Vanguard Labs disponibiliza peptídeos de alta pureza destinados exclusivamente à pesquisa científica e laboratorial. Os produtos não se destinam a uso humano ou veterinário. Você deve ter 18 anos ou mais para acessar.';
  React.useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, []);
  return (
    <div className="nv-gate-back" role="dialog" aria-modal="true" aria-labelledby="nv-gate-title">
      <div className="nv-gate">
        <div className="nv-gate-head">
          <span className="nv-gate-brand">VANGUARD</span>
          <span className="nv-kick"><NvIcon d={NV_ICONS.shield} size={14} w={2} /> Verificação obrigatória</span>
        </div>
        {declined ? (
          <div className="nv-gate-body">
            <h2 id="nv-gate-title">Acesso restrito</h2>
            <p>Para acessar o catálogo da Vanguard Labs é obrigatório confirmar que você possui 18 anos ou mais e que os produtos são destinados exclusivamente para pesquisa.</p>
            <button type="button" className="nv-btn2" onClick={() => setDeclined(false)}>Voltar ao aviso</button>
          </div>
        ) : (
          <div className="nv-gate-body">
            <h2 id="nv-gate-title">{title}</h2>
            <p>{body}</p>
            <div className="nv-gate-checks">
              <label className={'nv-gate-chk' + (ageOk ? ' on' : '')}>
                <input type="checkbox" checked={ageOk} onChange={e => setAgeOk(e.target.checked)} />
                <span>Confirmo que tenho <b>18 anos ou mais</b> (maioridade legal).</span>
              </label>
              <label className={'nv-gate-chk' + (ruoOk ? ' on' : '')}>
                <input type="checkbox" checked={ruoOk} onChange={e => setRuoOk(e.target.checked)} />
                <span>Confirmo que o acesso e a aquisição destinam-se <b>exclusivamente para pesquisa científica</b>.</span>
              </label>
            </div>
            <div className="nv-gate-actions">
              <button type="button" className="nv-btn" disabled={!canEnter} onClick={onAccept}>Confirmar e entrar</button>
              <button type="button" className="nv-btn2 nv-gate-exit" onClick={() => setDeclined(true)}>Sair</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function NvProdImg({ p, eager, ratio, className, alt }) {
  const [bad, setBad] = React.useState(false);
  const src = p && p.image_url;
  React.useEffect(() => { setBad(false); }, [src]);
  const r = ratio === 'tall' ? [800, 1200] : [800, 1000];
  if (!src || bad) {
    return (
      <div className={'nv-ph ' + (className || '')} role="img" aria-label={alt || 'Frasco Vanguard Labs'} style={{ aspectRatio: r[0] + '/' + r[1] }}>
        <svg viewBox="0 0 24 24" width="44%" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 3h6v3H9z" /><path d="M8 6h8v2.5l1 1.5v9a1.5 1.5 0 0 1-1.5 1.5h-7A1.5 1.5 0 0 1 7 19v-9l1-1.5z" /><path d="M9.5 13l2.5 4 2.5-4" strokeWidth="1.6" /></svg>
      </div>
    );
  }
  return <img className={'nv-img ' + (className || '')} src={src} alt={alt || ('Frasco ' + p.name + ' Vanguard Labs')} width={r[0]} height={r[1]} loading={eager ? 'eager' : 'lazy'} decoding="async" onError={() => setBad(true)} />;
}
function NvComboImg({ b }) {
  const [bad, setBad] = React.useState(false);
  React.useEffect(() => { setBad(false); }, [b.id]);
  const label = 'Frascos do combo ' + b.name;
  if (!bad) return <img className="nv-cimg" src={'/assets/combos/' + encodeURIComponent(b.id) + '-v1.webp'} alt={label} width={1000} height={800} loading="lazy" decoding="async" onError={() => setBad(true)} />;
  const ps = b.prods.slice(0, 4);
  return (
    <div className="nv-cimg nv-ccol" role="img" aria-label={label}>
      {ps.map(p => <span key={p.id} className="nv-cvial" style={{ zIndex: ps.length - Math.abs(ps.indexOf(p) - (ps.length - 1)) }}><NvProdImg p={p} ratio="tall" alt="" /></span>)}
    </div>
  );
}
function NvInstallBanner() {
  const KEY = 'vg-pwa-dismiss';
  const [evt, setEvt] = React.useState(() => window.__vgInstallEvt || null);
  const [gone, setGone] = React.useState(() => { try { return !!localStorage.getItem(KEY); } catch (e) { return false; } });
  React.useEffect(() => {
    const h = () => setEvt(window.__vgInstallEvt || null);
    window.addEventListener('vg-install-ready', h);
    return () => window.removeEventListener('vg-install-ready', h);
  }, []);
  let standalone = false, ios = false;
  try {
    standalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
    const ua = window.navigator.userAgent || '';
    ios = /iPhone|iPad|iPod/.test(ua) && /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(ua);
  } catch (e) {}
  if (gone || standalone || (!evt && !ios)) return null;
  const dismiss = () => { setGone(true); try { localStorage.setItem(KEY, String(Date.now())); } catch (e) {} };
  const install = async () => {
    const e = evt; if (!e) return;
    try { e.prompt(); await e.userChoice; } catch (err) {}
    window.__vgInstallEvt = null; setEvt(null); dismiss();
  };
  return (
    <div className="nv-wrap"><div className="nv-pwa" role="region" aria-label="Instalar app">
      <span className="nv-pwa-t">{evt ? <><b>Instale o app da Vanguard</b> na tela inicial do celular.</> : <><b>Instale o app:</b> toque em Compartilhar e depois em &quot;Adicionar à Tela de Início&quot;.</>}</span>
      {evt && <button onClick={install}>Instalar app</button>}
      <button className="nv-pwa-x" onClick={dismiss} aria-label="Dispensar">×</button>
    </div></div>
  );
}

// ── Banner de campanha (sorteio) — para trocar/encerrar edite só estas constantes ──
const SORTEIO = {
  id: 'sorteio-rt60-2026-12',             // muda a cada campanha (reabre o banner p/ quem fechou)
  img: '/assets/sorteio-rt60.webp', w: 1000, h: 1094,
  sku: 'RT60',                            // produto aberto ao clicar
  ate: '2026-12-31T23:59:59-03:00',       // fim da vigência (horário de Brasília)
  alt: 'Sorteio da Vanguard: Retatrutida 60 mg. A cada R$ 200,00 em compras, você ganha 1 ticket. Sorteio mensal, tickets ilimitados, mínimo de 15 participantes.',
};
function NvSorteio({ products, go }) {
  const KEY = 'vg-sorteio-' + SORTEIO.id;
  const [gone, setGone] = React.useState(() => { try { return !!localStorage.getItem(KEY); } catch (e) { return false; } });
  let now = Date.now();
  try { if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && window.__vgNow) now = +window.__vgNow; } catch (e) {}
  if (gone || now > new Date(SORTEIO.ate).getTime()) return null;
  const prod = products.find(p => (p.sku || '').toUpperCase() === SORTEIO.sku);
  const open = () => { if (prod) go('produto', prod.id); };
  const dismiss = () => { setGone(true); try { localStorage.setItem(KEY, String(Date.now())); } catch (e) {} };
  return (
    <div className="nv-wrap"><div className="nv-sorteio" role="region" aria-label="Sorteio de Retatrutida 60 mg">
      <button className="nv-sorteio-x" onClick={dismiss} aria-label="Fechar banner do sorteio">×</button>
      <button className="nv-sorteio-img" onClick={open} aria-label="Ver Retatrutida 60 mg" disabled={!prod}>
        <img src={SORTEIO.img} width={SORTEIO.w} height={SORTEIO.h} alt={SORTEIO.alt} loading="eager" decoding="async" />
      </button>
      <div className="nv-sorteio-t">
        <span className="nv-sorteio-tag">Sorteio mensal</span>
        <h2>Retatrutida 60 mg</h2>
        <ul>
          <li>A cada <b>R$ 200,00 em compras</b>, você ganha <b>1 ticket</b></li>
          <li><b>Tickets ilimitados</b></li>
          <li>Mínimo de <b>15 participantes</b></li>
        </ul>
        {prod && <button className="nv-btn" onClick={open}>Ver Retatrutida 60 mg</button>}
      </div>
    </div></div>
  );
}

// PIX com baixa automática (Atenas Pay): QR, copia e cola e contagem regressiva.
// pix = { copia_cola, qr (data:image/png;base64), expires_at }. onRenew opcional (botão "Gerar novo PIX").
function NvPixBox({ pix, onRenew, renewing, renewErr }) {
  const exp = pix && pix.expires_at ? new Date(pix.expires_at).getTime() : 0;
  const [now, setNow] = React.useState(Date.now());
  const [copied, setCopied] = React.useState(false);
  const left = Math.max(0, Math.floor((exp - now) / 1000));
  const expired = !exp || left <= 0;
  React.useEffect(() => {
    setNow(Date.now());
    if (!exp) return;
    const id = setInterval(() => { const t = Date.now(); setNow(t); if (t >= exp) clearInterval(id); }, 1000);
    return () => clearInterval(id);
  }, [exp]);
  if (!pix) return null;
  const copy = async () => {
    let ok = false;
    try { await navigator.clipboard.writeText(pix.copia_cola); ok = true; } catch (e) {}
    if (!ok) {
      try {
        const ta = document.createElement('textarea');
        ta.value = pix.copia_cola; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select(); ok = document.execCommand('copy'); document.body.removeChild(ta);
      } catch (e) {}
    }
    if (ok) { setCopied(true); setTimeout(() => setCopied(false), 2500); }
  };
  const mm = String(Math.floor(left / 60)).padStart(2, '0');
  const ss = String(left % 60).padStart(2, '0');
  if (expired) return (
    <div className="nv-box" style={{ display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'center', textAlign: 'center' }}>
      <b style={{ fontSize: 15 }}>Este PIX venceu</b>
      <span style={{ fontSize: 13, color: 'var(--mu)' }}>Se você já pagou, aguarde alguns segundos que a confirmação aparece aqui.</span>
      {onRenew && <button className="nv-btn" disabled={renewing} onClick={onRenew}>{renewing ? 'Gerando...' : 'Gerar novo PIX'}</button>}
      {renewErr && <span role="alert" style={{ fontSize: 13, color: 'var(--err)' }}>{renewErr}</span>}
    </div>
  );
  return (
    <div className="nv-box" style={{ display: 'flex', flexDirection: 'column', gap: 14, alignItems: 'center' }}>
      {pix.qr && <img src={pix.qr} alt="QR Code do PIX" width="220" height="220" style={{ width: 220, height: 220, maxWidth: '100%', padding: 10, borderRadius: 12, background: '#fff', imageRendering: 'pixelated' }} />}
      <span style={{ fontSize: 13, color: 'var(--mu)' }}>Vence em <b style={{ fontFamily: "'Space Mono',monospace", color: left < 300 ? 'var(--warn)' : 'var(--tx)' }}>{mm}:{ss}</b></span>
      <div style={{ width: '100%', boxSizing: 'border-box', padding: '10px 12px', borderRadius: 10, background: 'var(--bg3)', border: '1px solid var(--ln)', fontFamily: "'Space Mono',monospace", fontSize: 11, color: 'var(--mu)', wordBreak: 'break-all', maxHeight: 64, overflow: 'hidden' }}>{pix.copia_cola}</div>
      <button className="nv-btn" style={{ width: '100%' }} onClick={copy}>{copied ? 'Código copiado ✓' : 'Copiar código PIX'}</button>
      <span style={{ fontSize: 12, color: 'var(--mu2)', textAlign: 'center' }}>Aguardando pagamento · a confirmação é automática</span>
    </div>
  );
}

