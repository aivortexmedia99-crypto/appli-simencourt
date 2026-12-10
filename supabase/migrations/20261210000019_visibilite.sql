-- Lot 9 : sponsors, recrutement depuis la page publique, calendrier public complet.

-- ===== Sponsors (logos dans un espace public, un dossier par équipe) =====
create table sponsors (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references teams(id) on delete cascade,
  nom text not null check (length(trim(nom)) between 1 and 60),
  url text check (url ~ '^https://[^\s]{3,200}$'),
  logo_path text check (length(logo_path) <= 200),
  ordre int not null default 0,
  created_at timestamptz not null default now()
);
create index sponsors_team on sponsors(team_id);
alter table sponsors enable row level security;
create policy sponsors_read on sponsors for select using (private.my_role(team_id) is not null);
create policy sponsors_coach on sponsors for all using (private.my_role(team_id) = 'coach') with check (private.my_role(team_id) = 'coach');
revoke all on sponsors from anon, authenticated;
grant select, insert, update, delete on sponsors to authenticated;

insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
values ('sponsors', 'sponsors', true, 1048576, '{image/png,image/jpeg,image/webp}')
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
create policy sponsors_logo_insert on storage.objects for insert
  with check (bucket_id = 'sponsors' and private.my_role(private.path_team(name)) = 'coach');
create policy sponsors_logo_delete on storage.objects for delete
  using (bucket_id = 'sponsors' and private.my_role(private.path_team(name)) = 'coach');

-- ===== Recrutement : « Viens essayer » sur la page publique =====
create table candidatures (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references teams(id) on delete cascade,
  prenom text not null check (length(trim(prenom)) between 1 and 40),
  nom text check (length(nom) <= 40),
  contact text not null check (length(contact) <= 80),
  poste text check (length(poste) <= 40),
  message text check (length(message) <= 600),
  traitee boolean not null default false,
  created_at timestamptz not null default now()
);
create index candidatures_team on candidatures(team_id, created_at);
alter table candidatures enable row level security;
create policy candidatures_coach on candidatures for all using (private.my_role(team_id) = 'coach') with check (private.my_role(team_id) = 'coach');
revoke all on candidatures from anon, authenticated;
grant select, update, delete on candidatures to authenticated;

create or replace function postuler(p_slug text, p_prenom text, p_nom text, p_contact text, p_poste text, p_message text, p_consentement boolean) returns void
language plpgsql security definer set search_path = public, private as $$
declare v_team uuid; v_contact text := trim(coalesce(p_contact, ''));
begin
  if p_consentement is not true then raise exception 'consentement_requis'; end if;
  select id into v_team from teams where public_slug = p_slug and public_page;
  if v_team is null then raise exception 'page_introuvable'; end if;
  if v_contact !~ '^(\+?[0-9][0-9 .()-]{7,18}[0-9]|[^@\s]+@[^@\s]+\.[a-z]{2,})$' then raise exception 'contact_invalide'; end if;
  if (select count(*) from candidatures where team_id = v_team and created_at > now() - interval '1 hour') >= 10 then raise exception 'trop_de_demandes'; end if;
  insert into candidatures(team_id, prenom, nom, contact, poste, message)
  values (v_team, trim(p_prenom), nullif(trim(p_nom), ''), v_contact, nullif(trim(p_poste), ''), nullif(trim(p_message), ''));
  perform private.enqueue(array(select user_id from members where team_id = v_team and role = 'coach'),
    '🙋 Nouvelle candidature', trim(p_prenom) || coalesce(' · ' || nullif(trim(p_poste), ''), '') || ' veut venir essayer.', '/recrutement');
end $$;
revoke execute on function postuler(text, text, text, text, text, text, boolean) from public;
grant execute on function postuler(text, text, text, text, text, text, boolean) to anon, authenticated;

-- Données personnelles : effacées au bout de 6 mois (lancé chaque semaine).
create or replace function private.purger_candidatures() returns void
language sql security definer set search_path = public as $$ delete from candidatures where created_at < now() - interval '6 months' $$;
revoke execute on function private.purger_candidatures() from public, anon, authenticated;

-- ===== Page publique : calendrier complet et sponsors =====
create or replace function page_publique(p_slug text) returns jsonb
language plpgsql stable security definer set search_path = public, private as $$
declare v_team teams; v_comp uuid;
begin
  select * into v_team from teams where public_slug = p_slug and public_page;
  if v_team is null then return null; end if;
  select id into v_comp from competitions where team_id = v_team.id order by created_at desc limit 1;
  return jsonb_build_object(
    'equipe', v_team.name,
    'prochain', (select jsonb_build_object('opponent', opponent, 'is_home', is_home, 'starts_at', starts_at, 'location', location, 'competition', competition)
                 from events where team_id = v_team.id and kind = 'match' and starts_at > now() - interval '3 hours'
                 order by starts_at limit 1),
    'a_venir', coalesce((select jsonb_agg(x order by x.starts_at) from (
                 select opponent, is_home, starts_at, location, competition from events
                 where team_id = v_team.id and kind = 'match' and starts_at > now() - interval '3 hours'
                 order by starts_at limit 40) x), '[]'::jsonb),
    'sponsors', coalesce((select jsonb_agg(jsonb_build_object('nom', nom, 'url', url, 'logo_path', logo_path) order by ordre, nom)
                 from sponsors where team_id = v_team.id), '[]'::jsonb),
    'resultats', coalesce((select jsonb_agg(r order by r.starts_at desc) from (
                 select cm.starts_at, h.name as home, a.name as away, cm.home_score, cm.away_score
                 from comp_matches cm join comp_teams h on h.id = cm.home_id join comp_teams a on a.id = cm.away_id
                 where cm.competition_id = v_comp and cm.home_score is not null and (h.is_us or a.is_us)
                 order by cm.starts_at desc nulls last limit 40) r), '[]'::jsonb),
    'classement', coalesce((select jsonb_agg(jsonb_build_object('rang', c.rang, 'name', c.name, 'is_us', c.is_us, 'pts', c.pts, 'j', c.j, 'diff', c.diff) order by c.rang)
                 from classement(v_comp) c), '[]'::jsonb),
    'poule', (select name || coalesce(' · Poule ' || poule, '') from competitions where id = v_comp),
    'direct', (select jsonb_build_object(
                 'opponent', e.opponent, 'is_home', e.is_home, 'statut', s.status, 'period_started_at', s.period_started_at, 'duree', s.duree,
                 'nous', (select count(*) from match_actions a where a.event_id = e.id and a.kind = 'but' and a.side = 'nous'),
                 'adverse', (select count(*) from match_actions a where a.event_id = e.id and a.kind = 'but' and a.side = 'adverse'),
                 'buts', coalesce((select jsonb_agg(jsonb_build_object('minute', a.minute, 'nous', a.side = 'nous',
                                    'nom', case when a.side = 'nous' then split_part(m.display_name, ' ', 1) end) order by a.minute, a.created_at)
                                   from match_actions a left join members m on m.id = a.member_id
                                   where a.event_id = e.id and a.kind = 'but'), '[]'::jsonb))
               from match_sheets s join events e on e.id = s.event_id
               where e.team_id = v_team.id
                 and (s.status in ('premiere', 'mi_temps', 'seconde') or (s.status = 'termine' and s.updated_at > now() - interval '3 hours'))
               order by e.starts_at desc limit 1)
  );
end $$;
