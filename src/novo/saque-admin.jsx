// ── SAQUE AUTOMÁTICO · ATENAS (card da aba Financeiro do admin) ─────────────
// Saldo da subconta "vanguard", destino mascarado, config (liga/desliga, mínimo, intervalo),
// "Sacar agora" e histórico. Tudo pela admin-db com a senha do admin (ações payout_status,
// payout_config_save, payout_now). O valor e a chave PIX NUNCA saem daqui: o servidor saca o saldo
// sacável para a chave dos secrets. Sem a admin-db nova publicada, o card só mostra o aviso.
const SAQUE_ST = {
  completed: ['concluído', '#4cffb0'], processing: ['processando', '#ffd166'], pending: ['pendente', '#ffd166'],
  running: ['em andamento', '#ffd166'], failed: ['falhou', '#ff5050'], skipped: ['adiado', 'var(--muted)'],
  unknown: ['conferir', '#ffa040'],
};
const saqueBRL = v => (v == null || !isFinite(Number(v))) ? '—' : 'R$ ' + Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const saqueFloor2 = v => { const n = Number(v); return isFinite(n) && n > 0 ? Math.floor(n * 100 + 1e-6) / 100 : 0; };
const saqueData = iso => { try { return new Date(iso).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }); } catch (e) { return '—'; } };
const SAQUE_SKIP_MSG = {
  too_soon: 'Último saque foi há menos de 10 min. Tente daqui a pouco.',
  below_min: 'Saldo sacável abaixo de R$ 10,00.',
  locked: 'Outro saque está em andamento. Atualize em instantes.',
  concurrent: 'Outro saque começou ao mesmo tempo; nenhum foi feito. Tente de novo.',
};

function SaqueAtenasCard({ showToast }) {
  const [st, setSt] = React.useState(null);      // resposta de payout_status
  const [erro, setErro] = React.useState('');
  const [carregando, setCarregando] = React.useState(false);
  const [form, setForm] = React.useState(null);  // {enabled, min_amount, every_hours} em edição
  const [salvando, setSalvando] = React.useState(false);
  const [sacando, setSacando] = React.useState(false);
  const [oculto, setOculto] = React.useState(() => localStorage.getItem('vg-hide-balance') === '1'); // olho de banco
  const alternaOculto = () => setOculto(o => { localStorage.setItem('vg-hide-balance', o ? '0' : '1'); return !o; });

  const carregar = async () => {
    setCarregando(true);
    const r = await callAdminDb({ action: 'payout_status' });
    setCarregando(false);
    if (r?.error || !r?.data) {
      const m = r?.error?.message || 'sem resposta';
      setErro(/Table not allowed|Unknown action/.test(m) ? 'Falta publicar a admin-db nova (saque automático).' : m);
      return;
    }
    setErro('');
    setSt(r.data);
    setForm(f => f || { ...r.data.config });
  };
  React.useEffect(() => { carregar(); }, []);

  const salvar = async () => {
    const value = { enabled: !!form.enabled, min_amount: Number(String(form.min_amount).replace(',', '.')), every_hours: Number(form.every_hours) };
    if (!(value.min_amount >= 10)) return showToast('Mínimo deve ser pelo menos R$ 10', 'error');
    if (!Number.isInteger(value.every_hours) || value.every_hours < 1 || value.every_hours > 168) return showToast('Intervalo: 1 a 168 horas', 'error');
    setSalvando(true);
    const r = await callAdminDb({ action: 'payout_config_save', value });
    setSalvando(false);
    if (r?.error) return showToast('Não salvou: ' + r.error.message, 'error');
    setForm({ ...r.data });
    setSt(s => s ? { ...s, config: r.data } : s);
    showToast(r.data.enabled ? 'Saque automático LIGADO' : 'Saque automático desligado');
  };

  const sacarAgora = async () => {
    const valor = saqueFloor2(st?.balance?.wallet_balance);
    if (valor < 10) return showToast('Saldo sacável abaixo de R$ 10,00', 'error');
    if (!window.confirm(`Sacar ${saqueBRL(valor)} agora para a chave PIX ${st.destination || ''}?\n\nA Atenas pode cobrar taxa e ajustar o valor ao limite por saque.`)) return;
    setSacando(true);
    const r = await callAdminDb({ action: 'payout_now' });
    setSacando(false);
    if (r?.error) showToast('Saque falhou: ' + r.error.message, 'error');
    else if (r.data?.skipped) showToast(SAQUE_SKIP_MSG[r.data.skipped] || 'Saque não feito: ' + r.data.skipped, 'error');
    else if (!r.data?.ok) showToast('Saque falhou: ' + (r.data?.error || 'erro'), 'error');
    else showToast(`Saque ${r.data.status === 'completed' ? 'concluído' : 'enviado'}: ${saqueBRL(r.data.amount)}`);
    carregar();
  };

  const box = { background: 'rgba(0,0,0,0.25)', border: '1px solid rgba(0,229,195,0.2)', borderRadius: 14, padding: '16px 20px', marginBottom: 20 };
  const titulo = { fontFamily: "'Space Mono',monospace", fontSize: '0.6rem', color: 'var(--accent)', letterSpacing: '1.5px' };
  const rot = { fontSize: '0.6rem', color: 'var(--muted)', marginBottom: 3 };
  const inp = { background: 'var(--bg2)', border: '1px solid var(--border)', borderRadius: 6, padding: '7px 10px', color: 'var(--text)', fontSize: '0.8rem', width: '100%' };
  const btn = (prim, off) => ({ padding: '7px 16px', background: prim ? 'var(--accent)' : 'transparent', border: prim ? 'none' : '1px solid var(--border)', borderRadius: 6, color: prim ? '#000' : 'var(--text)', fontWeight: 700, fontSize: '0.72rem', cursor: off ? 'default' : 'pointer', opacity: off ? 0.5 : 1, fontFamily: "'Space Mono',monospace", whiteSpace: 'nowrap' });
  const mono = { fontFamily: "'Space Mono',monospace" };

  const b = st?.balance;
  const brl = v => oculto ? 'R$ ••••••' : saqueBRL(v);
  const sacavel = saqueFloor2(b?.wallet_balance);
  const mudou = st && form && (form.enabled !== st.config.enabled || String(form.min_amount) !== String(st.config.min_amount) || String(form.every_hours) !== String(st.config.every_hours));

  return (
    <div style={box} data-testid="saque-atenas">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, gap: 8 }}>
        <div style={titulo}>🏦 SAQUE AUTOMÁTICO · ATENAS</div>
        <div style={{ display: 'flex', gap: 6 }}>
          <button onClick={alternaOculto} aria-label={oculto ? 'Mostrar saldo' : 'Esconder saldo'} title={oculto ? 'Mostrar saldo' : 'Esconder saldo'} style={{ ...btn(false), padding: '4px 10px', fontSize: '0.62rem' }}>{oculto ? '🙈' : '👁'}</button>
          <button onClick={carregar} disabled={carregando} style={{ ...btn(false, carregando), padding: '4px 10px', fontSize: '0.62rem' }}>{carregando ? '...' : '↻ Atualizar'}</button>
        </div>
      </div>

      {erro && <div style={{ fontSize: '0.75rem', color: '#ff5050', marginBottom: 10 }}>{erro}</div>}
      {!st && !erro && <div style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>Carregando…</div>}

      {st && (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10, marginBottom: 14 }}>
            <div>
              <div style={rot}>Sacável agora</div>
              <div style={{ ...mono, fontSize: '1.05rem', fontWeight: 700, color: '#4cffb0' }}>{b ? brl(b.wallet_balance) : '—'}</div>
            </div>
            <div>
              <div style={rot}>Retido / a liberar</div>
              <div style={{ ...mono, fontSize: '0.85rem', color: 'var(--text)' }}>{b ? `${brl(b.retained_balance)} · ${brl(b.awaiting_release)}` : '—'}</div>
            </div>
            <div>
              <div style={rot}>Destino (PIX)</div>
              <div style={{ ...mono, fontSize: '0.85rem', color: 'var(--text)' }}>{st.destination || 'não configurado'}{st.destination_type ? ` · ${st.destination_type}` : ''}</div>
            </div>
          </div>
          {st.balance_error && <div style={{ fontSize: '0.7rem', color: '#ffa040', marginBottom: 10 }}>{st.balance_error}</div>}

          {form && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'flex-end', marginBottom: 6 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: '0.78rem', color: 'var(--text)', paddingBottom: 6 }}>
                <input type="checkbox" checked={!!form.enabled} onChange={e => setForm(f => ({ ...f, enabled: e.target.checked }))} />
                {form.enabled ? 'Automático ligado' : 'Automático desligado'}
              </label>
              <div style={{ width: 110 }}>
                <div style={rot}>Mínimo (R$)</div>
                <input style={inp} type="number" min="10" step="1" value={form.min_amount} onChange={e => setForm(f => ({ ...f, min_amount: e.target.value }))} />
              </div>
              <div style={{ width: 110 }}>
                <div style={rot}>A cada (horas)</div>
                <input style={inp} type="number" min="1" max="168" step="1" value={form.every_hours} onChange={e => setForm(f => ({ ...f, every_hours: e.target.value }))} />
              </div>
              <button onClick={salvar} disabled={salvando || !mudou} style={btn(true, salvando || !mudou)}>{salvando ? 'Salvando…' : 'Salvar'}</button>
              <button onClick={sacarAgora} disabled={sacando || sacavel < 10} style={btn(false, sacando || sacavel < 10)}>{sacando ? 'Sacando…' : 'Sacar agora'}</button>
            </div>
          )}
          <div style={{ fontSize: '0.62rem', color: 'var(--muted)', marginBottom: 14 }}>
            Ligado: a cada {st.config.every_hours}h, se o sacável for ≥ {saqueBRL(Math.max(10, st.config.min_amount))}, tudo vai para a chave acima (o sistema confere a cada 15 min). A Atenas cobra taxa por saque.
          </div>

          <div style={{ ...titulo, color: 'var(--muted)', marginBottom: 8 }}>ÚLTIMOS SAQUES</div>
          {!st.payouts.length && <div style={{ fontSize: '0.72rem', color: 'var(--muted)' }}>Nenhum saque ainda.</div>}
          {st.payouts.map(p => {
            const [lbl, cor] = SAQUE_ST[p.status] || [p.status, 'var(--muted)'];
            return (
              <div key={p.id} style={{ display: 'grid', gridTemplateColumns: '90px 1fr auto', gap: 8, padding: '6px 0', borderBottom: '1px solid rgba(255,255,255,0.04)', alignItems: 'baseline' }}>
                <span style={{ ...mono, fontSize: '0.68rem', color: 'var(--muted)' }}>{saqueData(p.created_at)}</span>
                <span style={{ fontSize: '0.75rem', color: 'var(--text)', minWidth: 0 }}>
                  <span style={mono}>{saqueBRL(p.amount)}</span>
                  {p.fee != null && <span style={{ color: 'var(--muted)', fontSize: '0.66rem' }}> · taxa {saqueBRL(p.fee)}</span>}
                  <span style={{ color: 'var(--muted)', fontSize: '0.62rem' }}> · {p.trigger === 'admin' ? 'manual' : 'automático'}</span>
                  {p.error && <span style={{ display: 'block', fontSize: '0.64rem', color: cor, overflowWrap: 'anywhere' }}>{p.error}</span>}
                </span>
                <span style={{ ...mono, fontSize: '0.66rem', color: cor, fontWeight: 700 }}>{lbl}</span>
              </div>
            );
          })}
        </>
      )}
    </div>
  );
}
