-- Agendamento da atualização automática enviado -> entregue (02/12/2026). Idempotente.
-- A cada 2 h o banco chama a Edge Function me-tracking-sync, que consulta o Melhor Envios.
-- Mesmo esquema do sql/atenas_payout_cron.sql. A chave abaixo é a PÚBLICA do site, não um segredo.
-- O token do ME fica só no secret MELHORENVIOS_TOKEN da função.
create extension if not exists pg_cron;
create extension if not exists pg_net;

do $$
begin
  if exists (select 1 from cron.job where jobname = 'me-tracking-sync') then
    perform cron.unschedule('me-tracking-sync');
  end if;
end $$;

select cron.schedule(
  'me-tracking-sync',
  '0 */2 * * *',
  $job$
  select net.http_post(
    url := 'https://aumubzvdhzvtnqfzqeqd.supabase.co/functions/v1/me-tracking-sync',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'apikey', 'sb_publishable_crfA-iUkVR2mnibsWQ2ZDA_wpwOBBY_',
      'Authorization', 'Bearer sb_publishable_crfA-iUkVR2mnibsWQ2ZDA_wpwOBBY_'
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 60000
  );
  $job$
);

-- Conferência: 1 linha, ativa
select jobid, jobname, schedule, active from cron.job where jobname = 'me-tracking-sync';
-- Execuções:  select status, return_message, start_time from cron.job_run_details
--   where jobid = (select jobid from cron.job where jobname = 'me-tracking-sync') order by start_time desc limit 10;
-- Respostas:  select status_code, content, created from net._http_response order by created desc limit 10;
-- Simular sem gravar (rodar uma vez): select net.http_post(url := 'https://aumubzvdhzvtnqfzqeqd.supabase.co/functions/v1/me-tracking-sync',
--   headers := jsonb_build_object('Content-Type','application/json','apikey','<chave pública>','Authorization','Bearer <chave pública>'),
--   body := '{"dry_run":true}'::jsonb);  -- depois ler net._http_response
-- Desligar:   select cron.unschedule('me-tracking-sync');
