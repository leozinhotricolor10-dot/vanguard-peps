const NOVO_CSS = `
.novo-mode>nav,.novo-mode>.hero-banner,.novo-mode>.app,.novo-mode>.site-footer,.novo-mode>.mobile-bottom-nav{display:none!important}
.nv{--bg:#050a0e;--bg2:#0a1219;--bg3:#0f1c28;--ac:#00e5c3;--tx:#e2eaf0;--mu:#a9bfcb;--mu2:#7d9aa8;--ln:rgba(0,229,195,.12);--warn:#ffc46b;--err:#ff9f80;
  min-height:100vh;background:var(--bg);color:var(--tx);font-family:'DM Sans',sans-serif;position:relative;z-index:1;overflow-x:clip}
.nv *{box-sizing:border-box}
.nv button,.nv input{font-family:inherit}
.nv a{color:var(--ac);text-decoration:none}
.nv-wrap{max-width:1100px;margin:0 auto;padding:0 16px}
.nv-top{position:sticky;top:0;z-index:20;background:rgba(5,10,14,.94);border-bottom:1px solid var(--ln);backdrop-filter:blur(6px)}
.nv-top .nv-wrap{display:flex;align-items:center;gap:8px;height:60px}
.nv .nv-logo{font-family:'Syne',sans-serif;font-weight:800;font-size:20px;letter-spacing:.5px;background:none;border:none;color:var(--tx);cursor:pointer;padding:0}
.nv-links{display:none;gap:4px;margin-left:16px}
.nv-links button{height:40px;padding:0 12px;border:none;background:none;color:var(--mu);font-size:14px;cursor:pointer;border-radius:10px}
.nv-links button:hover{color:var(--tx)}
.nv-ico{width:44px;height:44px;border-radius:12px;border:none;background:transparent;color:var(--tx);display:flex;align-items:center;justify-content:center;cursor:pointer;position:relative}
.nv-calcico{color:var(--tx)}
.nv-cartbtn{background:rgba(0,229,195,.1);color:var(--ac)}
.nv-badge{position:absolute;top:4px;right:4px;min-width:18px;height:18px;border-radius:9px;background:var(--ac);color:#04110e;font-size:11px;font-weight:700;display:flex;align-items:center;justify-content:center;padding:0 4px}
.nv-strip{display:flex;justify-content:space-between;gap:8px;padding:8px 0;border-bottom:1px solid var(--ln);font-size:12px;color:var(--mu)}
.nv-strip b{font-weight:500;color:var(--tx)}
.nv-h1{font-family:'Syne',sans-serif;font-weight:800;font-size:30px;line-height:1.08;letter-spacing:-.5px;margin:0}
.nv-sub{margin:0;font-size:15px;line-height:1.45;color:var(--mu)}
.nv-search{display:flex;align-items:center;gap:8px;height:48px;padding:0 10px 0 16px;border-radius:12px;background:var(--bg3);border:1px solid var(--ln);color:var(--mu2)}
.nv-search input{flex:1;min-width:0;height:100%;border:none;outline:none;background:transparent;color:var(--tx);font-size:16px}
.nv-search-clear{width:44px;height:44px;margin-right:-6px;flex-shrink:0;border:none;border-radius:10px;background:transparent;color:var(--mu);display:inline-flex;align-items:center;justify-content:center;cursor:pointer}
.nv-search-clear:hover{color:var(--tx);background:rgba(226,234,240,.1)}
.nv-rescount{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:8px;font-size:13px;color:var(--mu)}
.nv-rescount button{min-height:44px;padding:0 10px;border:none;border-radius:8px;background:transparent;color:var(--ac);font-size:13px;font-weight:600;cursor:pointer}
#nv-catalogo{scroll-margin-top:72px}
.nv-chips{display:flex;gap:8px;overflow-x:auto;padding:12px 0 4px;scrollbar-width:none}
.nv-chip{flex-shrink:0;height:40px;padding:0 16px;border-radius:20px;font-size:14px;font-weight:500;cursor:pointer;white-space:nowrap;background:transparent;color:var(--mu);border:1px solid rgba(226,234,240,.12);transition:color .15s cubic-bezier(.22,1,.36,1),background-color .15s cubic-bezier(.22,1,.36,1),border-color .15s cubic-bezier(.22,1,.36,1)}
.nv-chip:hover{color:var(--tx);border-color:rgba(226,234,240,.24)}
.nv-chip.on{background:var(--ac);color:#04110e;border-color:var(--ac)}
.nv-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;padding-bottom:24px;margin-top:24px}
.nv-card{display:flex;flex-direction:column;gap:12px;padding:0 0 12px;border-radius:16px;background:var(--bg2);border:1px solid rgba(226,234,240,.07);overflow:hidden;min-width:0;transition:border-color .15s cubic-bezier(.22,1,.36,1)}
.nv-card:hover{border-color:rgba(0,229,195,.24)}
.nv-ph{display:flex;align-items:center;justify-content:center;width:100%;color:rgba(0,229,195,.45);background:#070d12}
.nv-img{display:block;width:100%;height:auto;background:#050709}
.nv-pic{position:relative;display:block;width:100%;padding:0;border:none;background:#050709;cursor:pointer;overflow:hidden}
.nv-pic .nv-img,.nv-pic .nv-ph{aspect-ratio:4/5;object-fit:cover;object-position:50% 45%}
.nv-card.out .nv-pic .nv-img,.nv-card.out .nv-pic .nv-ph{filter:brightness(.62) saturate(.7)}
.nv-card.out .nv-pic::after{content:'';position:absolute;inset:0;background:rgba(5,10,14,.15)}
.nv-cfoot{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:0 12px}
.nv-cfoot .nv-qty{flex-direction:row;gap:6px}
.nv-cfoot .nv-qty button{width:36px;height:40px}
.nv-cfoot .nv-add{width:44px;height:44px;border-radius:12px}
.nv-cfoot .nv-res{height:40px;padding:0 10px}
.nv-pdp{display:flex;flex-direction:column;gap:6px}
.nv-pdp-pic{width:100%;max-width:300px;margin:12px auto 0;border-radius:18px;overflow:hidden;border:1px solid var(--ln);background:#050709}
.nv-pdp-pic .nv-img,.nv-pdp-pic .nv-ph{aspect-ratio:4/5;object-fit:cover;object-position:50% 45%}
.nv-thumb{width:48px;height:60px;flex-shrink:0;border-radius:8px;overflow:hidden;border:1px solid var(--ln);background:#050709}
.nv-thumb .nv-img,.nv-thumb .nv-ph{width:100%;height:100%;aspect-ratio:auto;object-fit:cover;object-position:50% 45%}
.nv-thumb .nv-img{transform:scale(1.45)}
.nv-thumb .nv-ph svg{width:60%}
.nv-card.out{border-style:dashed;border-color:rgba(169,191,203,.3)}
.nv-cbody{flex:1;min-width:0;display:flex;flex-direction:column;gap:4px;padding:0 12px}
.nv-tag{align-self:flex-start;font-size:10px;font-weight:700;letter-spacing:.6px;text-transform:uppercase;color:#ffb38f}
.nv-home .nv-tag{font-size:12px;font-weight:500;letter-spacing:0;text-transform:none;color:var(--ac)}
.nv-home .nv-tag-out,.nv-tag-out{color:var(--warn)}
.nv-meta{display:flex;align-items:baseline;gap:8px;min-height:16px;line-height:16px}
.nv-skut{font-family:'Space Mono',monospace;font-size:11px;color:var(--mu2)}
.nv-home .nv-kick{font-family:'DM Sans',sans-serif;font-size:12px;font-weight:500;letter-spacing:0;text-transform:none}
.nv-notice{margin-top:16px;padding:12px 16px;border-radius:12px;background:rgba(255,196,107,.06);border:1px solid rgba(255,196,107,.24);font-size:14px;line-height:1.45}
.nv-sechead{display:flex;justify-content:space-between;align-items:baseline;gap:12px}
.nv-hint{font-size:13px;color:var(--mu2)}
.nv-home .nv-sec{margin-top:32px;gap:16px}
.nv-combo-t{margin:0;font-size:17px;font-weight:600}
.nv-combo-d{font-size:13px;line-height:1.45;color:var(--mu)}
.nv-name{margin:0;font-size:15px;font-weight:600;line-height:1.25;background:none;border:none;color:var(--tx);padding:0;text-align:left;cursor:pointer}
.nv-desc{font-size:12px;line-height:1.35;color:var(--mu);overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
.nv-price{font-family:'Space Mono',monospace;font-size:15px;font-weight:700;margin-top:2px}
.nv-old{font-size:12px;font-weight:400;color:var(--mu2);text-decoration:line-through;margin-left:6px}
.nv-add{width:48px;height:48px;flex-shrink:0;border-radius:12px;border:1px solid rgba(0,229,195,.35);background:rgba(0,229,195,.08);color:var(--ac);display:flex;align-items:center;justify-content:center;cursor:pointer;transition:background-color .15s cubic-bezier(.22,1,.36,1),transform .12s cubic-bezier(.22,1,.36,1)}
.nv-add:hover{background:rgba(0,229,195,.16)}
.nv-add:active{transform:scale(.96)}
.nv-home button:focus-visible,.nv-home input:focus-visible{outline:2px solid var(--ac);outline-offset:2px}
.nv-res{height:40px;padding:0 12px;flex-shrink:0;border-radius:12px;border:1px solid rgba(255,196,107,.5);background:transparent;color:var(--warn);font-size:13px;font-weight:700;cursor:pointer}
.nv-qty{display:flex;flex-direction:column;align-items:center;gap:2px;flex-shrink:0}
.nv-qty button{width:44px;height:34px;border-radius:10px;font-size:20px;cursor:pointer}
.nv-qty .p{border:none;background:var(--ac);color:#04110e;font-weight:700}
.nv-qty .m{border:1px solid rgba(0,229,195,.3);background:transparent;color:var(--ac)}
.nv-qty span{font-family:'Space Mono',monospace;font-size:13px;font-weight:700}
.nv-bar{position:fixed;left:0;right:0;bottom:0;z-index:15;padding:12px 16px 18px;background:linear-gradient(rgba(5,10,14,0),#050a0e 35%)}
.nv-barbtn{max-width:640px;margin:0 auto;display:flex;align-items:center;justify-content:space-between;width:100%;height:58px;padding:0 20px;border-radius:16px;background:var(--ac);color:#04110e;border:none;cursor:pointer;font-weight:700;font-size:15px}
.nv-btn{height:56px;width:100%;border-radius:16px;border:none;background:var(--ac);color:#04110e;font-size:16px;font-weight:700;cursor:pointer}
.nv-btn:disabled{opacity:.6;cursor:wait}
.nv-btn2{height:50px;width:100%;border-radius:14px;border:1px solid rgba(0,229,195,.35);background:transparent;color:var(--ac);font-size:15px;font-weight:700;cursor:pointer}
.nv-back{display:flex;align-items:center;gap:8px;height:56px}
.nv-back h2{margin:0;font-family:'Syne',sans-serif;font-weight:700;font-size:18px}
.nv-box{padding:14px 16px;border-radius:16px;background:var(--bg2);border:1px solid rgba(0,229,195,.1)}
.nv-sec{display:flex;flex-direction:column;gap:12px;margin-top:22px}
.nv-sech{margin:0;display:flex;align-items:center;gap:10px;font-size:16px;font-weight:700}
.nv-num{width:24px;height:24px;border-radius:12px;background:var(--ac);color:#04110e;font-size:13px;display:flex;align-items:center;justify-content:center}
.nv-f{display:flex;flex-direction:column;gap:6px;min-width:0}
.nv-f label{font-size:13px;color:var(--mu)}
.nv-f input{height:50px;padding:0 14px;border-radius:12px;border:1px solid rgba(0,229,195,.18);background:var(--bg3);color:var(--tx);font-size:16px;outline:none;min-width:0;width:100%}
.nv-f input:focus{border-color:var(--ac)}
.nv-f.err input{border:1.5px solid #ff8a65}
.nv-f .msg{font-size:13px;color:var(--err)}
.nv-2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.nv-pay{display:flex;align-items:center;gap:12px;min-height:64px;padding:12px 14px;border-radius:14px;cursor:pointer;background:var(--bg2);border:1.5px solid rgba(0,229,195,.14);color:var(--tx);text-align:left;width:100%}
.nv-pay.on{background:rgba(0,229,195,.08);border-color:var(--ac)}
.nv-dot{width:20px;height:20px;flex-shrink:0;border-radius:10px;border:2px solid #5a7a8a}
.nv-pay.on .nv-dot{border:6px solid var(--ac)}
.nv-row{display:flex;justify-content:space-between;font-size:14px;color:var(--mu)}
.nv-row b{font-family:'Space Mono',monospace;font-weight:400;color:var(--tx)}
.nv-total{display:flex;justify-content:space-between;align-items:baseline;padding-top:8px;border-top:1px solid var(--ln)}
.nv-check{display:flex;gap:12px;align-items:flex-start;padding:12px 14px;border-radius:12px;background:var(--bg2);border:1px solid var(--ln);cursor:pointer;font-size:13px;line-height:1.5;color:var(--mu);text-align:left}
.nv-check input{width:20px;height:20px;margin:1px 0 0;accent-color:#00e5c3;flex-shrink:0}
.nv-line{display:flex;justify-content:space-between;align-items:center;gap:10px;font-size:14px;padding:6px 0}
.nv-mini{display:flex;align-items:center;gap:4px}
.nv-mini button{width:34px;height:34px;border-radius:9px;border:1px solid rgba(0,229,195,.3);background:transparent;color:var(--ac);font-size:16px;cursor:pointer}
.nv-step{display:flex;gap:12px}
.nv-step i{display:flex;flex-direction:column;align-items:center;font-style:normal}
.nv-step i b{width:14px;height:14px;border-radius:7px;border:2px solid #3d5663}
.nv-step i b.on{background:var(--ac);border-color:var(--ac)}
.nv-step i u{width:2px;height:34px;background:rgba(0,229,195,.2)}
.nv-faq button{width:100%;min-height:56px;padding:14px 0;border:none;background:none;color:var(--tx);display:flex;align-items:center;justify-content:space-between;gap:12px;text-align:left;font-size:15px;font-weight:600;cursor:pointer}
.nv-sorteio{position:relative;margin:12px auto 0;max-width:1068px;border-radius:16px;overflow:hidden;background:var(--bg2);border:1px solid var(--ln)}
.nv-sorteio-img{display:block;width:100%;padding:0;border:none;background:none;cursor:pointer}
.nv-sorteio-img img{display:block;width:100%;height:auto;aspect-ratio:1000/1094}
.nv-sorteio-t{display:none}
.nv-sorteio-x{position:absolute;top:8px;right:8px;z-index:2;width:34px;height:34px;border-radius:17px;border:1px solid rgba(255,255,255,.25);background:rgba(5,10,14,.7);color:#fff;font-size:20px;line-height:1;cursor:pointer}
@media (min-width:760px){
.nv-sorteio{display:grid;grid-template-columns:280px 1fr;align-items:center;gap:36px;padding:20px 48px 20px 20px;background:radial-gradient(120% 140% at 100% 0,rgba(0,229,195,.14),transparent 55%),var(--bg2)}
.nv-sorteio-img{width:280px;border-radius:12px;overflow:hidden;box-shadow:0 8px 30px rgba(0,0,0,.45)}
.nv-sorteio-t{display:flex;flex-direction:column;align-items:flex-start;gap:12px}
.nv-sorteio-tag{font-size:12px;font-weight:700;letter-spacing:.8px;text-transform:uppercase;color:var(--ac)}
.nv-sorteio-t h2{margin:0;font-family:'Syne',sans-serif;font-weight:800;font-size:clamp(24px,2.6vw,32px);line-height:1.1;color:var(--tx)}
.nv-sorteio-t ul{margin:0;padding-left:18px;color:var(--mu);font-size:16px;line-height:1.6}
.nv-sorteio-t b{color:var(--tx)}
.nv-sorteio-t p{margin:0;font-size:13px;color:var(--mu2)}
.nv-sorteio-t .nv-btn{width:auto;padding:0 28px}
}
.nv-pwa{display:flex;align-items:center;gap:10px;margin:12px auto 0;max-width:1068px;padding:10px 12px;border-radius:12px;background:var(--bg2);border:1px solid var(--ln);font-size:13px;color:var(--mu);line-height:1.4}
.nv-pwa b{color:var(--tx)}
.nv-pwa .nv-pwa-t{flex:1;min-width:0}
.nv-pwa button{height:34px;padding:0 12px;border-radius:9px;border:1px solid rgba(0,229,195,.3);background:transparent;color:var(--ac);font-size:13px;font-weight:600;cursor:pointer;white-space:nowrap}
.nv-pwa button.nv-pwa-x{width:34px;padding:0;color:var(--mu);border-color:transparent;font-size:18px}
.nv-foot{border-top:1px solid var(--ln);margin-top:40px;padding:24px 0 140px;font-size:13px;color:var(--mu)}
.nv-h2{margin:0;font-family:'Syne',sans-serif;font-weight:600;font-size:20px;line-height:1.2}
.nv-combos{display:flex;gap:12px;overflow-x:auto;margin:0 -16px;padding:0 16px 6px;scroll-snap-type:x mandatory;scrollbar-width:none}
.nv-combo{flex:0 0 272px;scroll-snap-align:start;padding:16px;border-radius:16px;background:var(--bg2);border:1px solid rgba(226,234,240,.07);display:flex;flex-direction:column;gap:10px;overflow:hidden}
.nv-cimg{display:block;width:calc(100% + 32px);margin:-16px -16px 2px;max-width:none;height:auto;aspect-ratio:5/4;object-fit:cover;background:#050709;border-radius:16px 16px 0 0}
.nv-ccol{display:flex;align-items:flex-end;justify-content:center;overflow:hidden;padding:10% 0 0}
.nv-cvial{position:relative;display:block;flex:0 1 52%;min-width:0;margin:0 -9%;-webkit-mask-image:linear-gradient(90deg,transparent,#000 28%,#000 72%,transparent);mask-image:linear-gradient(90deg,transparent,#000 28%,#000 72%,transparent)}
.nv-cvial .nv-img,.nv-cvial .nv-ph{width:100%;height:auto;aspect-ratio:2/3;object-fit:cover}
.nv-pill{align-self:flex-start;padding:4px 8px;border-radius:6px;background:rgba(0,229,195,.12);color:var(--ac);font-size:12px;font-weight:500}
.nv-sku{height:30px;padding:0 8px;border-radius:8px;border:none;background:var(--bg3);font-family:'Space Mono',monospace;font-size:11px;font-weight:700;color:var(--ac);cursor:pointer}
.nv-art{display:flex;flex-direction:column;gap:14px;padding:4px 4px 0}
.nv-art h3{margin:10px 0 0;font-size:19px;font-weight:700;line-height:1.3}
.nv-art p,.nv-art li{margin:0;font-size:16px;line-height:1.65;color:#c7d6de}
.nv-art ul,.nv-art ol{margin:0;padding-left:22px;display:flex;flex-direction:column;gap:6px}
.nv-art strong{color:var(--tx)}
.nv-art blockquote{margin:0;padding-left:14px;border-left:2px solid var(--ln);color:var(--mu)}
.nv-kick{font-family:'Space Mono',monospace;font-size:11px;letter-spacing:1px;text-transform:uppercase;color:var(--ac)}
.nv-hotrow{display:flex;gap:12px;overflow-x:auto;scroll-snap-type:x mandatory;padding:0 0 4px;scrollbar-width:none}
.nv-hotrow::-webkit-scrollbar{display:none}
.nv-hot{flex:0 0 74%;max-width:300px;scroll-snap-align:start;padding:1px;border-radius:17px;position:relative;background:rgba(0,229,195,.32)}
.nv-hotin{position:relative;display:flex;flex-direction:column;gap:12px;height:100%;padding:0 0 12px;border-radius:16px;background:var(--bg2);overflow:hidden;min-width:0}
.nv-hotin.out .nv-pic .nv-img,.nv-hotin.out .nv-pic .nv-ph{filter:brightness(.62) saturate(.7)}
.nv-hotbadge{position:absolute;top:12px;left:12px;z-index:2;padding:4px 8px;border-radius:6px;font-size:12px;font-weight:500;color:#04110e;background:var(--ac)}
.nv-hotname{font-size:17px;font-weight:600}
.nv-hotrow.nv-marq{scroll-snap-type:none;overflow-x:auto;overflow-y:hidden;overscroll-behavior-x:contain;touch-action:pan-x pan-y;cursor:grab}
.nv-hotrow.nv-marq.drag{cursor:grabbing}
.nv-hotrow.nv-marq .nv-hot{scroll-snap-align:none;flex:0 0 min(74vw,280px);max-width:280px}
@media (min-width:760px){
  .nv-hotrow.nv-marq{display:flex;overflow-x:auto;padding-bottom:14px}
  .nv-hotrow.nv-marq .nv-hot{flex:0 0 290px;max-width:290px}
}
@media (min-width:760px){
  .nv-hotrow{overflow:visible;display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));padding-bottom:4px}
  .nv-hot{flex:none;max-width:none}
  .nv-hotname{font-size:19px}
}
.nv-alist{display:flex;flex-direction:column}
.nv-alist button{display:flex;flex-direction:column;gap:4px;padding:16px 0;border:none;border-top:1px solid var(--ln);background:none;color:var(--tx);text-align:left;cursor:pointer;width:100%}
.nv-alist button:last-child{border-bottom:1px solid var(--ln)}
.nv-sheet{position:fixed;inset:0;z-index:40;background:rgba(0,0,0,.6);display:flex;align-items:flex-end;justify-content:center}
.nv-sheet>div{width:100%;max-width:520px;max-height:92vh;overflow:auto;background:var(--bg);border-radius:22px 22px 0 0;border:1px solid var(--ln);padding:20px 16px 24px;display:flex;flex-direction:column;gap:14px}
@media (min-width:760px){
  .nv-links{display:flex}
  .nv-strip{justify-content:flex-start;gap:24px}
  .nv-calcico{display:none}
  .nv-h1{font-size:44px}
  .nv-grid{grid-template-columns:repeat(auto-fill,minmax(232px,1fr));gap:16px}
  .nv-narrow{max-width:640px;margin:0 auto}
}
@media (min-width:900px){
  .nv-pdp-wrap{max-width:980px}
  .nv-pdp{display:grid;grid-template-columns:minmax(0,400px) minmax(0,1fr);column-gap:48px;align-items:start}
  .nv-pdp-pic{margin:18px 0 0;position:sticky;top:80px;max-width:none}
  .nv-pdp-pic .nv-img,.nv-pdp-pic .nv-ph{aspect-ratio:2/3}
  .nv-pdp-info{padding-top:18px}
}
.nv-mobmenu{display:flex;margin-left:-8px}
.nv-drawer{border-top:1px solid var(--ln);background:rgba(10,18,25,.98);padding:10px 16px 16px;display:flex;flex-direction:column;gap:4px;max-height:calc(100vh - 60px);overflow-y:auto}
.nv-drawer button,.nv-drawer a{min-height:44px;padding:0 12px;border-radius:10px;border:none;background:transparent;color:var(--tx);text-align:left;font-size:15px;font-weight:500;cursor:pointer;display:flex;align-items:center;gap:10px;text-decoration:none}
.nv-drawer button:hover,.nv-drawer a:hover{background:rgba(226,234,240,.06)}
.nv-drawer button.on{background:rgba(0,229,195,.12);color:var(--ac);font-weight:700}
.nv-drawer-wa{margin-top:6px;padding-top:10px;border-top:1px solid var(--ln);color:#4ee88f!important;font-weight:600!important}
.nv-hero{position:relative;border-bottom:1px solid var(--ln);background:radial-gradient(90% 130% at 88% -12%,rgba(0,229,195,.14),transparent 56%),radial-gradient(65% 110% at 8% 115%,rgba(0,180,216,.08),transparent 60%),var(--bg)}
.nv-hero-in{padding:20px 16px 18px;display:flex;flex-direction:column;gap:10px}
.nv-hero .nv-h1{font-size:clamp(24px,5.6vw,38px);line-height:1.1;max-width:720px;letter-spacing:-.4px}
.nv-hero .nv-sub{font-size:14px;line-height:1.45;max-width:580px}
.nv-hero-btns{display:flex;flex-wrap:wrap;gap:10px;margin-top:4px}
.nv-hero-btns .nv-btn,.nv-hero-btns .nv-btn2{width:auto;height:46px;padding:0 18px;border-radius:12px;font-size:14px;display:inline-flex;align-items:center;justify-content:center;gap:8px;text-decoration:none;white-space:nowrap;flex:1 1 155px}
.nv-hero-btns .nv-btn{color:#04110e}
.nv-hero-trust{display:flex;flex-wrap:wrap;gap:6px 16px;padding-top:10px;margin-top:4px;border-top:1px solid var(--ln);font-size:12px;color:var(--mu)}
.nv-hero-trust b{font-weight:600;color:var(--tx)}
.nv-marq-ctrls{display:none;align-items:center;gap:8px;flex-shrink:0}
.nv-marq-btn{width:40px;height:40px;border-radius:10px;border:1px solid var(--ln);background:var(--bg2);color:var(--tx);display:inline-flex;align-items:center;justify-content:center;cursor:pointer;transition:border-color .15s,background-color .15s,color .15s}
.nv-marq-btn:hover{border-color:rgba(0,229,195,.45);background:var(--bg3);color:var(--ac)}
.nv-pdp-trust{display:flex;align-items:center;gap:8px;margin-top:4px;padding:10px 12px;border-radius:12px;background:rgba(0,229,195,.07);border:1px solid rgba(0,229,195,.22);font-size:13px;line-height:1.4;color:var(--tx)}
.nv-pdp-trust svg{color:var(--ac);flex-shrink:0}
.nv-btn-wa{display:flex;align-items:center;justify-content:center;gap:8px;border-color:rgba(37,211,102,.42);color:#4ee88f;text-decoration:none}
.nv-btn-wa:hover{background:rgba(37,211,102,.08);border-color:rgba(37,211,102,.65)}
.nv-pdp-specs{padding:16px;border-radius:16px;background:var(--bg2);border:1px solid var(--ln);gap:0;margin-bottom:24px}
.nv-pdp-specs-h{display:flex;align-items:center;gap:8px;color:var(--ac);margin-bottom:10px}
.nv-pdp-specs-h h2{margin:0;font-family:'Syne',sans-serif;font-size:15px;font-weight:700;color:var(--tx)}
.nv-spec-row{display:flex;justify-content:space-between;align-items:baseline;gap:14px;padding:9px 0;border-top:1px solid var(--ln);font-size:13.5px}
.nv-spec-row span{color:var(--mu);flex-shrink:0}
.nv-spec-row b{font-weight:500;color:var(--tx);text-align:right;line-height:1.4}
.nv-guide-acc{gap:8px}
.nv-guide-it{border-radius:14px;background:var(--bg2);border:1px solid var(--ln);overflow:hidden;transition:border-color .15s}
.nv-guide-it.on{border-color:rgba(0,229,195,.34)}
.nv-guide-it button{width:100%;min-height:52px;padding:12px 16px;border:none;background:none;color:var(--tx);display:flex;align-items:center;justify-content:space-between;gap:12px;text-align:left;font-size:14.5px;font-weight:600;cursor:pointer}
.nv-guide-ch{color:var(--ac);display:flex;flex-shrink:0;transition:transform .18s ease}
.nv-guide-it.on .nv-guide-ch{transform:rotate(180deg)}
.nv-guide-body{padding:12px 16px 16px;font-size:13.5px;line-height:1.6;color:var(--mu);white-space:pre-line;border-top:1px solid rgba(0,229,195,.08)}
.nv-wa-fab{position:fixed;right:16px;bottom:18px;z-index:16;height:46px;padding:0 16px;border-radius:999px;background:rgba(10,18,25,.95);border:1px solid rgba(37,211,102,.45);color:#e2eaf0;box-shadow:0 8px 24px rgba(0,0,0,.45),0 0 18px rgba(0,229,195,.08);display:inline-flex;align-items:center;gap:8px;font-size:13.5px;font-weight:700;text-decoration:none;backdrop-filter:blur(8px);transition:bottom .2s ease,transform .15s ease,border-color .15s ease}
.nv-wa-fab svg{color:#25d366;flex-shrink:0}
.nv-wa-fab:hover{border-color:#25d366;transform:translateY(-1px);color:#fff}
.nv-wa-fab.raised{bottom:94px}
.nv-gate-back{position:fixed;inset:0;z-index:60;background:rgba(3,7,10,.86);backdrop-filter:blur(8px);display:flex;align-items:center;justify-content:center;padding:16px;overflow-y:auto}
.nv-gate{width:100%;max-width:480px;max-height:calc(100vh - 32px);overflow-y:auto;border-radius:20px;background:radial-gradient(120% 100% at 100% 0,rgba(0,229,195,.1),transparent 55%),var(--bg2);border:1px solid rgba(0,229,195,.26);box-shadow:0 24px 64px rgba(0,0,0,.65);padding:22px 20px;display:flex;flex-direction:column;gap:16px}
.nv-gate-head{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;padding-bottom:14px;border-bottom:1px solid var(--ln)}
.nv-gate-brand{font-family:'Syne',sans-serif;font-weight:800;font-size:18px;letter-spacing:.6px;color:var(--tx)}
.nv-gate-head .nv-kick{display:inline-flex;align-items:center;gap:6px}
.nv-gate-body{display:flex;flex-direction:column;gap:14px}
.nv-gate-body h2{margin:0;font-family:'Syne',sans-serif;font-weight:800;font-size:22px;line-height:1.18;color:var(--tx)}
.nv-gate-body p{margin:0;font-size:14px;line-height:1.58;color:var(--mu)}
.nv-gate-checks{display:flex;flex-direction:column;gap:10px}
.nv-gate-chk{display:flex;align-items:flex-start;gap:12px;min-height:48px;padding:12px 14px;border-radius:12px;background:var(--bg3);border:1px solid var(--ln);cursor:pointer;font-size:13.5px;line-height:1.45;color:var(--mu);transition:border-color .15s,background-color .15s}
.nv-gate-chk.on{border-color:rgba(0,229,195,.45);background:rgba(0,229,195,.07);color:var(--tx)}
.nv-gate-chk b{color:var(--tx)}
.nv-gate-chk input{width:20px;height:20px;margin:2px 0 0;accent-color:#00e5c3;flex-shrink:0;cursor:pointer}
.nv-gate-actions{display:flex;gap:10px;flex-wrap:wrap;margin-top:4px}
.nv-gate-actions .nv-btn{flex:1 1 200px;height:50px}
.nv-gate-actions .nv-btn:disabled{opacity:.42;cursor:not-allowed}
.nv-gate-exit{flex:0 0 auto;width:auto;min-width:92px;padding:0 18px;border-color:rgba(226,234,240,.18);color:var(--mu)}
.nv-gate-exit:hover{color:var(--tx);border-color:rgba(226,234,240,.35)}
@media (min-width:760px){
  .nv-mobmenu,.nv-drawer{display:none!important}
  .nv-hero-in{padding:34px 16px 26px;gap:12px}
  .nv-hero .nv-sub{font-size:15.5px}
  .nv-hero-btns .nv-btn,.nv-hero-btns .nv-btn2{flex:0 0 auto;height:48px;padding:0 22px;font-size:15px}
  .nv-hero-trust{gap:8px 24px;font-size:13px}
  .nv-marq-ctrls{display:inline-flex}
}
@media (max-width:420px){
  .nv-wa-fab{right:12px;bottom:14px;height:44px;padding:0 14px;font-size:13px}
  .nv-wa-fab.raised{bottom:92px}
  .nv-spec-row{flex-direction:column;gap:2px}
  .nv-spec-row b{text-align:left}
}`;

