-- Serveur de secours Cloudflare (worker/) : la base lui envoie une copie de l'essentiel et reprend ce qui a été écrit pendant une panne.
-- Jamais envoyé : santé, contacts d'urgence, signalements, absences, licences, argent. Les e-mails ne partent que sous forme d'empreinte.
create table private.secours_conf (
  id boolean primary key default true check (id), adresse text not null, jeton text not null default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  cle_publique text not null, projet text not null, ouvert boolean not null default false,
  sante_req bigint, synchro_req bigint, empreinte text, envoyee_at timestamptz, repris uuid[] not null default '{}'
);
revoke all on private.secours_conf from public, anon, authenticated;

create function private.secours_copie() returns jsonb language sql stable set search_path = 'public', 'private' as $$
  select jsonb_build_object(
    'teams', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from teams t),
    'members', (select coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'team_id', m.team_id, 'user_id', m.user_id, 'role', m.role, 'display_name', m.display_name, 'created_at', m.created_at,
        'bureau', m.bureau, 'avatar_path', m.avatar_path, 'email', encode(sha256(convert_to(lower(u.email), 'UTF8')), 'hex')) order by m.created_at), '[]') from members m left join auth.users u on u.id = m.user_id),
    'events', (select coalesce(jsonb_agg(to_jsonb(e) - 'rappel_veille_at'), '[]') from events e where e.starts_at > now() - interval '60 days'),
    'convocations', (select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'event_id', c.event_id, 'member_id', c.member_id, 'status', c.status, 'responded_at', c.responded_at, 'horaire_modifie', c.horaire_modifie)), '[]')
        from convocations c join events e on e.id = c.event_id where e.starts_at > now() - interval '60 days'),
    'messages', (select coalesce(jsonb_agg(to_jsonb(x) - 'rn'), '[]') from (select m.*, row_number() over (partition by team_id, channel order by created_at desc) rn from messages m where deleted_at is null) x where rn <= 100),
    'message_reactions', (select coalesce(jsonb_agg(to_jsonb(r)), '[]') from message_reactions r join messages m on m.id = r.message_id where m.deleted_at is null and m.created_at > now() - interval '60 days'),
    'competitions', (select coalesce(jsonb_agg(to_jsonb(c)), '[]') from competitions c),
    'comp_teams', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from comp_teams t),
    'comp_matches', (select coalesce(jsonb_agg(to_jsonb(m)), '[]') from comp_matches m),
    'classements', (select coalesce(jsonb_object_agg(c.id, (select jsonb_agg(to_jsonb(k)) from classement(c.id) k)), '{}') from competitions c),
    'consentements', (select coalesce(jsonb_object_agg(user_id, v), '{}') from (select user_id, max(version) v from consentements group by 1) k))
$$;

-- Rejoue une écriture faite pendant la panne, avec l'identité et les droits réels de la personne (RLS comprise).
-- Une écriture refusée est écartée. Volontairement SANS « security definer » : appelée par la tâche planifiée uniquement.
create function private.secours_rejouer(p_uid uuid, p_op jsonb, p_at timestamptz) returns boolean language plpgsql set search_path = 'public', 'private' as $$
declare v_id uuid; v_ok boolean := false;
begin
  begin
    perform set_config('request.jwt.claims', json_build_object('sub', p_uid, 'role', 'authenticated')::text, true); perform set_config('request.jwt.claim.sub', p_uid::text, true);
    set local role authenticated;
    case p_op->>'type'
      when 'message' then insert into messages(team_id, channel, body) values ((p_op->>'team_id')::uuid, (p_op->>'channel')::channel_kind, p_op->>'body') returning id into v_id; v_ok := v_id is not null;
      when 'retrait' then update messages set deleted_at = p_at where id = (p_op->>'id')::uuid; v_ok := found;
      when 'reaction' then insert into message_reactions(message_id, emoji) values ((p_op->>'message_id')::uuid, p_op->>'emoji'); v_ok := true;
      when 'dereaction' then delete from message_reactions where message_id = (p_op->>'message_id')::uuid and emoji = p_op->>'emoji'; v_ok := true;
      when 'reponse' then update convocations set status = (p_op->>'status')::convocation_status where id = (p_op->>'id')::uuid; v_ok := found;
      else v_ok := false;
    end case;
    reset role;
    if v_id is not null then update messages set id = (p_op->>'id')::uuid, created_at = least(p_at, now()) where id = v_id; end if;
  exception when others then v_ok := false;
  end;
  reset role; perform set_config('request.jwt.claims', '', true); perform set_config('request.jwt.claim.sub', '', true);
  return v_ok;
end $$;

-- Toutes les 2 minutes : si l'API répond, échange avec le serveur de secours (copie seulement si elle a changé). Si elle est bloquée, on n'envoie rien.
create function private.secours_tick() returns void language plpgsql set search_path = 'public', 'private' as $$
declare c private.secours_conf; r record; v_copie jsonb; v_emp text; v_corps jsonb; e jsonb; v_repris uuid[];
begin
  select * into c from private.secours_conf for update skip locked; if not found then return; end if;
  if c.synchro_req is not null then
    select status_code, content into r from net._http_response where id = c.synchro_req;
    if found and r.status_code = 200 then
      v_repris := '{}';
      for e in select * from jsonb_array_elements(r.content::jsonb->'ecritures') loop
        if not ((e->>'id')::uuid = any(c.repris)) then perform private.secours_rejouer((e->>'uid')::uuid, e->'op', (e->>'at')::timestamptz); end if;
        v_repris := v_repris || (e->>'id')::uuid;
      end loop;
      update private.secours_conf set repris = v_repris, synchro_req = null; c.repris := v_repris;
    elsif c.envoyee_at < now() - interval '10 minutes' or found then update private.secours_conf set synchro_req = null, empreinte = null; c.empreinte := null;
    else return; end if;
  end if;
  select status_code into r from net._http_response where id = c.sante_req;
  c.ouvert := coalesce(r.status_code = 200, false);
  update private.secours_conf set ouvert = c.ouvert, sante_req = net.http_get(c.projet || '/auth/v1/health', headers := jsonb_build_object('apikey', c.cle_publique));
  if not c.ouvert then return; end if;
  v_copie := private.secours_copie(); v_emp := md5(v_copie::text);
  if v_emp is not distinct from c.empreinte and cardinality(c.repris) = 0 and c.envoyee_at > now() - interval '10 minutes' then return; end if;
  v_corps := jsonb_build_object('repris', to_jsonb(c.repris)) || case when v_emp is distinct from c.empreinte then jsonb_build_object('copie', v_copie) else '{}' end;
  update private.secours_conf set empreinte = v_emp, envoyee_at = now(),
    synchro_req = net.http_post(c.adresse || '/secours/synchro', v_corps, headers := jsonb_build_object('Content-Type', 'application/json', 'X-Secours', c.jeton), timeout_milliseconds := 15000);
end $$;
revoke all on function private.secours_copie(), private.secours_rejouer(uuid, jsonb, timestamptz), private.secours_tick() from public, anon, authenticated;

-- En production seulement (le jeton est créé par la base ; son empreinte SHA-256 va dans wrangler.jsonc) :
--   insert into private.secours_conf(adresse, cle_publique, projet) values ('https://<appli>', '<clé publiable>', 'https://<projet>.supabase.co');
--   select cron.schedule('secours', '*/2 * * * *', 'select private.secours_tick()');
