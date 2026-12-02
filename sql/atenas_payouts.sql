-- Saque automático da subconta Atenas "vanguard" (01/12/2026) — idempotente, pode rodar de novo.
-- Rodar no Supabase: SQL Editor → colar tudo → Run. Depois: sql/atenas_payout_cron.sql.

-- 1. Histórico de saques (só a service role lê/grava: RLS ligada e nenhuma política)
create table if not exists public.payouts (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  trigger text not null check (trigger in ('cron', 'admin')),
  amount numeric,
  fee numeric,
  status text not null,            -- running | processing | pending | completed | failed | skipped | unknown
  withdrawal_id text,
  correlation_id text unique,      -- payout-YYYYMMDDHHm (janela de 10 min): trava contra saque em dobro
  error text,
  balance_before numeric
);
create index if not exists payouts_created_at_idx on public.payouts (created_at desc);
create index if not exists payouts_status_idx on public.payouts (status);

alter table public.payouts enable row level security;
do $$
declare r record;
begin
  for r in select policyname from pg_policies where schemaname = 'public' and tablename = 'payouts' loop
    execute format('drop policy %I on public.payouts', r.policyname);
  end loop;
end $$;

-- 2. Config (mesmo padrão de bundles/points_config; leitura pública, escrita só pela admin-db).
--    PADRÃO DESLIGADO: o dono liga no admin (Financeiro → Saque automático · Atenas).
insert into public.site_config (key, value) values
  ('payout_config', '{"enabled":false,"min_amount":50,"every_hours":1}')
on conflict (key) do nothing;

-- Conferência: rls = true, politicas = 0, config presente
select
  (select relrowsecurity from pg_class where oid = 'public.payouts'::regclass) as rls,
  (select count(*) from pg_policies where schemaname = 'public' and tablename = 'payouts') as politicas,
  (select value from public.site_config where key = 'payout_config') as payout_config;
