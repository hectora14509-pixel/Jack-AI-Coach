-- Schedules Phase 11's two engagement notification jobs. pg_cron/pg_net and
-- the project_url/service_role_key Vault secrets are already set up by
-- 0016_personalization_engine_cron.sql.
--
-- notification-scheduler runs nightly, after personalization-engine (3:00)
-- and achievement-check (3:30), so both are available when it reads
-- coaching_signals for the day's decisions.
--
-- notification-dispatch runs every 10 minutes to send whatever's due and to
-- pick up newly unlocked achievements in near-real-time.

select cron.schedule(
  'notification-scheduler-nightly',
  '0 4 * * *',
  $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url' limit 1)
      || '/functions/v1/notification-scheduler',
    headers := jsonb_build_object(
      'Authorization',
      'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'service_role_key' limit 1),
      'Content-Type', 'application/json'
    ),
    body := '{}'::jsonb
  ) as request_id;
  $$
);

select cron.schedule(
  'notification-dispatch-frequent',
  '*/10 * * * *',
  $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url' limit 1)
      || '/functions/v1/notification-dispatch',
    headers := jsonb_build_object(
      'Authorization',
      'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'service_role_key' limit 1),
      'Content-Type', 'application/json'
    ),
    body := '{}'::jsonb
  ) as request_id;
  $$
);
