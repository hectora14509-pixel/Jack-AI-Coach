-- Schedules the nightly achievement-check run (Phase 10). Runs shortly after
-- the personalization engine (0016_personalization_engine_cron.sql) so any
-- workout/nutrition/weight data written earlier in the night is included.
-- pg_cron/pg_net and the project_url/service_role_key Vault secrets are
-- already set up by that migration.

select cron.schedule(
  'achievement-check-nightly',
  '30 3 * * *',
  $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url' limit 1)
      || '/functions/v1/achievement-check',
    headers := jsonb_build_object(
      'Authorization',
      'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'service_role_key' limit 1),
      'Content-Type', 'application/json'
    ),
    body := '{}'::jsonb
  ) as request_id;
  $$
);
