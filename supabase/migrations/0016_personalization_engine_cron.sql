-- Schedules the nightly Adaptive Personalization Engine run. coaching_signals
-- and adaptation_events are owner-SELECT only (see 0009_personalization.sql)
-- — nothing but a service-role caller can ever write to them, so this has to
-- be driven by a scheduled job rather than anything client-triggered.
--
-- The project URL and service role key aren't knowable at migration-authoring
-- time (they don't exist until this project is actually created), so the
-- job reads them from Supabase Vault. After deploying, run once via the SQL
-- editor:
--   select vault.create_secret('https://<project-ref>.supabase.co', 'project_url');
--   select vault.create_secret('<service-role-key>', 'service_role_key');

create extension if not exists pg_cron with schema extensions;
create extension if not exists pg_net with schema extensions;

select cron.schedule(
  'personalization-engine-nightly',
  '0 3 * * *',
  $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url' limit 1)
      || '/functions/v1/personalization-engine',
    headers := jsonb_build_object(
      'Authorization',
      'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'service_role_key' limit 1),
      'Content-Type', 'application/json'
    ),
    body := '{}'::jsonb
  ) as request_id;
  $$
);
