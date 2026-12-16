// ── ADMIN NO /novo ───────────────────────────────────────────────────────────
// Casca nova (menu lateral em 4 grupos / abas embaixo no celular) por cima das
// abas antigas do admin: a lógica de cada aba é a mesma do site antigo.
// Só vale com o admin logado (classe .novo-admin no root).
const NVA_GROUPS = [
  { id: 'vendas', label: 'Vendas', icon: <><path d="M5 4h14v16H5z" /><path d="M9 9h6M9 13h6" /></>, items: [
    { id: 'pedidos', label: 'Pedidos', tab: 'pedidos' },
    { id: 'preorders', label: 'Pré-orders', tab: 'preorders' },
    { id: 'clientes', label: 'Clientes', tab: 'clientes' },
    { id: 'cupons', label: 'Cupons', tab: 'cupons' },
    { id: 'sorteio', label: 'Sorteio', tab: 'sorteio' },
  ] },
  { id: 'envios', label: 'Envios', icon: <><path d="M3 7l9-4 9 4-9 4-9-4z" /><path d="M3 7v10l9 4 9-4V7" /></>, items: [
    { id: 'etiquetas', label: 'Etiquetas', tab: 'pedidos' }, // pedidos pagos (botão Etiqueta)
    { id: 'remetentes', label: 'Remetentes', action: 'senders' }, // abre o mesmo modal do botão 📮
    { id: 'mapa', label: 'Mapa', tab: 'mapa' },
  ] },
  { id: 'catalogo', label: 'Catálogo', icon: <path d="M9 3h6v4l4 12a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2l4-12z" />, items: [
    // Itens com `tabs` juntam abas antigas: a casca mostra sub-abas internas (NovaAdminInnerTabs)
    { id: 'produtos', label: 'Produtos e estoque', tab: 'produtos', tabs: [{ tab: 'produtos', label: 'Produtos' }, { tab: 'estoque', label: 'Estoque' }] },
    { id: 'importacao', label: 'Importações', tab: 'importacao' },
    { id: 'combos', label: 'Combos e destaques', tab: 'combos' },
    { id: 'artigos', label: 'Artigos e avisos', tab: 'artigos', tabs: [{ tab: 'artigos', label: 'Artigos' }, { tab: 'avisos', label: 'Avisos' }] },
  ] },
  { id: 'gestao', label: 'Gestão', icon: <><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></>, items: [
    { id: 'financeiro', label: 'Financeiro', tab: 'financeiro' },
    { id: 'config', label: 'Config', tab: 'config' },
  ] },
];
const NVA_ITEMS = NVA_GROUPS.flatMap(g => g.items.map(i => ({ ...i, group: g.id })));
// Item ativo: "Etiquetas" é a aba Pedidos filtrada em "gerar_etiqueta" (pagos sem etiqueta, sem motoboy)
function nvaActiveItem(adminTab, sec, statusFilter) {
  if (adminTab === 'pedidos' && sec === 'etiquetas' && statusFilter === 'gerar_etiqueta') return 'etiquetas';
  const it = NVA_ITEMS.find(i => i.tab === adminTab || (i.tabs && i.tabs.some(t => t.tab === adminTab)));
  return it ? it.id : 'pedidos';
}

const NOVO_ADMIN_CSS = `
.novo-admin{--muted:#8fa9b6;--card:#0a1219;--border:rgba(0,229,195,.12);--vgf-bg:#050a0e;--vgf-surf:#0a1219;--vgf-elev:#0f1c28;--vgf-ac:#00e5c3;--vgf-tx:#e2eaf0;--vgf-mu:#8fa9b6;--vgf-mu2:#6f8b9a;--vgf-warn:#ffc46b;--vgf-err:#ff7b89;--vgf-info:#60b4ff;--vgf-ln:rgba(0,229,195,.12);--vgf-ln2:rgba(226,234,240,.07)}
.novo-admin>nav,.novo-admin>.hero-banner,.novo-admin>.site-footer,.novo-admin>.mobile-bottom-nav,.novo-admin>.app>aside{display:none!important}
.novo-admin>.app{display:block;padding:0 0 0 240px;max-width:none;margin:0;min-height:100vh}
.novo-admin>.app>main{max-width:1200px;padding:26px 30px 56px;margin:0;min-width:0}
.novo-admin .admin-tabs,.novo-admin .view .page-tag{display:none!important}
.novo-admin .page-title{font-family:'Syne',sans-serif;font-size:26px;font-weight:800;letter-spacing:-.4px;background:none;-webkit-text-fill-color:#e2eaf0;color:#e2eaf0;margin:0}
.nva-side{position:fixed;top:0;left:0;bottom:0;width:240px;z-index:60;overflow-y:auto;padding:22px 14px;background:#0a1219;border-right:1px solid rgba(0,229,195,.12);display:flex;flex-direction:column;gap:20px;font-family:'DM Sans',sans-serif;scrollbar-width:thin;scrollbar-color:rgba(0,229,195,.2) transparent}
.nva-brand{font-family:'Syne',sans-serif;font-weight:800;font-size:18px;letter-spacing:-.3px;padding:0 10px;color:#e2eaf0;display:flex;align-items:baseline;gap:6px}
.nva-brand span{font-family:'Space Mono',monospace;font-size:10px;font-weight:600;letter-spacing:.8px;text-transform:uppercase;color:#00e5c3;opacity:.85}
.nva-grp{display:flex;flex-direction:column;gap:3px}
.nva-gl{padding:0 10px 6px;font-family:'Space Mono',monospace;font-size:10.5px;font-weight:700;letter-spacing:.9px;text-transform:uppercase;color:#6f8b9a}
.nva-it{display:flex;justify-content:space-between;align-items:center;width:100%;height:40px;padding:0 12px;border-radius:10px;border:1px solid transparent;background:none;color:#b9ccd6;font-family:inherit;font-size:14px;font-weight:500;text-align:left;cursor:pointer;transition:background .15s,color .15s,border-color .15s}
.nva-it:hover{background:rgba(0,229,195,.05);color:#e2eaf0}
.nva-it.on{background:rgba(0,229,195,.1);border-color:rgba(0,229,195,.18);color:#00e5c3;font-weight:600}
.nva-it b,.nva-tabs b,.nva-sub b{font-family:'Space Mono',monospace;font-size:11.5px;font-weight:700;color:#ffc46b}
.nva-foot{margin-top:auto;display:flex;flex-direction:column;gap:8px;padding:12px 8px 0;border-top:1px solid rgba(0,229,195,.1)}
.nva-foot button,.nva-exit{height:40px;padding:0 14px;border-radius:10px;border:1px solid rgba(0,229,195,.25);background:transparent;color:#00e5c3;font-family:'DM Sans',sans-serif;font-size:13px;font-weight:600;cursor:pointer;transition:background .15s,border-color .15s}
.nva-foot button:hover,.nva-exit:hover{background:rgba(0,229,195,.08);border-color:rgba(0,229,195,.45)}
.nva-foot span{font-family:'Space Mono',monospace;font-size:10px;color:#6f8b9a}
.nva-tabs,.nva-sub,.nva-exit{display:none}
.novo-admin .admin-stat{background:#0a1219;border:1px solid rgba(0,229,195,.12);border-radius:16px;padding:16px 18px}
.novo-admin .admin-stat-label{font-family:'DM Sans',sans-serif;font-size:12px;letter-spacing:0;text-transform:none;color:#8fa9b6}
.novo-admin .admin-stat-value{font-family:'Space Mono',monospace;font-size:22px;font-weight:700;color:#e2eaf0}
.novo-admin .admin-action-btn{font-family:'DM Sans',sans-serif;font-size:13px;font-weight:600;min-height:40px;padding:8px 14px;border-radius:10px;border-color:rgba(0,229,195,.2);color:#c7d6de;transition:border-color .15s,color .15s,background .15s}
.novo-admin .admin-action-btn:hover{border-color:rgba(0,229,195,.45);color:#00e5c3;background:rgba(0,229,195,.05)}
.novo-admin .admin-table{background:#0a1219;border-radius:16px;border:1px solid rgba(0,229,195,.12)}
.novo-admin .admin-table-header{font-family:'DM Sans',sans-serif;font-size:12px;font-weight:700;letter-spacing:0;text-transform:none;color:#8fa9b6;background:#0f1c28}
.nvp-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:14px;margin:16px 0 20px}
.nvp-kpis>div{display:flex;flex-direction:column;gap:5px;padding:16px 18px;border-radius:16px;background:#0a1219;border:1px solid rgba(0,229,195,.12);min-width:0}
.nvp-kpis span{font-size:12px;color:#8fa9b6}
.nvp-kpis b{font-family:'Space Mono',monospace;font-size:22px;color:#e2eaf0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.nvp-kpis b.nvp-c-warn{color:#ffc46b}.nvp-kpis b.nvp-c-ok{color:#00e5c3}
.novo-admin .nvp-search input{height:42px;font-size:14px!important;background:#0f1c28!important;border-color:rgba(0,229,195,.18)!important;border-radius:10px!important}
.novo-admin .nvp-filters{gap:8px!important}
.novo-admin .nvp-filters button{height:36px;padding:0 14px!important;border-radius:18px!important;font-family:'DM Sans',sans-serif!important;font-size:13px!important;font-weight:600}
.nvp-wrap{display:grid;grid-template-columns:minmax(0,1fr);gap:20px;align-items:start}
/* base (celular e tablet): um card por pedido; >=1100px vira linha + painel de detalhe */
.nvp-list{display:flex;flex-direction:column;gap:10px;min-width:0}
.nvp-empty{padding:32px 20px;text-align:center;color:#a9bfcb;font-size:14px;border-radius:16px;background:#0a1219;border:1px solid rgba(0,229,195,.12)}
.nvp-row{display:flex;flex-direction:column;gap:10px;padding:14px;border-radius:16px;background:#0a1219;border:1px solid rgba(0,229,195,.12);min-width:0}
.nvp-head{display:grid;grid-template-columns:minmax(0,1fr) auto;grid-template-areas:"who tot" "who st";gap:4px 10px;align-items:start;min-width:0;padding:0;border:none;background:none;color:#e2eaf0;font-family:'DM Sans',sans-serif;text-align:left;cursor:pointer}
.nvp-head .nvp-who{grid-area:who}.nvp-head .nvp-tot{grid-area:tot;justify-self:end}.nvp-head .nvp-stc{grid-area:st;justify-self:end}
.nvp-row .nvp-next{height:46px;border-radius:12px;font-size:14px}
@keyframes nvp-alerta{0%,100%{background:rgba(255,59,59,.07);box-shadow:inset 4px 0 0 #ff3b3b}50%{background:rgba(255,59,59,.26);box-shadow:inset 4px 0 0 #ff3b3b,0 0 18px rgba(255,59,59,.35)}}
@keyframes nvp-alerta-pill{50%{opacity:.35}}
.nvp-list .nvp-row.nvp-alert{border-color:rgba(255,59,59,.6);animation:nvp-alerta 1.1s ease-in-out infinite}
.nvp-list .nvp-row.nvp-alert .nvp-pill{background:#ff3b3b;color:#fff;animation:nvp-alerta-pill 1.1s steps(1) infinite}
.nvp-list .nvp-row.nvp-alert .nvp-who b{color:#ff8a8a}
.nvp-who{display:flex;flex-direction:column;gap:2px;min-width:0}
.nvp-who b{font-size:14px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.nvp-who small{font-size:12px;color:#a9bfcb;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.nvp-who code,.nvp-ph code{font-family:'Space Mono',monospace;color:#00e5c3;font-weight:700}
.nvp-tot{font-family:'Space Mono',monospace;font-size:13px;font-weight:700;white-space:nowrap}
.nvp-gtag{align-self:flex-start;margin:2px 0;padding:2px 8px;border-radius:8px;border:1px solid rgba(0,229,195,.35);background:rgba(0,229,195,.1);color:#5ff3dc;font-size:12px;font-weight:700;white-space:nowrap}
.nvp-group .nvp-who small.nvp-items{white-space:normal}
.nvp-pill{display:inline-block;padding:4px 10px;border-radius:8px;font-size:12px;font-weight:700;white-space:nowrap}
.nvp-st-pendente{background:rgba(255,107,53,.14);color:#ffb38f}
.nvp-st-gerar_etiqueta{background:rgba(255,200,60,.14);color:#ffd166}
.nvp-st-pendente_envio{background:rgba(180,130,255,.16);color:#c9a8ff}
.nvp-st-transito{background:rgba(0,168,255,.14);color:#7cc9ff}
.nvp-st-entregue{background:rgba(0,229,195,.14);color:#5ff3dc}
.nvp-st-extraviado{background:rgba(255,80,80,.14);color:#ff8a8a}
.nvp-acts{display:flex;flex-direction:column;gap:6px;min-width:0}
.nvp-next{height:36px;padding:0 12px;border-radius:10px;border:1px solid rgba(0,229,195,.3);background:transparent;color:#00e5c3;font-family:'DM Sans',sans-serif;font-size:13px;font-weight:700;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.nvp-next.primary{border-color:#00e5c3;background:#00e5c3;color:#04110e}
.nvp-next:hover{filter:brightness(1.08)}
.nvp-sec{display:flex;flex-wrap:wrap;gap:0 14px}
.nvp-sec button,.nvp-link{padding:2px 0;min-height:34px;border:none;background:none;color:#8fc9bf;font-family:'DM Sans',sans-serif;font-size:12px;font-weight:600;cursor:pointer;text-align:left}
.nvp-sec button:hover,.nvp-link:hover{color:#00e5c3;text-decoration:underline}
.nvp-sec .nvp-del,.nvp-link.nvp-del{color:#d08a8a}
.nvp-total{display:flex;justify-content:flex-end;gap:24px;padding:14px 16px;border-radius:14px;background:#0a1219;font-family:'Space Mono',monospace;font-size:13px;color:#a9bfcb}
.nvp-total b{color:#00e5c3}
.nvp-panel{display:none}
@media (min-width:1100px){
  .nvp-wrap{grid-template-columns:minmax(0,1fr) 320px}
  .nvp-list{gap:0;border-radius:16px;border:1px solid rgba(0,229,195,.12);background:#0a1219;overflow:hidden}
  .nvp-empty,.nvp-total{border-radius:0}
  .nvp-total{border-top:1px solid rgba(0,229,195,.1)}
  .nvp-row{display:grid;grid-template-columns:minmax(0,1fr) 170px;gap:12px;align-items:center;padding:10px 16px;border:none;border-top:1px solid rgba(0,229,195,.08);border-radius:0;background:none}
  .nvp-row:first-child{border-top:none}
  .nvp-row.on{background:rgba(0,229,195,.06)}
  .nvp-head{grid-template-columns:minmax(0,1fr) 100px 96px;grid-template-areas:"who tot st";align-items:center;gap:12px;padding:4px 0}
  .nvp-head .nvp-tot,.nvp-head .nvp-stc{justify-self:start}
  .nvp-row .nvp-next{height:36px;border-radius:10px;font-size:13px}
  .nvp-row .nvp-sec{gap:0 10px}
  .nvp-row .nvp-sec button{min-height:24px}
  .nvp-panel{display:flex;flex-direction:column;gap:14px;position:sticky;top:20px;padding:18px;border-radius:16px;background:#0a1219;border:1px solid rgba(0,229,195,.14);min-width:0}
  .nvp-ph{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:16px}
  .nvp-prog{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:4px}
  .nvp-prog span{height:5px;border-radius:3px;background:#1d3140}
  .nvp-prog span.on{background:#00e5c3}
  .nvp-sect{display:flex;flex-direction:column;gap:4px;padding-top:12px;border-top:1px solid rgba(0,229,195,.1);font-size:13px;color:#c7d6de;overflow-wrap:anywhere}
  .nvp-sect b{font-size:15px;color:#e2eaf0}
  .nvp-lbl{font-size:12px;font-weight:700;letter-spacing:.6px;text-transform:uppercase;color:#a9bfcb}
  .nvp-mut{color:#a9bfcb;font-size:12px}
  .nvp-sum{display:flex;justify-content:space-between;padding-top:6px;font-size:15px;font-weight:700;color:#e2eaf0}
  .nvp-sum b{font-family:'Space Mono',monospace}
  .nvp-pacts{gap:8px}
  .nvp-pacts .nvp-next{height:42px;font-size:14px}
  .nvp-pacts .nvp-next.primary{height:46px}
}
.nva-inner{display:flex;gap:4px;margin:16px 0 18px;padding:4px;border-radius:12px;background:#0a1219;border:1px solid rgba(0,229,195,.12);width:max-content;max-width:100%}
.nva-inner button{height:38px;padding:0 18px;border-radius:9px;border:none;background:transparent;color:#a9bfcb;font-family:'DM Sans',sans-serif;font-size:14px;font-weight:600;cursor:pointer}
.nva-inner button:hover{color:#e2eaf0}
.nva-inner button.on{background:rgba(0,229,195,.14);color:#00e5c3}

/* ── VGF: Clean Dark/Teal Finance & Admin Design System ── */
.vgf-wrap{display:flex;flex-direction:column;gap:20px;min-width:0;font-family:'DM Sans',sans-serif;color:var(--vgf-tx)}
.vgf-wrap *{box-sizing:border-box}
.vgf-wrap [data-testid="saque-atenas"]{margin-bottom:0!important;background:var(--vgf-surf)!important;border:1px solid var(--vgf-ln)!important;border-radius:16px!important;padding:20px!important}
.vgf-head{display:flex;justify-content:space-between;align-items:flex-end;gap:16px;flex-wrap:wrap;padding:2px 0 4px}
.vgf-kick{display:block;font-family:'Space Mono',monospace;font-size:11px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;color:var(--vgf-ac)}
.vgf-title{margin:4px 0 0;font-family:'Syne',sans-serif;font-size:26px;font-weight:800;letter-spacing:-.4px;color:var(--vgf-tx);line-height:1.15}
.vgf-sub{margin:4px 0 0;font-size:13px;color:var(--vgf-mu);line-height:1.4}
.vgf-actions{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.vgf-btn{height:42px;padding:0 16px;border-radius:10px;border:none;background:var(--vgf-ac);color:#04110e;font-family:'DM Sans',sans-serif;font-size:13.5px;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:7px;white-space:nowrap;transition:filter .15s,transform .12s}
.vgf-btn:hover{filter:brightness(1.06)}
.vgf-btn:active{transform:translateY(1px)}
.vgf-btn2{height:42px;padding:0 14px;border-radius:10px;border:1px solid rgba(0,229,195,.22);background:var(--vgf-surf);color:#d6e4ec;font-family:'DM Sans',sans-serif;font-size:13px;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:7px;white-space:nowrap;transition:border-color .15s,color .15s,background .15s}
.vgf-btn2:hover{border-color:rgba(0,229,195,.48);color:var(--vgf-ac);background:rgba(0,229,195,.05)}
.vgf-btn-sm{min-height:36px;padding:0 12px;border-radius:8px;font-size:12.5px}
.vgf-alert{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:12px 16px;border-radius:14px;border:1px solid var(--vgf-ln);background:var(--vgf-surf);font-size:13.5px;line-height:1.45;color:#d6e4ec}
.vgf-alert.ok{border-color:rgba(0,229,195,.26);background:rgba(0,229,195,.05);color:#ccf8ef}
.vgf-alert.warn{border-color:rgba(255,196,107,.28);background:rgba(255,196,107,.06);color:#f4e2c6}
.vgf-alert-main{display:flex;flex-direction:column;gap:2px;min-width:0;flex:1 1 240px}
.vgf-alert-main b{font-weight:700;color:var(--vgf-tx)}
.vgf-alert-main small{font-size:12.5px;color:var(--vgf-mu)}
.vgf-alert-acts{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.vgf-kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px}
.vgf-kpi{display:flex;flex-direction:column;gap:6px;padding:16px 18px;border-radius:16px;background:var(--vgf-surf);border:1px solid var(--vgf-ln);min-width:0;transition:border-color .15s}
.vgf-kpi:hover{border-color:rgba(0,229,195,.24)}
.vgf-kpi-lbl{font-size:12px;font-weight:500;color:var(--vgf-mu);line-height:1.3}
.vgf-kpi-val{font-family:'Space Mono',monospace;font-size:20px;font-weight:700;color:var(--vgf-tx);letter-spacing:-.4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-variant-numeric:tabular-nums}
.vgf-kpi-val.ac{color:var(--vgf-ac)}
.vgf-kpi-val.warn{color:var(--vgf-warn)}
.vgf-kpi-val.err{color:var(--vgf-err)}
.vgf-kpi-sub{font-size:12px;color:var(--vgf-mu2);line-height:1.45;overflow-wrap:anywhere}
.vgf-card{display:flex;flex-direction:column;gap:14px;padding:20px;border-radius:16px;background:var(--vgf-surf);border:1px solid var(--vgf-ln);min-width:0}
.vgf-card.accent{border-color:rgba(0,229,195,.22)}
.vgf-card-head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap}
.vgf-card-title{margin:4px 0 0;font-family:'Syne',sans-serif;font-size:17px;font-weight:700;color:var(--vgf-tx);line-height:1.25}
.vgf-card-meta{font-family:'Space Mono',monospace;font-size:12px;color:var(--vgf-mu);line-height:1.4}
.vgf-dre{display:flex;flex-direction:column}
.vgf-dre-row{display:flex;justify-content:space-between;align-items:baseline;gap:14px;padding:11px 0;border-bottom:1px solid var(--vgf-ln2)}
.vgf-dre-row>div{display:flex;flex-direction:column;gap:2px;min-width:0;font-size:13.5px;color:var(--vgf-tx)}
.vgf-dre-row small{font-size:12px;color:var(--vgf-mu2);line-height:1.4}
.vgf-dre-row>b{font-family:'Space Mono',monospace;font-size:14px;font-weight:700;white-space:nowrap;flex-shrink:0;font-variant-numeric:tabular-nums}
.vgf-dre-row.sub{background:var(--vgf-elev);padding:12px 14px;margin:6px 0;border-radius:10px;border:1px solid rgba(0,229,195,.12)}
.vgf-dre-row.tot{border-bottom:none;border-top:1px solid rgba(0,229,195,.18);padding:15px 0 2px;margin-top:4px;align-items:center}
.vgf-dre-tot-title{font-family:'Syne',sans-serif;font-size:16px;font-weight:800;letter-spacing:-.2px;color:var(--vgf-tx)}
.vgf-dre-tot-val{font-family:'Space Mono',monospace;font-size:20px;font-weight:700;white-space:nowrap;text-align:right;font-variant-numeric:tabular-nums}
.vgf-grid-2{display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:18px;align-items:start}
.vgf-legend{display:flex;align-items:center;gap:12px;font-size:12px;color:var(--vgf-mu);flex-wrap:wrap}
.vgf-legend i{display:inline-block;width:9px;height:9px;border-radius:3px;margin-right:5px;vertical-align:middle}
.vgf-bar-track{flex:1;height:8px;border-radius:999px;background:var(--vgf-elev);overflow:hidden;min-width:48px}
.vgf-bar-fill{height:100%;border-radius:999px;background:var(--vgf-ac);transition:width .35s ease}
.vgf-bar-fill.ac{background:var(--vgf-ac)}
.vgf-bar-fill.warn{background:var(--vgf-warn)}
.vgf-bar-fill.err{background:var(--vgf-err)}
.vgf-bar-fill.info{background:var(--vgf-info)}
.vgf-month-list{display:flex;flex-direction:column;gap:10px}
.vgf-month-item{padding:12px 14px;border-radius:12px;background:var(--vgf-elev);border:1px solid var(--vgf-ln2);display:flex;flex-direction:column;gap:8px}
.vgf-month-item.on{border-color:rgba(0,229,195,.36);background:rgba(0,229,195,.06)}
.vgf-month-top{display:flex;justify-content:space-between;align-items:baseline;gap:8px;flex-wrap:wrap;font-size:13px}
.vgf-month-bar-row{display:flex;align-items:center;gap:10px}
.vgf-month-num{font-family:'Space Mono',monospace;font-size:11.5px;min-width:92px;text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}
.vgf-cat-list{display:flex;flex-direction:column;gap:11px}
.vgf-cat-item{display:flex;flex-direction:column;gap:5px}
.vgf-cat-top{display:flex;justify-content:space-between;align-items:baseline;gap:10px;font-size:13px}
.vgf-cat-name{color:var(--vgf-tx);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.vgf-table-wrap{overflow-x:auto;border-radius:12px;border:1px solid var(--vgf-ln);background:#070e14;-webkit-overflow-scrolling:touch}
.vgf-table{width:100%;border-collapse:collapse;font-size:13px}
.vgf-table th{text-align:left;padding:10px 12px;background:var(--vgf-elev);color:var(--vgf-mu);font-size:11px;font-weight:700;letter-spacing:.5px;text-transform:uppercase;border-bottom:1px solid var(--vgf-ln);white-space:nowrap}
.vgf-table td{padding:10px 12px;border-bottom:1px solid rgba(226,234,240,.05);color:var(--vgf-tx);vertical-align:middle}
.vgf-table tbody tr:last-child td{border-bottom:none}
.vgf-table tbody tr:hover{background:rgba(0,229,195,.035)}
.vgf-table tfoot td{padding:10px 12px;background:rgba(15,28,40,.75);border-top:1px solid var(--vgf-ln);font-weight:700}
.vgf-table .num{font-family:'Space Mono',monospace;text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}
.vgf-table .mono{font-family:'Space Mono',monospace;white-space:nowrap;font-variant-numeric:tabular-nums}
.vgf-pill{display:inline-flex;align-items:center;gap:5px;padding:3px 9px;border-radius:999px;font-size:11.5px;font-weight:600;background:var(--vgf-elev);color:#c7d6de;border:1px solid rgba(226,234,240,.08);white-space:nowrap}
.vgf-pill.ok{background:rgba(0,229,195,.12);color:#5ff3dc;border-color:rgba(0,229,195,.22)}
.vgf-pill.warn{background:rgba(255,196,107,.12);color:#ffc46b;border-color:rgba(255,196,107,.22)}
.vgf-pill.err{background:rgba(255,123,137,.12);color:#ff9aa6;border-color:rgba(255,123,137,.22)}
.vgf-pill.info{background:rgba(96,180,255,.12);color:#85c8ff;border-color:rgba(96,180,255,.22)}
.vgf-mini-kpis{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
.vgf-mini-kpi{padding:12px 13px;border-radius:12px;background:var(--vgf-elev);border:1px solid var(--vgf-ln2);display:flex;flex-direction:column;gap:4px;min-width:0}
.vgf-mini-kpi span{font-size:11.5px;color:var(--vgf-mu)}
.vgf-mini-kpi b{font-family:'Space Mono',monospace;font-size:15px;font-weight:700;color:var(--vgf-tx);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-variant-numeric:tabular-nums}
.vgf-presets{display:flex;flex-wrap:wrap;gap:8px}
.vgf-preset{min-height:36px;padding:6px 12px;border-radius:999px;border:1px solid rgba(0,229,195,.16);background:var(--vgf-elev);color:#c7d6de;font-family:'DM Sans',sans-serif;font-size:12.5px;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;gap:6px;transition:border-color .15s,background .15s,color .15s}
.vgf-preset:hover,.vgf-preset.on{border-color:var(--vgf-ac);background:rgba(0,229,195,.12);color:var(--vgf-ac)}
.vgf-form{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:12px;padding:16px;border-radius:14px;background:var(--vgf-elev);border:1px solid var(--vgf-ln);align-items:end}
.vgf-field{display:flex;flex-direction:column;gap:5px;min-width:0}
.vgf-field.span-2{grid-column:span 2}
.vgf-field label{font-size:11.5px;font-weight:600;color:var(--vgf-mu)}
.vgf-input,.vgf-select{width:100%;height:42px;padding:0 12px;border-radius:10px;border:1px solid rgba(0,229,195,.16);background:var(--vgf-surf);color:var(--vgf-tx);font-family:'DM Sans',sans-serif;font-size:13.5px;outline:none;transition:border-color .15s;min-width:0}
.vgf-input:focus,.vgf-select:focus{border-color:var(--vgf-ac)}
.vgf-select option{background:#0a1219;color:#e2eaf0}
.vgf-inline-list{display:flex;flex-direction:column;gap:8px;max-height:300px;overflow-y:auto;padding-right:2px}
.vgf-inline-row{display:grid;grid-template-columns:minmax(0,1fr) 104px 116px auto;gap:8px;align-items:center;padding:10px 12px;border-radius:12px;background:var(--vgf-elev);border:1px solid var(--vgf-ln2)}
.vgf-inline-who{display:flex;flex-direction:column;gap:2px;min-width:0}
.vgf-inline-who b{font-size:13px;color:var(--vgf-tx);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.vgf-inline-who small{font-family:'Space Mono',monospace;font-size:11px;color:var(--vgf-mu);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.vgf-tags{display:flex;flex-wrap:wrap;gap:8px}
.vgf-tag{display:inline-flex;align-items:center;gap:7px;padding:5px 10px;border-radius:10px;background:var(--vgf-elev);border:1px solid var(--vgf-ln2);font-family:'Space Mono',monospace;font-size:11.5px;color:var(--vgf-mu);max-width:100%}
.vgf-tag strong{color:var(--vgf-warn)}
.vgf-tag button{background:none;border:none;color:var(--vgf-mu2);cursor:pointer;padding:2px 4px;line-height:1;font-size:12px;border-radius:6px}
.vgf-tag button:hover{color:var(--vgf-err);background:rgba(255,123,137,.12)}
.vgf-del-btn{width:34px;height:34px;border-radius:8px;border:1px solid rgba(255,123,137,.22);background:rgba(255,123,137,.06);color:var(--vgf-err);display:inline-flex;align-items:center;justify-content:center;cursor:pointer;font-size:13px;transition:background .15s,border-color .15s}
.vgf-del-btn:hover{background:rgba(255,123,137,.16);border-color:rgba(255,123,137,.45)}
.vgf-rank-list{display:flex;flex-direction:column;gap:10px}
.vgf-rank-row{display:grid;grid-template-columns:28px minmax(0,1fr) 100px 44px 96px;align-items:center;gap:10px;padding:10px 12px;border-radius:12px;background:var(--vgf-elev);border:1px solid var(--vgf-ln2);font-size:13px}
.vgf-rank-pos{font-family:'Space Mono',monospace;font-size:12px;color:var(--vgf-mu);text-align:center}
.vgf-rank-name{font-weight:600;color:var(--vgf-tx);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.vgf-7d{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:8px;padding-top:6px}
.vgf-7d-col{display:flex;flex-direction:column;align-items:center;gap:6px;min-width:0}
.vgf-7d-val{font-family:'Space Mono',monospace;font-size:10.5px;color:var(--vgf-ac);text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.vgf-7d-bar-wrap{width:100%;height:70px;border-radius:8px;background:var(--vgf-elev);display:flex;align-items:flex-end;padding:3px;overflow:hidden}
.vgf-7d-bar{width:100%;border-radius:5px;background:linear-gradient(180deg,#00e5c3,rgba(0,229,195,.32));min-height:4px;transition:height .35s ease}
.vgf-7d-lbl{font-family:'Space Mono',monospace;font-size:10.5px;color:var(--vgf-mu);text-transform:capitalize}
.vgf-lot{padding:14px 16px;border-radius:12px;background:var(--vgf-elev);border:1px solid var(--vgf-ln2);display:flex;flex-direction:column;gap:10px}
.vgf-lot-top{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap}
.vgf-sep{height:1px;background:var(--vgf-ln);margin:2px 0}
.vgf-empty{padding:18px 14px;border-radius:12px;background:var(--vgf-elev);color:var(--vgf-mu);font-size:13px;text-align:center}
.vgf-qmodal-back{position:fixed;inset:0;z-index:3000;background:rgba(3,7,11,.76);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:16px}
.vgf-qmodal{width:100%;max-width:480px;max-height:90vh;overflow-y:auto;background:var(--vgf-surf);border:1px solid rgba(0,229,195,.24);border-radius:18px;padding:22px;box-shadow:0 24px 64px rgba(0,0,0,.62);display:flex;flex-direction:column;gap:16px;color:var(--vgf-tx);font-family:'DM Sans',sans-serif}
.vgf-qmodal-head{display:flex;justify-content:space-between;align-items:center;gap:12px}
.vgf-qmodal-head h3{margin:0;font-family:'Syne',sans-serif;font-size:19px;font-weight:800;color:var(--vgf-tx)}
.vgf-qmodal-close{width:36px;height:36px;border-radius:10px;border:1px solid var(--vgf-ln);background:var(--vgf-elev);color:var(--vgf-mu);cursor:pointer;display:inline-flex;align-items:center;justify-content:center;font-size:15px}
.vgf-qmodal-close:hover{color:var(--vgf-tx);border-color:rgba(0,229,195,.35)}
.vgf-qmodal-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.vgf-qmodal-foot{display:flex;justify-content:flex-end;gap:10px;padding-top:4px}

@media (max-width:1020px){
  .vgf-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}
}
@media (max-width:759px){
  .nva-inner{width:auto;margin:0 0 14px}
  .nva-inner button{flex:1}
  .nvp-kpis{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:0 0 14px}
  .nvp-kpis>div{padding:10px 12px;border-radius:12px}
  .nvp-kpis b{font-size:18px}
  .nva-side{display:none}
  .novo-admin>.app{padding:0}
  .novo-admin>.app>main{padding:14px 14px 96px;width:100%;max-width:100%}
  .nva-tabs{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));position:fixed;left:0;right:0;bottom:0;z-index:60;padding:6px 8px calc(10px + env(safe-area-inset-bottom));background:#0a1219;border-top:1px solid rgba(0,229,195,.12)}
  .nva-tabs button{position:relative;height:52px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;border:none;background:none;color:#a9bfcb;font-family:'DM Sans',sans-serif;font-size:11px;cursor:pointer}
  .nva-tabs button.on{color:#00e5c3;font-weight:700}
  .nva-tabs b{position:absolute;top:2px;left:calc(50% + 8px);font-size:10px}
  .nva-sub{display:flex;gap:8px;overflow-x:auto;margin:12px -14px 14px;padding:0 14px;scrollbar-width:none}
  .nva-sub button{flex-shrink:0;height:40px;padding:0 14px;border-radius:20px;border:1px solid rgba(0,229,195,.2);background:transparent;color:#c7d6de;font-family:'DM Sans',sans-serif;font-size:13px;font-weight:600;white-space:nowrap;cursor:pointer}
  .nva-sub button.on{background:#00e5c3;color:#04110e;border-color:#00e5c3}
  .nva-sub button.on b{color:#04110e}
  .nva-exit{display:inline-flex;align-items:center;white-space:nowrap;height:36px;padding:0 11px;font-size:12.5px;margin-right:auto}
  .nva-topbar{gap:8px!important}
  .nva-topbar-acts{width:100%;justify-content:flex-end;gap:6px!important}
  .novo-admin .page-title{font-size:22px}
  .vgf-title{font-size:22px}
  .vgf-actions{width:100%}
  .vgf-actions .vgf-btn,.vgf-actions .vgf-btn2{flex:1 1 auto;min-height:44px}
  .vgf-btn,.vgf-btn2,.vgf-btn-sm,.vgf-preset,.vgf-input,.vgf-select{min-height:42px}
  .vgf-del-btn{width:40px;height:40px}
  .vgf-kpis{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
  .vgf-kpi{padding:13px 14px;border-radius:14px}
  .vgf-kpi-val{font-size:16.5px}
  .vgf-card{padding:16px;border-radius:14px}
  .vgf-grid-2{grid-template-columns:minmax(0,1fr);gap:14px}
  .vgf-form{grid-template-columns:minmax(0,1fr);padding:14px}
  .vgf-field.span-2{grid-column:span 1}
  .vgf-mini-kpis{grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px}
  .vgf-inline-row{grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px}
  .vgf-inline-who{grid-column:1 / -1}
  .vgf-inline-row .vgf-btn{grid-column:1 / -1;width:100%}
  .vgf-rank-row{grid-template-columns:24px minmax(0,1fr) auto auto;gap:8px}
  .vgf-rank-row .vgf-bar-track{display:none}
  .vgf-7d{gap:4px}
  .vgf-7d-val{font-size:9.5px}
  .vgf-dre-row{gap:10px}
  .vgf-dre-tot-val{font-size:17px}
  .vgf-qmodal{padding:18px;border-radius:16px}
  .vgf-qmodal-grid{grid-template-columns:minmax(0,1fr)}
  /* abas antigas com grade fixa que estouravam a 375px */
  .novo-admin .notice-editor-row{grid-template-columns:1fr!important}
  .novo-admin .fin-cards{grid-template-columns:repeat(2,minmax(0,1fr))!important}
  .novo-admin .nva-wrapgrid{grid-template-columns:repeat(2,minmax(0,1fr))!important}
  .novo-admin .nva-scrollx{overflow-x:auto}
  .novo-admin .nva-scrollx>*{min-width:680px}
}`;

function NovaAdminShell({ active, onPick, badges, onExit, versionTag }) {
  const grp = NVA_GROUPS.find(g => g.items.some(i => i.id === active)) || NVA_GROUPS[0];
  const groupBadge = g => g.items.reduce((s, i) => s + (badges[i.id] || 0), 0);
  return <>
    <div className="nva-side" role="navigation" aria-label="Admin">
      <div className="nva-brand">VANGUARD<span>admin</span></div>
      {NVA_GROUPS.map(g => (
        <div className="nva-grp" key={g.id}>
          <span className="nva-gl">{g.label}</span>
          {g.items.map(it => (
            <button key={it.id} className={'nva-it' + (it.id === active ? ' on' : '')} aria-current={it.id === active ? 'page' : undefined} onClick={() => onPick(it)}>
              {it.label}{badges[it.id] > 0 && <b>{badges[it.id]}</b>}
            </button>
          ))}
        </div>
      ))}
      <div className="nva-foot">
        <button onClick={onExit}>← Ver loja</button>
        <span>{versionTag}</span>
      </div>
    </div>
    <div className="nva-tabs" role="navigation" aria-label="Seções do admin">
      {NVA_GROUPS.map(g => (
        <button key={g.id} className={g.id === grp.id ? 'on' : ''} aria-current={g.id === grp.id ? 'page' : undefined} onClick={() => { if (g.id !== grp.id) onPick(g.items[0]); }}>
          <NvIcon d={g.icon} />{g.label}{groupBadge(g) > 0 && <b>{groupBadge(g)}</b>}
        </button>
      ))}
    </div>
  </>;
}

// Sub-abas do grupo atual (só no celular; no desktop o menu lateral já mostra tudo)
function NovaAdminSub({ active, onPick, badges }) {
  const grp = NVA_GROUPS.find(g => g.items.some(i => i.id === active)) || NVA_GROUPS[0];
  return (
    <div className="nva-sub" role="navigation" aria-label={grp.label}>
      {grp.items.map(it => (
        <button key={it.id} className={it.id === active ? 'on' : ''} aria-pressed={it.id === active} onClick={() => onPick(it)}>
          {it.label}{badges[it.id] > 0 && <> <b>{badges[it.id]}</b></>}
        </button>
      ))}
    </div>
  );
}

// Abas internas de um item que junta duas abas antigas (Produtos/Estoque, Artigos/Avisos)
function NovaAdminInnerTabs({ active, adminTab, setAdminTab }) {
  const it = NVA_ITEMS.find(i => i.id === active);
  if (!it || !it.tabs) return null;
  return (
    <div className="nva-inner" role="tablist" aria-label={it.label}>
      {it.tabs.map(t => (
        <button key={t.tab} role="tab" aria-selected={adminTab === t.tab} className={adminTab === t.tab ? 'on' : ''} onClick={() => { if (adminTab !== t.tab) { setAdminTab(t.tab); window.scrollTo(0, 0); } }}>
          {t.label}
        </button>
      ))}
    </div>
  );
}

