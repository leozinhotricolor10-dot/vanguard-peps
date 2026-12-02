-- Vanguard — PIX com baixa automática (Atenas Pay), 01/12/2026.
-- Rodar no Supabase: SQL Editor → colar tudo → Run. Idempotente (pode rodar de novo).
-- Quem grava estas colunas: create-order (cria o PIX), public-api (pix_renew),
-- admin-db (pix_atenas) e atenas-webhook (baixa). Todos com a service role.

-- 1. Pedidos: dados do PIX atual e da baixa
alter table public.orders add column if not exists pix_tx_id        text;        -- id (uuid) da transação na Atenas
alter table public.orders add column if not exists pix_external_id  text;        -- external_id usado: VG-XXXXXX ou VG-XXXXXX-N (renovação)
alter table public.orders add column if not exists pix_amount       numeric;     -- valor do PIX atual (se o total mudar, gera outro)
alter table public.orders add column if not exists pix_copia_cola   text;
alter table public.orders add column if not exists pix_qr           text;        -- data:image/png;base64,...
alter table public.orders add column if not exists pix_expires_at   timestamptz;
alter table public.orders add column if not exists paid_at          timestamptz;
alter table public.orders add column if not exists pix_e2e          text;        -- end_to_end_id do Banco Central
alter table public.orders add column if not exists payer_name       text;
-- Pontos VG já creditados para este pedido (webhook ou admin). Evita crédito em dobro.
alter table public.orders add column if not exists points_awarded   boolean not null default false;

-- Pedidos antigos que já passaram por "pago" já tiveram os pontos creditados pelo admin
update public.orders set points_awarded = true
  where points_awarded = false and status in ('pago','enviado','entregue');

create index if not exists orders_code_idx on public.orders (code);

-- 2. Eventos de pagamento recebidos (idempotência do webhook)
create table if not exists public.payment_events (
  event_key  text primary key,               -- transaction_id da Atenas
  payload    jsonb,
  created_at timestamptz not null default now()
);

-- RLS ligada e nenhuma política: só a service role (Edge Functions) lê/grava
alter table public.payment_events enable row level security;
do $$
declare r record;
begin
  for r in select policyname from pg_policies where schemaname = 'public' and tablename = 'payment_events' loop
    execute format('drop policy %I on public.payment_events', r.policyname);
  end loop;
end $$;
revoke all on table public.payment_events from anon, authenticated;

-- 3. Conferência: rls = true, politicas = 0, e as colunas novas listadas
select
  (select relrowsecurity from pg_class where oid = 'public.payment_events'::regclass) as rls,
  (select count(*) from pg_policies where schemaname = 'public' and tablename = 'payment_events') as politicas,
  (select string_agg(column_name, ', ' order by column_name) from information_schema.columns
    where table_schema = 'public' and table_name = 'orders'
      and column_name in ('pix_tx_id','pix_external_id','pix_amount','pix_copia_cola','pix_qr','pix_expires_at',
                          'paid_at','pix_e2e','payer_name','points_awarded')) as colunas_novas;
