import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import { runPayout } from "./payout.ts";

// Saque automático da subconta Atenas "vanguard" → chave PIX do dono.
// Chamada pelo pg_cron a cada 15 min (sql/atenas_payout_cron.sql). A decisão (ligado, intervalo,
// mínimo, trava) é toda do servidor em payout.ts; o corpo da requisição é IGNORADO por completo
// (nada de valor, chave ou trigger vindos de fora: o saque manual vai pela admin-db com senha).
// A resposta não traz saldo nem valores, só o resultado.
const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
);

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return json({ ok: false, error: "Method not allowed" }, 405);
  try {
    const r = await runPayout(supabase, "cron");
    if (r.skipped) return json({ ok: true, skipped: r.skipped });
    return json({ ok: r.ok, status: r.status ?? null, ...(r.ok ? {} : { error: "see payouts" }) });
  } catch (err) {
    console.error("[atenas-payout]", (err as Error)?.message);
    return json({ ok: false, error: "internal" }, 500);
  }
});
