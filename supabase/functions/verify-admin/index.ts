import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import { clientIp, lockState, MAX_ATTEMPTS, recordFail } from "./admin-lock.ts";

const ADMIN_PASSWORD = Deno.env.get("ADMIN_PASSWORD");
const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
);

const CORS_HEADERS = {
  "Content-Type": "application/json",
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type, apikey, authorization",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ ok: false, error: "Method not allowed" }), {
      status: 405,
      headers: CORS_HEADERS,
    });
  }

  if (!ADMIN_PASSWORD) {
    return new Response(JSON.stringify({ ok: false, error: "Not configured" }), {
      status: 500,
      headers: CORS_HEADERS,
    });
  }

  const ip = clientIp((h) => req.headers.get(h));
  const lock = await lockState(supabase, ip);
  if (lock.locked) {
    return new Response(JSON.stringify({ ok: false, locked: true }), {
      status: 429,
      headers: CORS_HEADERS,
    });
  }

  let body: { password?: string };
  try {
    body = await req.json();
  } catch {
    return new Response(JSON.stringify({ ok: false, error: "Invalid JSON" }), {
      status: 400,
      headers: CORS_HEADERS,
    });
  }

  const { password } = body;
  const isCorrect = password === ADMIN_PASSWORD;

  if (isCorrect) {
    await supabase.from("admin_rate_limits").upsert(
      { ip, attempts: 0, locked_until: null, updated_at: new Date().toISOString() },
      { onConflict: "ip" },
    );
    return new Response(JSON.stringify({ ok: true }), { headers: CORS_HEADERS });
  }

  await recordFail(supabase, lock);

  return new Response(
    JSON.stringify({ ok: false, locked: lock.attempts + 1 >= MAX_ATTEMPTS }),
    { headers: CORS_HEADERS },
  );
});
