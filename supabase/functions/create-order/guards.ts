// Travas do create-order que não dependem do banco (rate limit e estoque) — puras, testáveis no Node.
// O index.ts lê o banco e só usa estas funções para decidir.

// ── Rate limit ───────────────────────────────────────────────────────────────
// Janelas fixas por chave. Limites folgados: a loja tem poucos pedidos por dia e o
// IP pode ser compartilhado (rede móvel/CGNAT), então o IP tem o teto mais alto.
// O pedido manual do admin também passa por aqui (vem do IP do admin, sem CPF às vezes).
export type RateRule = { key: string; window: number; max: number };

export const RATE_LIMITS = {
  ip: [{ name: "ip10m", window: 10 * 60, max: 15 }, { name: "ip1d", window: 24 * 3600, max: 60 }],
  cpf: [{ name: "cpf10m", window: 10 * 60, max: 6 }, { name: "cpf1d", window: 24 * 3600, max: 20 }],
  phone: [{ name: "tel10m", window: 10 * 60, max: 6 }, { name: "tel1d", window: 24 * 3600, max: 20 }],
  // Teto geral contra enxurrada vinda de muitos IPs (muito acima do volume real da loja)
  global: [{ name: "all1h", window: 3600, max: 120 }],
};

// IP do cliente. cf-connecting-ip / x-real-ip são postos pela borda; o 1º item do
// x-forwarded-for pode vir do próprio cliente, por isso fica por último.
export function clientIp(get: (h: string) => string | null | undefined): string {
  const pick = (v: string | null | undefined) => (v || "").trim();
  return pick(get("cf-connecting-ip")) || pick(get("x-real-ip")) ||
    pick((get("x-forwarded-for") || "").split(",")[0]) || "unknown";
}

// Telefone comparável: só dígitos, sem DDI 55, últimos 11 (DDD + número). "" se tiver menos de 10.
export function phoneKey(v: unknown): string {
  let d = String(v ?? "").replace(/\D/g, "");
  if (d.length >= 12 && d.startsWith("55")) d = d.slice(2); // +55 e sem +55 contam juntos
  d = d.slice(-11);
  return d.length >= 10 ? d : "";
}

async function hmacHex(secret: string, text: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(text)));
  return Array.from(sig.slice(0, 12), (b) => b.toString(16).padStart(2, "0")).join("");
}

// Regras para este pedido. CPF/telefone/IP vão para o banco só como HMAC (sem dado pessoal na tabela).
// CPF só conta com 11 dígitos e telefone com 10+ (pedido manual sem esses campos não é barrado por eles).
export async function rateRules(ip: string, cpf: unknown, phone: unknown, secret: string): Promise<RateRule[]> {
  const out: RateRule[] = [];
  const add = async (kind: "ip" | "cpf" | "phone" | "global", value: string) => {
    const h = kind === "global" ? "-" : await hmacHex(secret, `${kind}:${value}`);
    for (const r of RATE_LIMITS[kind]) out.push({ key: `${r.name}:${h}`, window: r.window, max: r.max });
  };
  if (ip && ip !== "unknown") await add("ip", ip);
  const cpfD = String(cpf ?? "").replace(/\D/g, "");
  if (cpfD.length === 11) await add("cpf", cpfD);
  const telD = phoneKey(phone);
  if (telD) await add("phone", telD);
  await add("global", "");
  return out;
}

export function rateLimitMessage(retryAfterSec: number): string {
  const min = Math.max(1, Math.ceil((Number(retryAfterSec) || 60) / 60));
  const quando = min >= 60 ? `${Math.ceil(min / 60)} hora(s)` : `${min} minuto(s)`;
  return `Muitos pedidos em pouco tempo. Aguarde ${quando} e tente de novo, ou fale com a gente no WhatsApp.`;
}

// ── Estoque ──────────────────────────────────────────────────────────────────
// Desde dez/2026 o estoque só baixa aqui no servidor (função SQL reserve_stock, tudo ou nada,
// sql/reserve_stock.sql); o carrinho do site não reserva mais nada. Este arquivo só monta os
// itens e as mensagens. Produto sem linha em `stock` (ou quantity null) = sem controle de estoque.
// Packs: a linha do pack já traz qty em unidades (pack.qty); combos são linhas normais por item.
export type StockItem = { peptideId: string; qty: number; name?: unknown };

const label = (it: StockItem) => (typeof it.name === "string" && it.name.trim() ? it.name.trim().slice(0, 80) : String(it.peptideId));

// Produto que não existe no banco (antes entrava no pedido com preço 0)
export function checkStock(items: StockItem[], productIds: string[]):
  { ok: true } | { ok: false; status: number; error: string } {
  const known = new Set(productIds);
  const missing = items.find((it) => !known.has(it.peptideId));
  if (missing) {
    return { ok: false, status: 400, error: `Produto indisponível: ${label(missing)}. Remova do carrinho e tente de novo.` };
  }
  return { ok: true };
}

// Formato que reserve_stock/release_stock recebem (o SQL soma ids repetidos: pack + unidade, combos)
export function stockItems(items: StockItem[]): { product_id: string; qty: number }[] {
  return items.map((it) => ({ product_id: String(it.peptideId), qty: it.qty }));
}

// Mensagem quando reserve_stock devolve {ok:false, product_id}
export function noStockError(items: StockItem[], productId: unknown): string {
  const it = items.find((i) => i.peptideId === productId);
  return `Sem estoque de ${it ? label(it) : String(productId ?? "um produto")} no momento. Remova do carrinho ou use "Reservar".`;
}
