-- Agendamento do saque automático (01/12/2026) — rodar DEPOIS de sql/atenas_payouts.sql. Idempotente.
-- A cada 15 min o banco chama a Edge Function atenas-payout. Quem decide se saca (ligado, intervalo,
-- mínimo, trava) é a função; com payout_config.enabled = false ela só responde "skipped".
-- A chave abaixo é a chave PÚBLICA do site (a mesma de src/core/supabase.jsx), não um segredo.
create extension if not exists pg_cron;
create extension if not exists pg_net;

do $$
begin
  if exists (select 1 from cron.job where jobname = 'atenas-payout') then
    perform cron.unschedule('atenas-payout');
  end if;
end $$;

select cron.schedule(
  'atenas-payout',
  '*/15 * * * *',
  $job$
  select net.http_post(
    url := 'https://aumubzvdhzvtnqfzqeqd.supabase.co/functions/v1/atenas-payout',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'apikey', 'sb_publishable_crfA-iUkVR2mnibsWQ2ZDA_wpwOBBY_',
      'Authorization', 'Bearer sb_publishable_crfA-iUkVR2mnibsWQ2ZDA_wpwOBBY_'
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 30000
  );
  $job$
);

-- Conferência: 1 linha, ativa
select jobid, jobname, schedule, active from cron.job where jobname = 'atenas-payout';
-- Últimas execuções:  select status, return_message, start_time from cron.job_run_details
--   where jobid = (select jobid from cron.job where jobname = 'atenas-payout') order by start_time desc limit 10;
-- Respostas HTTP:     select status_code, content, created from net._http_response order by created desc limit 10;
-- Desligar de vez:    select cron.unschedule('atenas-payout');
