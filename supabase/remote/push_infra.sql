-- Infrastructure d'envoi (Supabase uniquement : pg_cron et pg_net n'existent pas en local).
-- Les clés (VAPID et secret de l'envoi planifié) sont dans le coffre Vault, jamais dans le code :
--   select vault.create_secret('<valeur>', 'vapid_public'|'vapid_private'|'cron_secret');
create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

-- Configuration lue par la fonction serveur push-flush (rôle service uniquement).
create or replace function public.push_config() returns json
language sql stable security definer set search_path = public, vault as $$
  select json_build_object(
    'public',  (select decrypted_secret from vault.decrypted_secrets where name = 'vapid_public'),
    'private', (select decrypted_secret from vault.decrypted_secrets where name = 'vapid_private'),
    'cron',    (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret'),
    'subject', 'mailto:aivortex.media99@gmail.com')
$$;
revoke execute on function public.push_config() from public, anon, authenticated;
grant execute on function public.push_config() to service_role;

-- Clé publique VAPID : lisible par les membres connectés (elle est publique par nature).
create or replace function public.vapid_public_key() returns text
language sql stable security definer set search_path = public, vault as
$$ select decrypted_secret from vault.decrypted_secrets where name = 'vapid_public' $$;
revoke execute on function public.vapid_public_key() from public, anon;
grant execute on function public.vapid_public_key() to authenticated;

-- Prend (et retire) un lot de notifications à envoyer.
create or replace function public.take_outbox(p_limit int default 200) returns setof notif_outbox
language sql security definer set search_path = public as $$
  delete from notif_outbox where id in (select id from notif_outbox order by id limit p_limit for update skip locked)
  returning *
$$;
revoke execute on function public.take_outbox(int) from public, anon, authenticated;
grant execute on function public.take_outbox(int) to service_role;

-- Appel de push-flush quand la file n'est pas vide.
create or replace function private.appeler_push_flush() returns void
language plpgsql security definer set search_path = public, extensions, vault as $$
begin
  if exists (select 1 from notif_outbox) then
    perform net.http_post(
      url := 'https://mdxzettsfwuhvizasyfd.supabase.co/functions/v1/push-flush',
      headers := jsonb_build_object('Content-Type', 'application/json',
        'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret')),
      body := '{}'::jsonb, timeout_milliseconds := 20000);
  end if;
end $$;
revoke execute on function private.appeler_push_flush() from public, anon, authenticated;

select cron.schedule('push-flush', '* * * * *', 'select private.appeler_push_flush()');
select cron.schedule('relances', '2 * * * *', 'select public.planifier_relances()');
select cron.schedule('nettoyage-outbox', '17 3 * * *', $$delete from notif_outbox where created_at < now() - interval '1 day'$$);

-- Lot 3 : anniversaires chaque matin (9 h à Paris l'hiver).
select cron.schedule('anniversaires', '0 8 * * *', 'select private.notifier_anniversaires()');
select cron.schedule('certificats', '5 8 * * *', 'select private.rappeler_certificats()');
select cron.schedule('rappel-veille', '4 * * * *', 'select private.rappel_veille()');
select cron.schedule('messages-programmes', '* * * * *', 'select private.envoyer_programmes()');
select cron.schedule('purge-candidatures', '23 4 * * 1', 'select private.purger_candidatures()');
select cron.schedule('recap-dimanche', '6 * * * 0', 'select private.recap_dimanche()');
