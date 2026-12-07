-- Estoque só baixa no servidor (dez/2026). Rodar no Supabase: SQL Editor → colar a PARTE A → Run.
-- A PARTE B roda DEPOIS (functions publicadas + site novo no ar). Ordem completa em docs/HANDOFF.md.
--
-- Estoque: tabela public.stock (product_id, quantity). Produto sem linha ou com quantity null
-- = sem controle de estoque (igual ao site e ao create-order).
-- Itens: [{"product_id": text, "qty": inteiro > 0}, ...] (até 50; ids repetidos são somados).

-- ═══════════════════════════ PARTE A ═══════════════════════════
-- Não mexe em nada que já está no ar: só cria duas funções novas.

-- Baixa tudo ou nada. Retorno: {"ok": true}  ou  {"ok": false, "product_id": "<o que faltou>"}.
-- O UPDATE ... WHERE quantity >= qty trava a linha: pedidos simultâneos não vendem além do saldo.
-- Ordena por product_id para dois pedidos não se travarem (deadlock).
create or replace function public.reserve_stock(p_items jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  r   record;
  bad text;
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) > 50 then
    raise exception 'reserve_stock: itens inválidos';
  end if;
  begin
    for r in
      select e->>'product_id' as pid, sum((e->>'qty')::integer) as qty
      from jsonb_array_elements(p_items) e group by 1 order by 1
    loop
      if r.pid is null or r.qty is null or r.qty <= 0 then
        raise exception 'reserve_stock: item inválido';
      end if;
      update public.stock set quantity = quantity - r.qty
        where product_id = r.pid and quantity is not null and quantity >= r.qty;
      if not found and exists (select 1 from public.stock where product_id = r.pid and quantity is not null) then
        bad := r.pid;
        raise exception using errcode = 'VGS01', message = 'sem estoque';
      end if;
    end loop;
  exception when sqlstate 'VGS01' then
    -- sai do bloco: o Postgres desfaz todas as baixas feitas acima
    return jsonb_build_object('ok', false, 'product_id', bad);
  end;
  return jsonb_build_object('ok', true);
end $$;

-- Devolve ao estoque (admin remove pedido pendente/pago, edição de itens, falha depois da reserva).
create or replace function public.release_stock(p_items jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) > 50 then
    raise exception 'release_stock: itens inválidos';
  end if;
  update public.stock s set quantity = s.quantity + x.qty
  from (
    select e->>'product_id' as pid, sum((e->>'qty')::integer) as qty
    from jsonb_array_elements(p_items) e group by 1
  ) x
  where s.product_id = x.pid and s.quantity is not null and x.qty > 0;
  return jsonb_build_object('ok', true);
end $$;

-- Só a service role (Edge Functions) chama
revoke all on function public.reserve_stock(jsonb) from public, anon, authenticated;
revoke all on function public.release_stock(jsonb) from public, anon, authenticated;
grant execute on function public.reserve_stock(jsonb) to service_role;
grant execute on function public.release_stock(jsonb) to service_role;

-- Conferência: anon_executa = false nas duas
select p.proname, has_function_privilege('anon', p.oid, 'execute') as anon_executa,
       has_function_privilege('service_role', p.oid, 'execute') as service_executa
from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public' and p.proname in ('reserve_stock', 'release_stock');


-- ═══════════════════════════ PARTE B ═══════════════════════════
-- Só DEPOIS de publicar create-order/admin-db/public-api E o site novo (push).
-- Antes disso o site antigo ainda chama estas RPCs no carrinho e quebraria o "adicionar ao carrinho".
-- Fecha o item 1 da auditoria: a chave pública deixa de mexer no estoque.
/*
do $$
declare f regprocedure;
begin
  for f in
    select p.oid::regprocedure
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname in ('decrement_stock', 'increment_stock')
  loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
  end loop;
end $$;

-- Conferência: anon_executa = false nas duas
select p.oid::regprocedure as funcao, has_function_privilege('anon', p.oid, 'execute') as anon_executa
from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public' and p.proname in ('decrement_stock', 'increment_stock');
*/
