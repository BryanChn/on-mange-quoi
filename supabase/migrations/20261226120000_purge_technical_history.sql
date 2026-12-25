-- Historique technique : deux tables grossissent sans jamais être vidées.
-- - cron.job_run_details : pg_cron y note chaque passage de chaque tâche et ne l'efface
--   jamais. Deux tâches tournent toutes les 30 secondes : environ 6 500 lignes par jour, soit
--   31 Mo sur les 47 Mo de la base au 25/12/2026.
-- - private.join_attempts : les essais de plus d'un jour d'une personne n'étaient effacés que
--   si elle essayait à nouveau.

-- Sept jours suffisent pour comprendre une tâche en panne. Renvoie ce qui a été effacé.
create function public.purge_technical_history(reference_time timestamptz default now())
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  cron_runs integer;
  join_attempts integer;
begin
  delete from cron.job_run_details where start_time < reference_time - interval '7 days';
  get diagnostics cron_runs = row_count;

  delete from private.join_attempts where attempted_at < reference_time - interval '1 day';
  get diagnostics join_attempts = row_count;

  return jsonb_build_object('cron_runs', cron_runs, 'join_attempts', join_attempts);
end;
$$;

revoke execute on function public.purge_technical_history(timestamptz) from public, anon, authenticated;
grant execute on function public.purge_technical_history(timestamptz) to service_role;

-- Chaque nuit à 3 h 45 (UTC), après la purge des photos.
select cron.schedule(
  'purge-technical-history',
  '45 3 * * *',
  $$ select public.purge_technical_history() $$
);
