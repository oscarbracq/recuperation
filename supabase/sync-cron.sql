-- TNR Athletics — the watch, read every 30 minutes from 6 h to midnight (Paris), without Claude and at no cost: pg_cron and pg_net are
-- part of the free plan. Same keys as notify-cron.sql, read from the private table at run time: nothing is written here.
-- To stop it: select cron.unschedule('tnr-montre');
select cron.schedule('tnr-montre', '7,37 4-22 * * *', $$
  select net.http_post(
    url := 'https://emrdmohqmswncfchbvbp.supabase.co/functions/v1/sync?days=2&only=garmin',
    headers := (select jsonb_build_object('Content-Type', 'application/json', 'x-notify-key', v ->> 'cronKey', 'Authorization', 'Bearer ' || (v ->> 'anonKey')) from public.recup_private where k = 'push'),
    body := '{}'::jsonb, timeout_milliseconds := 120000)
$$);
