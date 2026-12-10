-- Club 2 : parrainage. Une joueuse partage son lien vers « Viens essayer » ; la demande garde sa marraine.

alter table candidatures add column marraine_id uuid references members(id) on delete set null;

drop function postuler(text, text, text, text, text, text, boolean);
create or replace function postuler(p_slug text, p_prenom text, p_nom text, p_contact text, p_poste text, p_message text, p_consentement boolean, p_marraine uuid default null) returns void
language plpgsql security definer set search_path = public, private as $$
declare v_team uuid; v_contact text := trim(coalesce(p_contact, '')); v_marraine uuid;
begin
  if p_consentement is not true then raise exception 'consentement_requis'; end if;
  select id into v_team from teams where public_slug = p_slug and public_page;
  if v_team is null then raise exception 'page_introuvable'; end if;
  if v_contact !~ '^(\+?[0-9][0-9 .()-]{7,18}[0-9]|[^@\s]+@[^@\s]+\.[a-z]{2,})$' then raise exception 'contact_invalide'; end if;
  if (select count(*) from candidatures where team_id = v_team and created_at > now() - interval '1 hour') >= 10 then raise exception 'trop_de_demandes'; end if;
  select id into v_marraine from members where id = p_marraine and team_id = v_team and role in ('joueuse', 'coach');
  insert into candidatures(team_id, prenom, nom, contact, poste, message, marraine_id)
  values (v_team, trim(p_prenom), nullif(trim(p_nom), ''), v_contact, nullif(trim(p_poste), ''), nullif(trim(p_message), ''), v_marraine);
  perform private.enqueue(array(select user_id from members where team_id = v_team and role = 'coach'),
    '🙋 Nouvelle candidature', trim(p_prenom) || coalesce(' · ' || nullif(trim(p_poste), ''), '') || ' veut venir essayer.', '/recrutement');
  if v_marraine is not null then
    perform private.enqueue(array(select user_id from members where id = v_marraine),
      '🤝 Ton invitation a marché', trim(p_prenom) || ' veut venir essayer grâce à toi !', '/parrainage');
  end if;
end $$;
revoke execute on function postuler(text, text, text, text, text, text, boolean, uuid) from public;
grant execute on function postuler(text, text, text, text, text, text, boolean, uuid) to anon, authenticated;

-- Marraines de l'équipe : nombre de filleules accueillies (demande traitée par le coach). Aucun contact exposé.
create or replace function marraines(p_team uuid) returns table (member_id uuid, n bigint)
language sql stable security definer set search_path = public, private as $$
  select c.marraine_id, count(*) from candidatures c
  where c.team_id = p_team and c.traitee and c.marraine_id is not null and private.my_role(p_team) is not null
  group by c.marraine_id
$$;

create or replace function mon_parrainage(p_team uuid) returns table (accueillies bigint, en_attente bigint)
language sql stable security definer set search_path = public, private as $$
  select count(*) filter (where traitee), count(*) filter (where not traitee)
  from candidatures where team_id = p_team and marraine_id = private.my_member_id(p_team) and private.my_member_id(p_team) is not null
$$;
revoke execute on function marraines(uuid), mon_parrainage(uuid) from public, anon;
grant execute on function marraines(uuid), mon_parrainage(uuid) to authenticated;
