// @fragmento do App() — lógica 6/8: pedido manual, reserva de estoque, edição de itens, parser de texto colado. Antes: 05-checkout.part.jsx | depois: 07-precos-pontos-preorders.part.jsx. Não é JS válido sozinho: tools/montar.js junta na ordem de src/manifest.json (esta linha é descartada).
  // Data do pedido (orders.created_at): sempre no fuso de São Paulo (-03:00, sem horário de verão), para 01/12 não virar 30/11
  function spParts(v) {
    const dt = v instanceof Date ? v : new Date(v);
    if (isNaN(dt.getTime())) return null;
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(dt).map(x => [x.type, x.value]));
    return { d: p.year + '-' + p.month + '-' + p.day, t: p.hour + ':' + p.minute };
  }
  // 'YYYY-MM-DD' + 'HH:MM' (horário de SP; padrão 12:00) -> ISO UTC, ou null se inválido
  function spToIso(d, t) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d || '')) return null;
    const dt = new Date(d + 'T' + (/^\d{2}:\d{2}$/.test(t || '') ? t : '12:00') + ':00-03:00');
    return isNaN(dt.getTime()) ? null : dt.toISOString();
  }
  function fmtDataPedido(v) {
    const dt = v ? new Date(v) : null;
    if (!dt || isNaN(dt.getTime())) return '—';
    return dt.toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  }
  async function saveOrderDate() {
    if (!orderDetail || !editOrderDate || orderDateSaving) return;
    const iso = spToIso(editOrderDate.d, editOrderDate.t);
    if (!iso) { showToast('Data inválida','error'); return; }
    if (new Date(iso).getTime() > Date.now()) { showToast('A data do pedido não pode ser no futuro','error'); return; }
    setOrderDateSaving(true);
    try {
      if (sb && orderDetail._supabase) {
        const { error } = await sb.from('orders').update({ created_at: iso }).eq('id', orderDetail.id);
        if (error) { showToast('Erro ao salvar data: ' + (error.message || 'tente novamente'), 'error'); return; }
      }
      const updated = { ...orderDetail, createdAt: iso };
      persistOrders(orders.map(o => o.id === orderDetail.id ? updated : o));
      setOrderDetail(updated);
      setEditOrderDate(null);
      showToast('Data do pedido atualizada ✓','success');
    } finally { setOrderDateSaving(false); }
  }

  // Clientes já cadastrados (a partir de pedidos antigos com endereço), deduplicados por CPF/nome
  function pastCustomers() {
    const seen = {};
    orders.filter(o => o._supabase).forEach(o => {
      const key = (o._cpf || '').replace(/\D/g,'') || (o.buyerName||'').trim().toLowerCase();
      if (!key) return;
      const ts = o.createdAt ? new Date(o.createdAt).getTime() : 0;
      if (!seen[key] || ts > seen[key]._ts) {
        seen[key] = { name:o.buyerName||'', cpf:o._cpf||'', phone:o._phone||'', email:o._email||'', address:o._address||null, _ts:ts };
      }
    });
    return Object.values(seen).sort((a,b)=>b._ts-a._ts);
  }

  function fillManualFromCustomer(c) {
    const a = c.address || {};
    setManualOrder(m => ({ ...m,
      name: c.name||'', cpf: c.cpf||'', phone: c.phone||'', email: c.email||'',
      cep: a.cep||'', rua: a.rua||'', numero: a.numero||'', complemento: a.complemento||'',
      bairro: a.bairro||'', cidade: a.cidade||'', estado: a.estado||'',
    }));
    setManualCustomerSearch('');
    showToast('Dados do cliente preenchidos ✓','success');
  }

  // Pedidos manuais (admin e link "Formulário de Pedido") não passam pelo carrinho, então reservam
  // aqui, com a mesma RPC do carrinho (decrement_stock: nunca deixa o saldo negativo, devolve -1).
  // Só produtos com controle de estoque (linha em stock). Se faltar algum, devolve o que já reservou.
  async function releaseOrderStock(reserved) {
    if (!sb || !reserved || !reserved.length) return;
    for (const r of reserved) {
      try {
        const { data: back, error } = await sb.rpc('increment_stock', { p_product_id: r.pid, p_qty: r.qty });
        if (error) { console.warn('[Estoque] devolução falhou:', r.pid, error.message); continue; }
        if (back != null) setStock(prev => { const s = { ...prev, [r.pid]: back }; try { localStorage.setItem('vg-stock', JSON.stringify(s)); } catch {} return s; });
      } catch (e) { console.warn('[Estoque] devolução falhou:', r.pid, e && e.message); }
    }
  }
  async function reserveOrderStock(items) {
    const agg = {};
    (items || []).forEach(it => { const q = Math.max(0, parseInt(it.qty, 10) || 0); if (it.peptideId && q) agg[it.peptideId] = (agg[it.peptideId] || 0) + q; });
    const reserved = [];
    for (const [pid, qty] of Object.entries(agg)) {
      if (!sb || stock[pid] == null) continue; // sem controle de estoque
      let nq = null, error = null;
      try { ({ data: nq, error } = await sb.rpc('decrement_stock', { p_product_id: pid, p_qty: qty })); } catch (e) { error = e; }
      if (error || nq === -1) {
        await releaseOrderStock(reserved);
        const p = products.find(x => x.id === pid);
        return { ok: false, reserved: [], error: error ? 'Não foi possível reservar o estoque. Tente de novo.' : `Estoque insuficiente de ${p ? p.name : pid}` };
      }
      reserved.push({ pid, qty });
      if (nq != null) setStock(prev => { const s = { ...prev, [pid]: nq }; try { localStorage.setItem('vg-stock', JSON.stringify(s)); } catch {} return s; });
    }
    return { ok: true, reserved };
  }

  // Editar itens de um pedido do admin: ajusta o estoque só pela diferença (antes × depois).
  // Aumentos baixam (decrement_stock, via reserveOrderStock) ANTES de gravar e voltam se a gravação
  // falhar; reduções/remoções devolvem (increment_stock) só DEPOIS de gravar. Só produtos com linha em stock.
  const itemsSavingRef = React.useRef(false);
  function stockDiffOfEdit(oldItems, newItems) {
    const sum = list => (list || []).reduce((m, it) => { const q = parseInt(it.qty, 10) || 0; if (it.peptideId && q > 0) m[it.peptideId] = (m[it.peptideId] || 0) + q; return m; }, {});
    const a = sum(oldItems), b = sum(newItems);
    const add = [], back = [];
    new Set([...Object.keys(a), ...Object.keys(b)]).forEach(pid => {
      if (stock[pid] == null) return; // sem controle de estoque
      const d = (b[pid] || 0) - (a[pid] || 0);
      if (d > 0) add.push({ peptideId: pid, qty: d });
      else if (d < 0) back.push({ pid, qty: -d });
    });
    return { add, back };
  }
  async function saveOrderItemsEdit() {
    if (itemsSavingRef.current) return; // evita baixar duas vezes com clique duplo
    if (editItems.length === 0) { showToast('Pedido precisa de ao menos 1 item', 'error'); return; }
    const od = orderDetail;
    const oldItems = od._items && od._items.length ? od._items : [{ peptideId: od.peptideId, qty: od.qty || 1 }];
    const { add, back } = od._supabase ? stockDiffOfEdit(oldItems, editItems) : { add: [], back: [] };
    if (add.length || back.length) {
      const nm = pid => (products.find(p => p.id === pid) || {}).name || pid;
      const lines = [
        ...add.map(x => `− baixar ${x.qty} de ${nm(x.peptideId)}`),
        ...back.map(x => `+ devolver ${x.qty} de ${nm(x.pid)}`),
      ];
      if (!window.confirm(`Salvar itens do pedido ${od._code || '#' + od.id}?\n\nAjuste de estoque:\n${lines.join('\n')}`)) return;
    }
    itemsSavingRef.current = true;
    try {
      const newSubtotal = editItems.reduce((s, it) => { const p2 = products.find(x => x.id === it.peptideId); return s + (it.price || (p2 ? p2.price : 0)) * (it.qty || 1); }, 0);
      const isPix = (od._payment || '').toLowerCase().includes('pix');
      const newFreight = isPix ? (Number(od._freight) || 0) : (od._freight ?? 60); // PIX: 0, salvo frete gravado pela cotação
      const newTotal = orderTotalWith(newSubtotal, newFreight, od._discounts, od._discounts && od._discounts.manual);
      const resv = await reserveOrderStock(add);
      if (!resv.ok) { showToast(resv.error + ' — pedido não alterado', 'error'); return; }
      if (sb) {
        let error = null;
        try { ({ error } = await sb.from('orders').update({ items: editItems, subtotal: newSubtotal, freight: newFreight, total: newTotal }).eq('id', od.id)); } catch (e) { error = e; }
        if (error) {
          await releaseOrderStock(resv.reserved);
          showToast('Erro ao salvar no servidor: ' + (error.message || error) + ' — estoque não alterado', 'error');
          return;
        }
      }
      await releaseOrderStock(back);
      const updated = { ...od, _items: editItems, _subtotal: newSubtotal, _freight: newFreight, _total: newTotal,
        qty: editItems.reduce((s, it) => s + (parseInt(it.qty, 10) || 0), 0), peptideId: editItems[0].peptideId };
      persistOrders(orders.map(o => o.id === od.id ? updated : o));
      setOrderDetail(updated);
      setEditItemsMode(false);
      showToast('Pedido atualizado ✓' + (add.length || back.length ? ' (estoque ajustado)' : ''), 'success');
    } finally { itemsSavingRef.current = false; }
  }

  // "✅ Cotação aceita" (CotacaoModal, src/novo/cotacao-admin.jsx): abre o "＋ Pedido Manual" com os itens da
  // cotação. Combo vira os produtos dele + o id do combo em `bundles` (o create-order aplica o desconto do combo).
  // O preço não vai para o servidor (ele recalcula pela tabela): depois de criar, o createManualOrder grava a
  // diferença como desconto manual (mesma coluna/caminho do detalhe do pedido, via admin-db com a senha do admin),
  // para o total ficar igual ao da cotação (valor PIX se o pagamento for PIX). Nada disso vai na URL.
  function openManualFromQuote(q) {
    const agg = {}; const bundleIds = []; const faltou = [];
    (q.lines || []).forEach(l => {
      const qty = Math.max(0, parseInt(l.qty, 10) || 0); if (!qty) return;
      if (l.kind === 'b') {
        const b = (bundles || []).find(x => x.id === l.id);
        if (!b || !b.items.every(id => products.some(p => p.id === id))) { faltou.push(l.name); return; }
        b.items.forEach(id => { agg[id] = (agg[id] || 0) + qty; });
        for (let i = 0; i < qty; i++) bundleIds.push(b.id);
      } else {
        if (!products.some(p => p.id === l.id)) { faltou.push(l.name); return; }
        agg[l.id] = (agg[l.id] || 0) + qty;
      }
    });
    const items = Object.entries(agg).map(([peptideId, qty]) => ({ peptideId, qty }));
    setManualOrder({ ...MANUAL_ORDER_EMPTY, name: q.name || '', phone: q.phone || '', items,
      quote: { id: q.id, total: q.total, pix: q.pix, freight: Number(q.freight) || 0, bundleIds, items: items.map(it => it.peptideId + ':' + it.qty).sort().join(',') } });
    setManualCustomerSearch(''); setManualAddItemId(''); setManualPasteOpen(false);
    setQuoteOpen(false);
    setManualOrderModal(true);
    if (faltou.length) showToast('Fora do catálogo, não entrou no pedido: ' + faltou.join(', '), 'error');
    else showToast('Cotação aceita ✓ — complete os dados do cliente', 'success');
  }

  async function createManualOrder() {
    if (manualOrderSubmitting) return;
    if (!manualOrder.name.trim()) { showToast('Informe o nome do cliente','error'); return; }
    if (!manualOrder.items.length) { showToast('Adicione pelo menos um produto','error'); return; }
    // Data do pedido (opcional): só grava se for um dia diferente de hoje (hoje = a hora real do cadastro)
    let dataPedidoIso = null;
    if (manualOrder.dataPedido && manualOrder.dataPedido !== spParts(new Date()).d) {
      dataPedidoIso = spToIso(manualOrder.dataPedido, '12:00');
      if (!dataPedidoIso) { showToast('Data do pedido inválida','error'); return; }
      if (new Date(dataPedidoIso).getTime() > Date.now()) { showToast('A data do pedido não pode ser no futuro','error'); return; }
    }
    setManualOrderSubmitting(true);
    let resv = null;
    try {
      const orderItems = manualOrder.items.map(it => {
        const p = products.find(x=>x.id===it.peptideId);
        return { peptideId: it.peptideId, name: p?p.name:it.peptideId, qty: it.qty||1, _packId: it._packId||null };
      });
      // Baixa o estoque antes de criar (o create-order recusa só saldo negativo, então passa)
      resv = await reserveOrderStock(orderItems);
      if (!resv.ok) { showToast(resv.error, 'error'); resv = null; return; }
      const res = await fetch('https://aumubzvdhzvtnqfzqeqd.supabase.co/functions/v1/create-order', {
        method: 'POST',
        headers: { 'Content-Type':'application/json', 'apikey': SUPABASE_KEY },
        body: JSON.stringify({
          buyer_name: manualOrder.name.trim(),
          phone: manualOrder.phone || '',
          email: manualOrder.email || null,
          cpf: manualOrder.cpf || null,
          address: { rua:manualOrder.rua, numero:manualOrder.numero, complemento:manualOrder.complemento,
                     bairro:manualOrder.bairro, cidade:manualOrder.cidade, estado:manualOrder.estado, cep:manualOrder.cep },
          items: orderItems,
          payment: manualOrder.payment,
          notes: manualOrder.notes ? ('[PEDIDO MANUAL] ' + manualOrder.notes) : '[PEDIDO MANUAL]',
          ...(manualOrder.quote && manualOrder.quote.bundleIds.length ? { bundles: manualOrder.quote.bundleIds } : {}),
        }),
      });
      const data = await res.json();
      if (!data.ok) { await releaseOrderStock(resv.reserved); resv = null; showToast('Erro ao criar pedido: ' + (data.error||'tente novamente'),'error'); return; }
      resv = null; // pedido gravado: a reserva fica com ele (remover o pedido devolve o estoque)
      const q = manualOrder.quote;
      let aviso = null;
      if (q) {
        // Desconto manual = total do servidor − valor da cotação (com frete na cotação: grava o frete da cotação e o desconto só sobre os itens; sem frete: o frete do servidor fica dentro do valor da cotação)
        const alvo = manualOrder.payment === 'pix' ? q.pix : q.total;
        const dd = { coupon: Number(data.couponDiscount) || 0, bundle: Number(data.bundleDiscount) || 0, points: Number(data.pointsDiscount) || 0 };
        const qFrete = Number(q.freight) || 0;
        // Com frete na cotação: o frete do pedido passa a ser o da cotação (sem desconto sobre ele) e o desconto manual
        // cobre só os itens (itens do servidor − (valor da cotação − frete)). Sem frete na cotação: conta antiga, igual.
        const itensServidor = Math.round(((Number(data.validatedTotal) || 0) - (Number(data.freight) || 0)) * 100) / 100;
        const disc = qFrete > 0 ? Math.round((itensServidor - (alvo - qFrete)) * 100) / 100 : Math.round(((Number(data.validatedTotal) || 0) - alvo) * 100) / 100;
        if (qFrete > 0) {
          const dAplic = Math.max(0, disc);
          const newTotal = orderTotalWith(data.validatedSubtotal, qFrete, dd, dAplic);
          let error = null;
          try { ({ error } = await sb.from('orders').update({ freight: qFrete, manual_discount: dAplic, total: newTotal }).eq('id', data.orderId)); } catch (e) { error = e; }
          if (error) aviso = `Pedido ${data.code} criado, mas o frete (R$ ${qFrete.toLocaleString('pt-BR')}) e o desconto da cotação não foram salvos — ajuste no pedido`;
          else if (disc < 0) aviso = `Pedido ${data.code} criado com frete R$ ${qFrete.toLocaleString('pt-BR')}: a tabela ficou abaixo da cotação, então não há desconto a aplicar (total R$ ${newTotal.toLocaleString('pt-BR')}, cotação R$ ${alvo.toLocaleString('pt-BR')})`;
        } else if (disc > 0) {
          const newTotal = orderTotalWith(data.validatedSubtotal, data.freight, dd, disc);
          let error = null;
          try { ({ error } = await sb.from('orders').update({ manual_discount: disc, total: newTotal }).eq('id', data.orderId)); } catch (e) { error = e; }
          if (error) aviso = `Pedido ${data.code} criado, mas o desconto da cotação (R$ ${disc.toLocaleString('pt-BR')}) não foi salvo — aplique em "Desconto manual" no pedido`;
        } else if (disc < 0) {
          aviso = `Pedido ${data.code} criado com R$ ${Number(data.validatedTotal).toLocaleString('pt-BR')}: a tabela ficou abaixo da cotação (R$ ${alvo.toLocaleString('pt-BR')}), então não há desconto a aplicar`;
        }
        cotacaoMarcarPedido(q.id, data.code);
      } else {
        // Desconto manual digitado no formulário (% ou R$): % sobre o subtotal dos itens que o servidor validou
        const disc = manualDiscountFrom(data.validatedSubtotal, manualOrder.discVal, manualOrder.discMode === 'R$' ? 'R$' : '%');
        if (disc > 0) {
          const dd = { coupon: Number(data.couponDiscount) || 0, bundle: Number(data.bundleDiscount) || 0, points: Number(data.pointsDiscount) || 0 };
          const newTotal = orderTotalWith(data.validatedSubtotal, data.freight, dd, disc);
          let error = null;
          try { ({ error } = await sb.from('orders').update({ manual_discount: disc, total: newTotal }).eq('id', data.orderId)); } catch (e) { error = e; }
          if (error) aviso = `Pedido ${data.code} criado, mas o desconto manual (R$ ${disc.toLocaleString('pt-BR')}) não foi salvo — aplique em "Desconto manual" no pedido`;
        }
      }
      if (dataPedidoIso) {
        let derr = null;
        try { ({ error: derr } = await sb.from('orders').update({ created_at: dataPedidoIso }).eq('id', data.orderId)); } catch (e) { derr = e; }
        if (derr) aviso = (aviso ? aviso + ' · ' : '') + `Pedido ${data.code} criado, mas a data não foi salva — ajuste em "Data do pedido" no detalhe`;
      }
      if (aviso) showToast(aviso, 'error');
      else showToast('Pedido manual criado ✓ ' + data.code,'success');
      setManualOrderModal(false);
      setManualOrder(MANUAL_ORDER_EMPTY);
      setManualCustomerSearch('');
      setManualAddItemId('');
      fetchOrdersFromSupabase();
    } catch {
      if (resv) { await releaseOrderStock(resv.reserved); resv = null; }
      showToast('Erro de conexão ao criar pedido','error');
    } finally {
      setManualOrderSubmitting(false);
    }
  }

  // Parser de texto colado → preenche campos do pedido manual
  function parseAndFillManualOrder(raw) {
    if (!raw || !raw.trim()) { showToast('Cole o texto do cliente primeiro','error'); return; }
    const text = raw.replace(/\r/g, '');
    const found = {};
    let foundCount = 0;
    const mark = (k,v) => { if (v && !found[k]) { found[k] = v; foundCount++; } };

    // CPF: 11 dígitos com ou sem máscara
    const cpfMatch = text.match(/(\d{3}[.\s-]?\d{3}[.\s-]?\d{3}[.\s-]?\d{2})/);
    if (cpfMatch) mark('cpf', cpfMatch[1].replace(/\D/g,''));

    // CEP: 8 dígitos com ou sem hífen
    const cepMatch = text.match(/(\d{5}-?\d{3})\b/);
    if (cepMatch) mark('cep', cepMatch[1].replace(/\D/g,''));

    // E-mail
    const emailMatch = text.match(/[\w._%+-]+@[\w.-]+\.[A-Za-z]{2,}/);
    if (emailMatch) mark('email', emailMatch[0]);

    // Telefone: 10 ou 11 dígitos, opcionalmente com (DDD), espaços, hífens, +55
    const phoneMatch = text.match(/(?:\+?55\s?)?\(?\d{2}\)?[\s.-]?9?\d{4}[\s.-]?\d{4}/);
    if (phoneMatch) {
      const digits = phoneMatch[0].replace(/\D/g,'');
      // Remove "55" do início se ficou com 12-13 dígitos
      const clean = digits.length >= 12 && digits.startsWith('55') ? digits.slice(2) : digits;
      if (clean.length >= 10) mark('phone', clean);
    }

    // Parse linha-a-linha pra labels comuns
    const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
    const labelMap = [
      ['name',       /^(?:nome(?:\s+completo)?|cliente)\s*[:=-]\s*(.+)$/i],
      ['rua',        /^(?:rua|endere[çc]o|logradouro|av(?:enida)?\.?)\s*[:=-]\s*(.+)$/i],
      ['numero',     /^(?:n[úu]mero|n[ºo°]?|num)\s*[:=-]?\s*(\d+\w*)/i],
      ['complemento',/^(?:complemento|compl|apto?|apartamento|bloco)\s*[:=-]\s*(.+)$/i],
      ['bairro',     /^(?:bairro)\s*[:=-]\s*(.+)$/i],
      ['cidade',     /^(?:cidade|munic[íi]pio)\s*[:=-]\s*(.+)$/i],
      ['estado',     /^(?:estado|uf)\s*[:=-]\s*([A-Za-z]{2,})/i],
    ];
    for (const line of lines) {
      for (const [field, re] of labelMap) {
        const m = line.match(re);
        if (m) {
          let v = m[1].trim();
          if (field === 'estado') v = v.toUpperCase().slice(0,2);
          mark(field, v);
          break;
        }
      }
    }

    // Padrão "Rua X, 123 - Bairro - Cidade/UF" em uma linha
    if (!found.rua || !found.numero || !found.cidade) {
      const fullAddr = text.match(/((?:Rua|R\.|Av\.?|Avenida|Travessa|Tv\.?|Alameda|Al\.?|Estrada|Rod\.?|Rodovia)[^\n,]+),\s*(\d+\w*)([^\n]*)/i);
      if (fullAddr) {
        mark('rua', fullAddr[1].trim());
        mark('numero', fullAddr[2]);
        const rest = fullAddr[3] || '';
        const cityUfMatch = rest.match(/([A-Za-zÀ-ú\s]+?)\s*[\/-]\s*([A-Za-z]{2})\b/);
        if (cityUfMatch) {
          mark('cidade', cityUfMatch[1].trim());
          mark('estado', cityUfMatch[2].toUpperCase());
        }
      }
    }

    // Nome: se ainda não achou, primeira linha de 2+ palavras só com letras
    if (!found.name) {
      for (const line of lines) {
        if (/^[A-Za-zÀ-ú\s']{4,}$/.test(line) && line.split(/\s+/).length >= 2) {
          mark('name', line);
          break;
        }
      }
    }

    // Pagamento: detecta menção a PIX ou cartão
    const lower = text.toLowerCase();
    if (/\bpix\b/.test(lower)) mark('payment', 'pix');
    else if (/cart[ãa]o|2x|cr[ée]dito/.test(lower)) mark('payment', 'cartao');

    if (foundCount === 0) {
      showToast('Não encontrei nenhum campo reconhecível','error');
      return;
    }

    setManualOrder(m => ({ ...m, ...found }));
    setManualPasteOpen(false);
    setManualPasteText('');
    showToast(`${foundCount} campo${foundCount!==1?'s':''} preenchido${foundCount!==1?'s':''} ✓`,'success');

    // Se achou CEP, busca endereço automaticamente caso rua/cidade não tenham vindo
    if (found.cep && (!found.rua || !found.cidade)) {
      fetch(`https://viacep.com.br/ws/${found.cep}/json/`).then(r=>r.json()).then(d=>{
        if (!d || d.erro) return;
        setManualOrder(m => ({ ...m,
          estado: m.estado || d.uf || '',
          cidade: m.cidade || d.localidade || '',
          bairro: m.bairro || d.bairro || '',
          rua: m.rua || d.logradouro || '',
        }));
      }).catch(()=>{});
    }
  }

