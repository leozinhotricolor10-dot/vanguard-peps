// @fragmento do App() — lógica 8/8: carrinho, combos/packs, login admin, totais, helpers do admin novo (nva*). Antes: 07-precos-pontos-preorders.part.jsx | depois: render/00-casca-portal-manual.part.jsx. Não é JS válido sozinho: tools/montar.js junta na ordem de src/manifest.json (esta linha é descartada).
  // Cart for current user
  const myOrders = useMemo(() => orders.filter(o => !o._supabase && (o.buyerName || '').toLowerCase() === myName.toLowerCase()), [orders, myName]);
  const myTotal  = useMemo(() => myOrders.reduce((s, o) => { const p = products.find(x => x.id === o.peptideId); const unitPrice = o._packPrice !== undefined ? o._packPrice : effectivePrice(p); return s + (o.qty||0) * unitPrice; }, 0), [myOrders, productPromo]);
  const cartCount = myOrders.reduce((s, o) => s + (o.qty || 0), 0);
  // Desconto de combo
  const bundleInfo = useMemo(() => calcBundleDiscount(cartBundles, myOrders, products, effectivePrice, bundles), [cartBundles, myOrders, products, productPromo, bundles]);
  React.useEffect(() => {
    // Combo cujo item saiu do carrinho deixa de valer (não volta sozinho)
    if (bundleInfo.applied.length !== cartBundles.length) setCartBundles(bundleInfo.applied.map(b => b.id));
  }, [bundleInfo]);

  // Adiciona 1 de cada item do combo numa única gravação do carrinho
  async function addBundleToCart(bundle) {
    let name = myName.trim();
    if (!name) { name = (checkout.nomeCompleto || '').trim() || 'Cliente'; saveName(name); }
    const items = bundle.items.map(id => products.find(p => p.id === id));
    if (items.some(p => !p)) { showToast('Combo indisponível no momento', 'error'); return; }
    const mine = o => !o._supabase && !o._packId && (o.buyerName || '').toLowerCase() === name.toLowerCase();
    for (const p of items) {
      const avail = availableStock(p.id);
      if (avail !== null && avail <= 0) { showToast(`${p.name} esgotado — combo indisponível`, 'error'); return; }
    }
    let newStock = { ...stock };
    const done = [];
    for (const p of items) {
      if (sb && stock[p.id] != null) {
        const { data: q, error } = await sb.rpc('decrement_stock', { p_product_id: p.id, p_qty: 1 });
        if (error || q === -1) {
          // devolve o que já foi reservado deste combo
          for (const d of done) { const { data: back } = await sb.rpc('increment_stock', { p_product_id: d, p_qty: 1 }); if (back != null) newStock[d] = back; }
          localStorage.setItem('vg-stock', JSON.stringify(newStock)); setStock(newStock);
          showToast(`Estoque insuficiente de ${p.name} 😅`, 'error'); return;
        }
        newStock[p.id] = q; done.push(p.id);
      }
    }
    if (done.length) { localStorage.setItem('vg-stock', JSON.stringify(newStock)); setStock(newStock); }
    let next = [...orders];
    const _now = new Date(); const _pad = n => String(n).padStart(2, '0');
    items.forEach((p, i) => {
      const ex = next.find(o => mine(o) && o.peptideId === p.id);
      if (ex) next = next.map(o => o === ex ? { ...o, qty: (o.qty || 0) + 1 } : o);
      else next.push({ id: `${_now.getFullYear()}${_pad(_now.getMonth() + 1)}${_pad(_now.getDate())}${_pad(_now.getHours())}${_pad(_now.getMinutes())}${_pad(_now.getSeconds())}_${Math.random().toString(36).slice(2, 6)}${i}`, peptideId: p.id, buyerName: name, qty: 1, createdAt: _now.toISOString() });
    });
    persistOrders(next);
    setCartBundles([...cartBundles, bundle.id]);
    showToast(`Combo "${bundle.name}" adicionado ✓`);
  }

  function openModal(peptide) {
    setModal({ peptide });
    setFormName(myName);
    setFormQty(1);
  }

  async function addPackToCart(product, pack) {
    const name = myName.trim();
    if (!name) { showToast('Informe seu nome primeiro', 'error'); return; }
    const existing = orders.find(o => !o._supabase && o.peptideId === product.id && (o.buyerName||'').toLowerCase() === name.toLowerCase());
    if (existing) { showToast('Remova o produto do carrinho antes de adicionar um pack', 'error'); return; }
    const avail = availableStock(product.id);
    if (avail !== null && avail >= 0 && avail < pack.qty) { showToast(`Estoque insuficiente para este pack (disponível: ${avail})`, 'error'); return; }
    const packUnitPrice = Math.round(effectivePrice(product) * (1 - pack.discount / 100));
    const _now = new Date(); const _pad = n=>String(n).padStart(2,'0'); const _rand = Math.random().toString(36).slice(2,6);
    const newOrder = { id: `${_now.getFullYear()}${_pad(_now.getMonth()+1)}${_pad(_now.getDate())}${_pad(_now.getHours())}${_pad(_now.getMinutes())}${_pad(_now.getSeconds())}_${_rand}`, peptideId: product.id, buyerName: name, qty: pack.qty, createdAt: new Date().toISOString(), _packId: pack.id, _packName: pack.name, _packPrice: packUnitPrice };
    if (sb && stock[product.id] != null) {
      const { data: newQty, error } = await sb.rpc('decrement_stock', { p_product_id: product.id, p_qty: pack.qty });
      if (error || newQty === -1) { showToast('Estoque insuficiente para este pack 😅', 'error'); return; }
      const newStock = { ...stock, [product.id]: newQty };
      localStorage.setItem('vg-stock', JSON.stringify(newStock));
      setStock(newStock);
    }
    persistOrders([...orders, newOrder]);
    saveName(name);
    showToast(`Pack "${pack.name}" adicionado ao carrinho ✓`, 'success');
  }

  // Novo layout: adiciona 1 unidade direto, sem o modal de nome/quantidade
  async function quickAdd(product, qty = 1) {
    let name = myName.trim();
    if (!name) { name = (checkout.nomeCompleto || '').trim() || 'Cliente'; saveName(name); }
    const avail = availableStock(product.id);
    if (avail === 0) { showToast('Produto esgotado — use Reservar', 'error'); return; }
    const existing = orders.find(o => !o._supabase && !o._packId && o.peptideId === product.id && (o.buyerName || '').toLowerCase() === name.toLowerCase());
    if (existing) { await updateQtyInCart(existing.id, qty); return; }
    if (avail !== null && avail < qty) { showToast(`Estoque insuficiente — apenas ${avail} disponível(is)`, 'error'); return; }
    if (sb && stock[product.id] != null) {
      const { data: newQty, error } = await sb.rpc('decrement_stock', { p_product_id: product.id, p_qty: qty });
      if (error || newQty === -1) { showToast('Estoque insuficiente — outro cliente acabou de reservar 😅', 'error'); return; }
      const newStock = { ...stock, [product.id]: newQty };
      localStorage.setItem('vg-stock', JSON.stringify(newStock));
      setStock(newStock);
    }
    const _now = new Date(); const _pad = n => String(n).padStart(2, '0'); const _rand = Math.random().toString(36).slice(2, 6);
    const id = `${_now.getFullYear()}${_pad(_now.getMonth() + 1)}${_pad(_now.getDate())}${_pad(_now.getHours())}${_pad(_now.getMinutes())}${_pad(_now.getSeconds())}_${_rand}`;
    persistOrders([...orders, { id, peptideId: product.id, buyerName: name, qty, createdAt: _now.toISOString() }]);
    showToast(`${product.name} adicionado ✓`);
  }

  function versionTap() {
    const now = Date.now();
    const taps = (window.__vtaps || []).filter(t => now - t < 2000);
    taps.push(now);
    window.__vtaps = taps;
    if (taps.length >= 5) { window.__vtaps = []; adminUnlocked ? setView('admin') : handleAdminUnlock(); }
  }

  async function handleAddToCart() {
    const name = formName.trim();
    if (!name || formQty < 1) return;
    const avail = availableStock(modal.peptide.id);
    const _now = new Date(); const _pad = n=>String(n).padStart(2,'0'); const _rand = Math.random().toString(36).slice(2,6);
    const _orderId = `${_now.getFullYear()}${_pad(_now.getMonth()+1)}${_pad(_now.getDate())}${_pad(_now.getHours())}${_pad(_now.getMinutes())}${_pad(_now.getSeconds())}_${_rand}`;

    if (avail === 0) { showToast('Produto esgotado — use o botão Reservar', 'error'); setModal(null); return; }

    const existing = orders.find(o => !o._supabase && o.peptideId === modal.peptide.id && (o.buyerName || '').toLowerCase() === name.toLowerCase());
    const alreadyInCart = existing ? existing.qty : 0;
    if (avail > 0 && (alreadyInCart + formQty) > avail) {
      showToast(`Estoque insuficiente — apenas ${avail - alreadyInCart} unidade(s) disponível(is)`, 'error');
      return;
    }
    let newOrders;
    if (existing) {
      newOrders = orders.map(o => o === existing ? { ...o, qty: (o.qty || 0) + formQty } : o);
      showToast(`${modal.peptide.name} atualizado no carrinho ✓`);
    } else {
      newOrders = [...orders, { id: _orderId, peptideId: modal.peptide.id, buyerName: name, qty: formQty, createdAt: new Date().toISOString() }];
      showToast(`${modal.peptide.name} adicionado ao carrinho ✓`);
    }
    saveName(name);

    // Decremento atômico via Supabase RPC
    if (sb && stock[modal.peptide.id] != null) {
      const { data: newQty, error } = await sb.rpc('decrement_stock', { p_product_id: modal.peptide.id, p_qty: formQty });
      if (error || newQty === -1) { showToast('Estoque insuficiente — outro cliente acabou de reservar 😅', 'error'); return; }
      const newStock = { ...stock, [modal.peptide.id]: newQty };
      localStorage.setItem('vg-stock', JSON.stringify(newStock));
      setStock(newStock);
    } else {
      const newStock = { ...stock };
      if (newStock[modal.peptide.id] != null) newStock[modal.peptide.id] = Math.max(0, newStock[modal.peptide.id] - formQty);
      saveStock(newStock); setStock(newStock);
    }

    persistOrders(newOrders);
    setModal(null);
  }

  async function updateQtyInCart(orderId, delta) {
    const order = orders.find(o => o.id === orderId);
    if (!order) return;
    const newQty = order.qty + delta;
    if (delta > 0) {
      const avail = availableStock(order.peptideId);
      if (avail <= 0) {
        showToast(`Estoque esgotado para este produto`, 'error');
        return;
      }
    }
    if (newQty <= 0) {
      // Devolver ao estoque via RPC
      if (sb && stock[order.peptideId] != null) {
        const { data: newQty2, error: incErr } = await sb.rpc('increment_stock', { p_product_id: order.peptideId, p_qty: order.qty });
        if (incErr) {
          console.warn('[Supabase] increment_stock error:', incErr.message);
        } else if (newQty2 != null) {
          const newStock = { ...stock, [order.peptideId]: newQty2 };
          localStorage.setItem('vg-stock', JSON.stringify(newStock));
          setStock(newStock);
        }
      } else {
        const newStock = { ...stock };
        if (newStock[order.peptideId] != null) newStock[order.peptideId] += order.qty;
        saveStock(newStock);
        setStock(newStock);
      }
      persistOrders(orders.filter(o => o.id !== orderId));
      showToast("Item removido do carrinho", "info");
    } else {
      if (sb && stock[order.peptideId] != null) {
        if (delta > 0) {
          // Adicionar unidade: decrementa estoque no banco
          const { data: newQty2, error } = await sb.rpc('decrement_stock', {
            p_product_id: order.peptideId, p_qty: delta
          });
          if (error || newQty2 === -1) {
            showToast('Estoque insuficiente — outro cliente acabou de reservar 😅', 'error');
            return;
          }
          const newStock = { ...stock, [order.peptideId]: newQty2 };
          localStorage.setItem('vg-stock', JSON.stringify(newStock));
          setStock(newStock);
        } else {
          // Reduzir unidade: devolve ao estoque no banco
          const { data: newQty2, error: incErr2 } = await sb.rpc('increment_stock', { p_product_id: order.peptideId, p_qty: Math.abs(delta) });
          if (incErr2) {
            console.warn('[Supabase] increment_stock error:', incErr2.message);
          } else if (newQty2 != null) {
            const newStock = { ...stock, [order.peptideId]: newQty2 };
            localStorage.setItem('vg-stock', JSON.stringify(newStock));
            setStock(newStock);
          }
        }
      } else {
        const newStock = { ...stock };
        if (newStock[order.peptideId] != null) newStock[order.peptideId] = Math.max(0, newStock[order.peptideId] - delta);
        saveStock(newStock);
        setStock(newStock);
      }
      persistOrders(orders.map(o => o.id === orderId ? { ...o, qty: newQty } : o));
    }
  }

  async function removeFromCart(orderId) {
    const order = orders.find(o => o.id === orderId);
    if (order) {
      if (sb && stock[order.peptideId] != null) {
        const { data: newQty2, error: incErr } = await sb.rpc('increment_stock', { p_product_id: order.peptideId, p_qty: order.qty });
        if (incErr) {
          console.warn('[Supabase] increment_stock error:', incErr.message);
        } else if (newQty2 != null) {
          const newStock = { ...stock, [order.peptideId]: newQty2 };
          localStorage.setItem('vg-stock', JSON.stringify(newStock));
          setStock(newStock);
        }
      } else {
        const newStock = { ...stock };
        if (newStock[order.peptideId] != null) newStock[order.peptideId] += order.qty;
        saveStock(newStock);
        setStock(newStock);
      }
    }
    persistOrders(orders.filter(o => o.id !== orderId));
    showToast("Item removido", "info");
  }

  // Abre o modal da pool de remetentes (botão 📮 REMETENTES e menu Envios › Remetentes no /novo)
  function openSenderPool() {
    setEtiquetaModal({ _poolOnly: true }); setEtiquetaStep('settings');
    setMeForm({ name:'', phone:'', email:'', document:'', address:'', number:'', complement:'', district:'', city:'', state:'', postal_code:'' });
  }

  function handleAdminUnlock() {
    const lock = adminLockRef.current;
    if (Date.now() < lock.until) {
      const mins = Math.ceil((lock.until - Date.now()) / 60000);
      showToast(`Bloqueado. Tente em ${mins} min.`, "error"); return;
    }
    setAdminPwInput('');
    setAdminPwModal(true);
  }

  async function submitAdminPassword() {
    const pw = adminPwInput.trim();
    if (!pw) return;
    const lock = adminLockRef.current;
    if (Date.now() < lock.until) {
      const mins = Math.ceil((lock.until - Date.now()) / 60000);
      showToast(`Bloqueado. Tente em ${mins} min.`, "error"); return;
    }
    let res;
    try {
      res = await fetch('https://aumubzvdhzvtnqfzqeqd.supabase.co/functions/v1/verify-admin', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': SUPABASE_KEY,
          'Authorization': 'Bearer ' + SUPABASE_KEY,
        },
        body: JSON.stringify({ password: pw }),
      });
    } catch (err) {
      console.error('[verify-admin] network error:', err);
      showToast("Sem conexão com o servidor. Verifique sua internet.", "error");
      return;
    }
    let data;
    try {
      data = await res.json();
    } catch (err) {
      const status = res.status;
      console.error('[verify-admin] parse error, status:', status, err);
      if (status === 401 || status === 403) showToast(`Função não autorizada (${status}). Redeploy com --no-verify-jwt.`, "error");
      else if (status >= 500) showToast(`Erro no servidor (${status}). Verifique ADMIN_PASSWORD.`, "error");
      else showToast(`Resposta inválida do servidor (${status}).`, "error");
      return;
    }
    if (data.ok) {
      adminLockRef.current = { attempts: 0, until: 0 };
      adminPwRef.current = pw; ADMIN_PW = pw;
      setAdminPwModal(false); setAdminPwInput('');
      setAdminUnlocked(true); showToast("Admin desbloqueado ✓"); setView("admin");
    } else {
      const attempts = (lock.attempts || 0) + 1;
      const until = attempts >= 5 ? Date.now() + 15 * 60 * 1000 : 0;
      adminLockRef.current = { attempts, until };
      setAdminPwInput('');
      if (data.locked || attempts >= 5) { setAdminPwModal(false); showToast("Muitas tentativas — bloqueado por 15 min!", "error"); }
      else showToast(`Código incorreto! (${attempts}/5)`, "error");
    }
  }

  async function adminRemove(orderId) {
    const order = orders.find(o => o.id === orderId);
    const prevOrders = orders;
    const prevStock = stock;
    if (order && sb && order._supabase) {
      const items = order._items || [{ peptideId: order.peptideId, qty: order.qty }];
      // Restaura estoque de todos os itens de forma atômica
      await Promise.all(items.map(async item => {
        if (item.peptideId && item.qty > 0 && stock[item.peptideId] != null) {
          const { data: newQty } = await sb.rpc('increment_stock', { p_product_id: item.peptideId, p_qty: item.qty });
          if (newQty != null) setStock(prev => ({ ...prev, [item.peptideId]: newQty }));
        }
      }));
      const { error } = await sb.from('orders').delete().eq('id', orderId);
      if (error) {
        console.warn('[Supabase] Delete order error:', error.message);
        showToast('Erro ao remover pedido no servidor. Verifique as permissões do banco.', 'error');
        setStock(prevStock);
        return;
      }
    }
    persistOrders(orders.filter(o => o.id !== orderId));
    showToast("Pedido removido", "info");
  }

  function copyWhatsApp() {
    const grouped = {};
    orders.forEach(o => {
      // Pedidos Supabase com múltiplos itens: expandir cada item individualmente
      const itemList = (o._supabase && o._items && o._items.length > 0)
        ? o._items.map(i => ({ peptideId: i.peptideId, qty: i.qty, buyerName: o.buyerName }))
        : [{ peptideId: o.peptideId, qty: o.qty, buyerName: o.buyerName }];
      itemList.forEach(item => {
        const p = products.find(x => x.id === item.peptideId);
        const pName = p ? p.name : item.peptideId;
        if (!grouped[pName]) grouped[pName] = [];
        grouped[pName].push({ buyerName: item.buyerName, qty: item.qty });
      });
    });
    let text = "🧬 *VANGUARD PEPTIDES — PEDIDOS*\n\n";
    Object.entries(grouped).forEach(([pName, items]) => {
      const total = items.reduce((s, i) => s + i.qty, 0);
      text += `*${pName}* (${total} und)\n`;
      items.forEach(i => { text += `• ${i.buyerName} ×${i.qty}\n`; });
      text += "\n";
    });
    navigator.clipboard.writeText(text).then(() => showToast("Lista copiada! 📋")).catch(() => showToast("Erro ao copiar", "error"));
  }

  // ── filtro de mês global do admin ──
  // Aceita ISO ("2026-11-08T..."), data pura ("2026-11-08"), pt-BR ("08/11/2026") ou timestamp (ms).
  // Tudo no fuso local do navegador. Sem data válida → null (só aparece em "Todos").
  function adminDateOf(v) {
    if (v == null || v === '') return null;
    if (typeof v === 'number') { const d = new Date(v); return isNaN(d) ? null : d; }
    const s = String(v).trim();
    let m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
    if (m) return new Date(+m[3], +m[2] - 1, +m[1]);
    m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (m) return new Date(+m[1], +m[2] - 1, +m[3]);
    const d = new Date(s);
    return isNaN(d) ? null : d;
  }
  function adminMonthKeyOf(v) {
    const d = adminDateOf(v);
    return d ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}` : null;
  }
  const ADMIN_MESES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  function adminMonthLabel(key) { const [y, mo] = String(key).split('-'); return `${ADMIN_MESES[(+mo) - 1] || mo}/${y}`; }
  const adminMonthKey = (() => {
    const hoje = new Date();
    if (adminMonth === 'cur') return adminMonthKeyOf(hoje);
    if (adminMonth === 'prev') return adminMonthKeyOf(new Date(hoje.getFullYear(), hoje.getMonth() - 1, 1));
    return /^\d{4}-\d{2}$/.test(adminMonth) ? adminMonth : null; // null = Todos
  })();
  function inAdminMonth(dateVal) { return !adminMonthKey || adminMonthKeyOf(dateVal) === adminMonthKey; }
  const poDateOf = po => po.date || po.ts;
  const shipDateOf = (e, id) => e.date || (orders.find(o => o.id === (e.orderId || id)) || {}).createdAt;
  // Meses que têm dados (mais recente primeiro) para o seletor
  const adminMonthOptions = useMemo(() => {
    if (!adminUnlocked) return [];
    const ks = new Set();
    const add = v => { const k = adminMonthKeyOf(v); if (k) ks.add(k); };
    orders.forEach(o => add(o.createdAt));
    preorders.forEach(po => add(poDateOf(po)));
    despesas.forEach(d => add(d.data));
    importHistory.forEach(h => add(h.date));
    Object.entries(shippingCosts).forEach(([id, e]) => add(shipDateOf(e || {}, id)));
    return [...ks].sort().reverse();
  }, [adminUnlocked, orders, preorders, despesas, importHistory, shippingCosts]);
  // Versões filtradas (só leitura/métricas). Ações que gravam continuam usando as listas completas.
  const amOrders = useMemo(() => adminMonthKey ? orders.filter(o => inAdminMonth(o.createdAt)) : orders, [orders, adminMonthKey]);
  const amPreorders = useMemo(() => adminMonthKey ? preorders.filter(po => inAdminMonth(poDateOf(po))) : preorders, [preorders, adminMonthKey]);
  const amDespesas = useMemo(() => adminMonthKey ? despesas.filter(d => inAdminMonth(d.data)) : despesas, [despesas, adminMonthKey]);
  const amImportHistory = useMemo(() => adminMonthKey ? importHistory.filter(h => inAdminMonth(h.date)) : importHistory, [importHistory, adminMonthKey]);
  const amShippingCosts = useMemo(() => {
    if (!adminMonthKey) return shippingCosts;
    const out = {};
    Object.entries(shippingCosts).forEach(([id, e]) => { if (inAdminMonth(shipDateOf(e || {}, id))) out[id] = e; });
    return out;
  }, [shippingCosts, orders, adminMonthKey]);

  // ── totals for admin (respeitam o filtro de mês) ──
  const totalRevenue = useMemo(() => amOrders.reduce((s, o) => {
    if (o._supabase && o._total != null) return s + o._total;
    return s + (o.qty || 0) * (products.find(p => p.id === o.peptideId)?.price || 0);
  }, 0), [amOrders, products]);
  const totalUnits   = useMemo(() => amOrders.reduce((s, o) => s + (o.qty || 0), 0), [amOrders]);
  const totalBuyers  = useMemo(() => new Set(amOrders.map(o => (o.buyerName || '').toLowerCase())).size, [amOrders]);

  // ── cat groups ──
  const catGroups = CATEGORIES.filter(c => c.id !== "all").map(c => ({
    cat: c,
    peptides: (activeCat === "all" ? products : products.filter(p => p.category === activeCat)).filter(p => p.category === c.id)
  })).filter(g => g.peptides.length);

  function peptideCartQty(peptideId) {
    return myOrders.filter(o => o.peptideId === peptideId).reduce((s, o) => s + (o.qty || 0), 0);
  }

  // Expiry + reminder check every 60s
  React.useEffect(() => {
    const id = setInterval(() => {
      const now = Date.now();
      let list; try { list = JSON.parse(localStorage.getItem('vg-preorders')||'[]'); } catch { list = []; }
      let changed = false;
      const updated = list.map(po => {
        if (po.status === 'notified' && po.notifiedAt) {
          const elapsed = now - po.notifiedAt;
          if (elapsed >= 24*60*60*1000) { changed = true; return {...po, status:'expired'}; }
          if (elapsed >= 22*60*60*1000 && !po.reminderSent) {
            changed = true;
            return {...po, reminderSent:true};
          }
        }
        return po;
      });
      if (changed) {
        localStorage.setItem('vg-preorders', JSON.stringify(updated));
        setPreorders(updated);
      }
    }, 60000);
    return () => clearInterval(id);
  }, []);

  const novoActive = view !== 'admin' && !portalToken && !manualOrderView;
  // Admin: casca nova por cima das abas antigas
  const novoAdmin = view === 'admin' && adminUnlocked && !portalToken && !manualOrderView;
  const nvaActive = nvaActiveItem(adminTab, nvaSec, adminStatusFilter);
  const nvaBadges = novoAdmin ? {
    pedidos: orders.filter(o => o._supabase && (o.status || 'pendente') === 'pendente').length,
    etiquetas: orders.filter(o => o._supabase && orderStage(o) === 'gerar_etiqueta').length,
  } : {};
  function nvaPick(it) {
    if (it.action === 'senders') { openSenderPool(); return; }
    if (it.id === 'etiquetas') setAdminStatusFilter('gerar_etiqueta'); // pagos que ainda precisam de etiqueta (sem motoboy)
    else if (it.id === 'pedidos' && nvaActive !== 'pedidos') setAdminStatusFilter('all'); // vindo de outra seção, sem o filtro de Etiquetas
    setNvaSec(it.id);
    setAdminTab(it.tab);
    window.scrollTo(0, 0);
  }
  // ── Pedidos no /novo: próximo passo de cada pedido ──
  // Só chama as funções que o admin antigo já usa (cycleStatus, gerarEtiqueta, modal PIX,
  // sendTrackingWhatsApp, adminRemove); a única coisa nova é a confirmação antes de agir.
  // Etapas da esteira (só no front; no banco seguem pendente/pago/enviado/entregue/extraviado).
  // "pago" é só um marco na barra: o pedido pago cai direto em Gerar Etiqueta ou Pendente Envio.
  // Chaves pago/enviado também servem para a confirmação de mudança de status (nvaAdvance).
  const NVA_ST = { pendente: 'Pendente', pago: 'Pago', gerar_etiqueta: 'Gerar Etiqueta', pendente_envio: 'Pendente Envio', transito: 'Em trânsito', enviado: 'Enviado', entregue: 'Entregue', extraviado: 'Extraviado' };
  // pago sem etiqueta (não motoboy) -> gerar_etiqueta; pago com etiqueta ou motoboy -> pendente_envio;
  // enviado -> transito (rótulo só no admin)
  function orderStage(order) {
    const st = order.status || 'pendente';
    if (st === 'pago') return (order.label_url || isMotoboyOrder(order)) ? 'pendente_envio' : 'gerar_etiqueta';
    if (st === 'enviado') return 'transito';
    return st;
  }
  // Etapas que ainda pedem ação antes do envio (linha piscando em vermelho)
  const NVA_ALERT = ['pendente', 'gerar_etiqueta', 'pendente_envio'];
  function orderSteps(order) {
    return isMotoboyOrder(order) ? ['pendente', 'pago', 'pendente_envio', 'transito', 'entregue'] : ['pendente', 'pago', 'gerar_etiqueta', 'pendente_envio', 'transito', 'entregue'];
  }
  const NVA_NEXT = { pendente: 'pago', pago: 'enviado', enviado: 'entregue' };
  function nvaAdvance(order) {
    const next = NVA_NEXT[order.status || 'pendente'];
    if (!next) return;
    const wa = order._phone && waAuto ? '\n\nAbre o WhatsApp do cliente com a mensagem automática.' : '';
    if (!window.confirm(`${order._code || '#' + order.id} · ${order.buyerName || 'Cliente'}\n\nMarcar como ${NVA_ST[next].toUpperCase()}?${wa}`)) return;
    cycleStatus(order.id);
  }
  function nvaWhats(order) {
    const digits = (order._phone || '').replace(/\D/g, '');
    const intl = digits.startsWith('55') ? digits : '55' + digits;
    if (['pago','enviado','entregue'].includes(order.status)) { openStatusWhatsApp(order); return; }
    window.open(`https://wa.me/${intl}`, '_blank');
  }
  function nvaRemove(order) {
    if (!window.confirm(`Remover o pedido ${order._code || '#' + order.id} (${order.buyerName || 'Cliente'})?\n\nO estoque dos itens volta para a loja.`)) return;
    if (nvaSelOrder === order.id) setNvaSelOrder(null);
    adminRemove(order.id);
  }
  // PIX Atenas pelo admin (modal 💳 PIX): a admin-db cria/reaproveita a cobrança do pedido
  // (subconta vanguard, external_id code-N) e a baixa vem sozinha pelo webhook.
  // pixCode: '' | 'loading' | { copia_cola, qr, expires_at, external_id, reused } | { error }
  async function gerarPixAtenas(order, force) {
    if (!order) return;
    setPixCode('loading');
    const r = await callAdminDb({ action: 'pix_atenas', value: order.id, force: !!force });
    if (r && r.data && r.data.copia_cola) { setPixCode(r.data); fetchOrdersFromSupabase(); }
    else setPixCode({ error: (r && r.error && r.error.message) || 'Falha ao gerar o PIX' });
  }
  // Modal PIX aberto com cobrança: confere a cada 5s se o webhook já deu baixa e avisa na tela
  React.useEffect(() => {
    if (!pixModal || !pixModal._code || !pixCode || !pixCode.copia_cola || pixCode.paid) return;
    let alive = true;
    const t = setInterval(async () => {
      const r = await publicApi('pix_status', { code: pixModal._code });
      if (!alive || !r || !r.status || r.status === 'pendente') return;
      clearInterval(t);
      setPixCode(c => (c && c.copia_cola ? { ...c, paid: true } : c));
      fetchOrdersFromSupabase();
    }, 5000);
    return () => { alive = false; clearInterval(t); };
  }, [pixModal, pixCode]);
  function nvaSteps(order) {
    const st = order.status || 'pendente';
    const sec = [];
    let main;
    if (st === 'pendente') {
      main = { label: 'Marcar como pago', run: () => nvaAdvance(order), primary: true };
      sec.push({ label: 'Cobrar PIX', run: () => { setPixCode(''); setPixModal(order); } });
    } else if (st === 'pago' && isMotoboyOrder(order)) {
      main = { label: 'Marcar como enviado', run: () => nvaAdvance(order), primary: true };
    } else if (st === 'pago' && !order.label_url) {
      const src = shipLabelSource(order);
      const n = shipSiblings(order).length;
      const gen = { label: n > 1 ? `Gerar 1 etiqueta (${n} pedidos)` : 'Gerar etiqueta', run: () => gerarEtiqueta(order), primary: true };
      const link = src && { label: `Vincular à etiqueta de ${src._code || '#' + src.id}`, run: () => linkToLabel(order, src), primary: true };
      // Irmão do mesmo cliente/endereço já tem etiqueta e ainda não saiu: o normal é ir no mesmo pacote
      if (link && src.status === 'pago') { main = link; sec.push({ label: 'Gerar etiqueta nova', run: gen.run }); }
      else { main = gen; if (link) sec.push({ ...link, primary: false }); }
      sec.push({ label: 'Marcar como enviado', run: () => nvaAdvance(order) });
    } else if (st === 'pago') {
      main = { label: 'Marcar como enviado', run: () => nvaAdvance(order), primary: true };
      sec.push({ label: 'Reimprimir etiqueta', run: () => gerarEtiqueta(order) });
    } else if (st === 'enviado') {
      main = { label: 'Marcar como entregue', run: () => nvaAdvance(order), primary: true };
    } else {
      main = { label: 'Ver detalhes', run: () => setOrderDetail(order), primary: false };
    }
    if (order.tracking_code) sec.push({ label: 'Enviar rastreio', run: () => sendTrackingWhatsApp(order) });
    if (order._phone) sec.push({ label: 'WhatsApp', run: () => nvaWhats(order) });
    return { main, sec };
  }
  function nvaWhen(iso) {
    const d = iso ? new Date(iso) : null;
    if (!d || isNaN(d)) return '';
    const t = new Date();
    const hm = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    if (d.toDateString() === t.toDateString()) return 'hoje ' + hm;
    const y = new Date(t); y.setDate(t.getDate() - 1);
    if (d.toDateString() === y.toDateString()) return 'ontem ' + hm;
    return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
  }
  function nvaItemsText(order) {
    const items = order._items && order._items.length > 0 ? order._items : [{ peptideId: order.peptideId, qty: order.qty || 1 }];
    return items.map(it => { const p2 = products.find(x => x.id === it.peptideId); return `${it.qty || 1}× ${p2 ? p2.name : (it.name || it.peptideId || '—')}`; });
  }
  // ── Etiqueta única para o mesmo cliente ──
  // Pedidos em "Gerar Etiqueta" do mesmo cliente (CPF; sem CPF, telefone) e do mesmo endereço (CEP + número + complemento)
  // viram um grupo com UMA etiqueta, gravada em todos. No banco os pedidos continuam separados (código, pagamento, pontos).
  // Motoboy (DDD 11) fica fora: não tem etiqueta. Em "Pendente Envio" o grupo é quem divide o mesmo me_order_id.
  function shipKey(order) {
    if (isMotoboyOrder(order)) return null;
    const doc = (order._cpf || '').replace(/\D/g, '') || (order._phone || order.phone || '').replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, '');
    const a = order._address || order.address || {};
    const cep = String(a.cep || '').replace(/\D/g, '');
    if (!doc || cep.length !== 8) return null;
    const num = String(a.numero || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const comp = String(a.complemento || '').toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');
    return [doc, cep, num, comp].join('|');
  }
  // Junta a lista em grupos (ordem da 1ª aparição); quem não tem chave fica sozinho
  function shipGroups(list, keyFn) {
    const out = [], byKey = {};
    list.forEach(o => {
      const k = keyFn(o);
      if (!k) { out.push([o]); return; }
      if (!byKey[k]) { byKey[k] = []; out.push(byKey[k]); }
      byKey[k].push(o);
    });
    return out;
  }
  function nvaShipUnits(list, filter) {
    if (filter === 'gerar_etiqueta') return shipGroups(list, o => orderStage(o) === 'gerar_etiqueta' ? shipKey(o) : null);
    if (filter === 'pendente_envio') return shipGroups(list, o => orderStage(o) === 'pendente_envio' && o.me_order_id ? 'me:' + o.me_order_id : null);
    return list.map(o => [o]);
  }
  // Pedidos que vão na mesma etiqueta que este (inclui ele): mesmo cliente + endereço, todos em "Gerar Etiqueta"
  function shipSiblings(order) {
    if (!order || orderStage(order) !== 'gerar_etiqueta') return [order];
    const k = shipKey(order);
    if (!k) return [order];
    const list = orders.filter(o => (!sb || o._supabase) && orderStage(o) === 'gerar_etiqueta' && shipKey(o) === k);
    return list.some(o => o.id === order.id) ? list : [order, ...list];
  }
  // Pedido do mesmo cliente + endereço que já tem etiqueta (pago ou enviado, criado até 10 dias de diferença):
  // permite vincular sem gerar etiqueta nova (conserta grupo em que a etiqueta só foi gravada num pedido)
  function shipLabelSource(order) {
    if (!order || orderStage(order) !== 'gerar_etiqueta') return null;
    const k = shipKey(order);
    if (!k) return null;
    const t = new Date(order.createdAt).getTime();
    const near = o => { const d = Math.abs(new Date(o.createdAt).getTime() - t); return isNaN(d) || d <= 10 * 864e5; };
    const cands = orders.filter(o => o.id !== order.id && o.me_order_id && o.label_url && ['pago', 'enviado'].includes(o.status) && shipKey(o) === k && near(o));
    return cands.find(o => o.status === 'pago') || cands[0] || null;
  }
  async function linkToLabel(order, src) {
    const code = order._code || '#' + order.id, scode = src._code || '#' + src.id;
    if (!window.confirm(`${code} · ${order.buyerName || 'Cliente'}\n\nVincular à etiqueta de ${scode}${src.tracking_code ? ' (rastreio ' + src.tracking_code + ')' : ''}?\n\nNão gera etiqueta nova nem cobra frete: este pedido vai no MESMO pacote de ${scode}. Só confirme se os itens vão juntos.`)) return;
    const patch = { me_order_id: src.me_order_id, tracking_code: src.tracking_code || '', label_url: src.label_url };
    if (sb) {
      try {
        const { error } = await sb.from('orders').update(patch).eq('id', order.id);
        if (error) { showToast(`Erro ao vincular ${code}: ${error.message}`, 'error'); return; }
      } catch (err) { showToast(`Erro ao vincular ${code}: ${err.message}`, 'error'); return; }
    }
    setOrders(prev => { const u = prev.map(o => o.id === order.id ? { ...o, ...patch } : o); saveOrders(u); return u; });
    setOrderDetail(d => d && d.id === order.id ? { ...d, ...patch } : d);
    showToast(`${code} vinculado à etiqueta de ${scode}`, 'success');
  }
  // Objeto que o modal da etiqueta recebe: dados de envio do 1º pedido + a lista do grupo
  function shipGroupOrder(group) { return group.length > 1 ? { ...group[0], _group: group } : group[0]; }
  function nvaGroupShipped(group) {
    const codes = group.map(o => o._code || '#' + o.id).join(', ');
    const rep = group[0];
    const wa = rep._phone && waAuto ? '\n\nAbre o WhatsApp do cliente uma vez, citando todos os códigos.' : '';
    if (!window.confirm(`${codes} · ${rep.buyerName || 'Cliente'}\n\nMarcar os ${group.length} pedidos como ENVIADO?${wa}`)) return;
    markGroupShipped(group);
  }
