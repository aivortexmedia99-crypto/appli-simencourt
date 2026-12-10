-- Lot 12 : pronostics (joueuses et supporters), défis d'équipe, temps forts vidéo, livre d'or.

-- ===== Pronostics =====
create table pronostics (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events(id) on delete cascade,
  member_id uuid references members(id) on delete cascade,
  pseudo text check (length(trim(pseudo)) between 2 and 30),
  nous int not null check (nous between 0 and 30),
  eux int not null check (eux between 0 and 30),
  created_at timestamptz not null default now(),
  check ((member_id is null) <> (pseudo is null))
);
create unique index pronostics_membre on pronostics(event_id, member_id) where member_id is not null;
create unique index pronostics_pseudo on pronostics(event_id, lower(pseudo)) where pseudo is not null;
create index pronostics_event on pronostics(event_id);
create index pronostics_member on pronostics(member_id);
alter table pronostics enable row level security;
create policy pronostics_read on pronostics for select using (private.my_role(private.event_team(event_id)) is not null);
revoke all on pronostics from anon, authenticated;
grant select on pronostics to authenticated;

create or replace function pronostiquer(p_event uuid, p_nous int, p_eux int) returns void
language plpgsql security definer set search_path = public, private as $$
declare e events; v_me uuid;
begin
  select * into e from events where id = p_event and kind = 'match';
  if e is null then raise exception 'introuvable'; end if;
  v_me := private.my_member_id(e.team_id);
  if v_me is null then raise exception 'non_autorise'; end if;
  if e.starts_at <= now() then raise exception 'pronos_fermes'; end if;
  insert into pronostics(event_id, member_id, nous, eux) values (p_event, v_me, p_nous, p_eux)
  on conflict (event_id, member_id) where member_id is not null do update set nous = excluded.nous, eux = excluded.eux, created_at = now();
end $$;

-- Supporters (sans compte) : prochain match de l'équipe, un prono par pseudo.
create or replace function pronostiquer_public(p_slug text, p_pseudo text, p_nous int, p_eux int) returns void
language plpgsql security definer set search_path = public, private as $$
declare v_team uuid; v_event uuid;
begin
  select id into v_team from teams where public_slug = p_slug and public_page;
  if v_team is null then raise exception 'page_introuvable'; end if;
  if length(trim(coalesce(p_pseudo, ''))) not between 2 and 30 then raise exception 'pseudo_invalide'; end if;
  select id into v_event from events where team_id = v_team and kind = 'match' and starts_at > now() order by starts_at limit 1;
  if v_event is null then raise exception 'pas_de_match'; end if;
  if (select count(*) from pronostics where event_id = v_event and pseudo is not null and created_at > now() - interval '1 hour') >= 60 then raise exception 'trop_de_demandes'; end if;
  if exists (select 1 from pronostics where event_id = v_event and lower(pseudo) = lower(trim(p_pseudo))) then raise exception 'deja_pronostique'; end if;
  insert into pronostics(event_id, pseudo, nous, eux) values (v_event, trim(p_pseudo), p_nous, p_eux);
end $$;

-- Classement : 3 points pour le score exact, 1 pour le bon résultat (matchs terminés sur la feuille de match).
create or replace function private.classement_pronos_team(p_team uuid) returns table (nom text, points int, exacts int, pronos int)
language sql stable security definer set search_path = public, private as $$
  with r as (
    select e.id, (select count(*) from match_actions a where a.event_id = e.id and a.kind = 'but' and a.side = 'nous')::int as n,
                 (select count(*) from match_actions a where a.event_id = e.id and a.kind = 'but' and a.side = 'adverse')::int as x
    from events e join match_sheets s on s.event_id = e.id where e.team_id = p_team and s.status = 'termine'),
  p as (
    select coalesce(split_part(m.display_name, ' ', 1), pr.pseudo) as nom,
      case when pr.nous = r.n and pr.eux = r.x then 3 when sign(pr.nous - pr.eux) = sign(r.n - r.x) then 1 else 0 end as pts,
      (pr.nous = r.n and pr.eux = r.x)::int as ex
    from pronostics pr join r on r.id = pr.event_id left join members m on m.id = pr.member_id)
  select nom, sum(pts)::int, sum(ex)::int, count(*)::int from p group by nom order by 2 desc, 3 desc, 1
$$;
create or replace function classement_pronos(p_slug text) returns table (nom text, points int, exacts int, pronos int)
language sql stable security definer set search_path = public, private as $$
  select * from private.classement_pronos_team((select id from teams where public_slug = p_slug and public_page))
$$;
create or replace function classement_pronos_equipe(p_team uuid) returns table (nom text, points int, exacts int, pronos int)
language sql stable security definer set search_path = public, private as $$
  select * from private.classement_pronos_team(p_team) where private.my_role(p_team) is not null
$$;

-- ===== Défis d'équipe =====
create table defis (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references teams(id) on delete cascade,
  titre text not null check (length(trim(titre)) between 1 and 60),
  type text not null check (type in ('buts', 'victoires', 'clean_sheets', 'manuel')),
  objectif int not null check (objectif between 1 and 1000),
  valeur int not null default 0 check (valeur between 0 and 1000),
  created_at timestamptz not null default now()
);
create index defis_team on defis(team_id);
alter table defis enable row level security;
create policy defis_read on defis for select using (private.my_role(team_id) is not null);
create policy defis_coach on defis for all using (private.my_role(team_id) = 'coach') with check (private.my_role(team_id) = 'coach');
revoke all on defis from anon, authenticated;
grant select, insert, update, delete on defis to authenticated;

-- ===== Temps forts vidéo =====
create table videos (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events(id) on delete cascade,
  titre text not null check (length(trim(titre)) between 1 and 80),
  url text not null check (url ~ '^https://[^\s]{4,}$' and length(url) <= 400),
  author_member_id uuid references members(id) on delete set null,
  created_at timestamptz not null default now()
);
create index videos_event on videos(event_id);
create index videos_author on videos(author_member_id);
create or replace function private.video_author() returns trigger
language plpgsql security definer set search_path = public, private as $$
begin new.author_member_id := private.my_member_id(private.event_team(new.event_id)); new.created_at := now(); return new; end $$;
create trigger videos_author before insert on videos for each row execute function private.video_author();
alter table videos enable row level security;
create policy videos_read on videos for select using (private.my_role(private.event_team(event_id)) is not null);
create policy videos_insert on videos for insert with check (private.my_role(private.event_team(event_id)) is not null);
create policy videos_delete on videos for delete
  using (author_member_id = private.my_member_id(private.event_team(event_id)) or private.my_role(private.event_team(event_id)) = 'coach');
revoke all on videos from anon, authenticated;
grant select, delete on videos to authenticated;
grant insert (event_id, titre, url) on videos to authenticated;

-- ===== Livre d'or =====
create table livre_or (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references teams(id) on delete cascade,
  pseudo text not null check (length(trim(pseudo)) between 2 and 30),
  message text not null check (length(trim(message)) between 2 and 400),
  valide boolean not null default false,
  created_at timestamptz not null default now()
);
create index livre_or_team on livre_or(team_id, created_at);
alter table livre_or enable row level security;
create policy livre_or_coach on livre_or for all using (private.my_role(team_id) = 'coach') with check (private.my_role(team_id) = 'coach');
revoke all on livre_or from anon, authenticated;
grant select, update, delete on livre_or to authenticated;

create or replace function laisser_message(p_slug text, p_pseudo text, p_message text) returns void
language plpgsql security definer set search_path = public, private as $$
declare v_team uuid;
begin
  select id into v_team from teams where public_slug = p_slug and public_page;
  if v_team is null then raise exception 'page_introuvable'; end if;
  if length(trim(coalesce(p_pseudo, ''))) not between 2 and 30 or length(trim(coalesce(p_message, ''))) not between 2 and 400 then raise exception 'message_invalide'; end if;
  if (select count(*) from livre_or where team_id = v_team and created_at > now() - interval '1 hour') >= 20 then raise exception 'trop_de_demandes'; end if;
  insert into livre_or(team_id, pseudo, message) values (v_team, trim(p_pseudo), trim(p_message));
  perform private.enqueue(array(select user_id from members where team_id = v_team and role = 'coach'),
    '💌 Livre d''or', trim(p_pseudo) || ' a laissé un message à valider.', '/livre-or');
end $$;

revoke execute on function pronostiquer(uuid, int, int), pronostiquer_public(text, text, int, int), classement_pronos(text), laisser_message(text, text, text) from public;
grant execute on function pronostiquer(uuid, int, int) to authenticated;
revoke execute on function classement_pronos_equipe(uuid) from public, anon;
grant execute on function classement_pronos_equipe(uuid) to authenticated;
revoke execute on function private.classement_pronos_team(uuid) from public, anon, authenticated;
grant execute on function pronostiquer_public(text, text, int, int), classement_pronos(text), laisser_message(text, text, text) to anon, authenticated;

-- ===== Page publique : vidéos, livre d'or, classement des pronostiqueurs =====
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
    'videos', coalesce((select jsonb_agg(v) from (
                 select vi.titre, vi.url, e.opponent, e.starts_at from videos vi join events e on e.id = vi.event_id
                 where e.team_id = v_team.id order by vi.created_at desc limit 6) v), '[]'::jsonb),
    'livre_or', coalesce((select jsonb_agg(l) from (
                 select pseudo, message, created_at from livre_or where team_id = v_team.id and valide order by created_at desc limit 20) l), '[]'::jsonb),
    'pronos', coalesce((select jsonb_agg(p) from (select nom, points, exacts from classement_pronos(p_slug) limit 10) p), '[]'::jsonb),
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
