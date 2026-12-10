-- Lot 11 : accusés de lecture des annonces, récap du dimanche, match à fixer (sondage de dates).

-- ===== Accusés de lecture (annonces) =====
create or replace function lectures_annonce(p_message uuid) returns table (member_id uuid, display_name text, lu boolean)
language plpgsql stable security definer set search_path = public, private as $$
declare m messages;
begin
  select * into m from messages where id = p_message;
  if m is null or private.my_role(m.team_id) is distinct from 'coach' then raise exception 'reserve_au_coach'; end if;
  return query
    select x.id, x.display_name, coalesce(r.last_read_at >= m.created_at, false)
    from members x left join channel_reads r on r.member_id = x.id and r.channel = m.channel
    where x.team_id = m.team_id and x.id is distinct from m.author_member_id and x.user_id is not null
      and private.role_reads(x.role, m.channel)
    order by x.display_name;
end $$;

create or replace function relancer_lecture(p_message uuid) returns int
language plpgsql security definer set search_path = public, private as $$
declare m messages; v_users uuid[];
begin
  select * into m from messages where id = p_message;
  if m is null or private.my_role(m.team_id) is distinct from 'coach' then raise exception 'reserve_au_coach'; end if;
  select array_agg(x.user_id) into v_users from lectures_annonce(p_message) l join members x on x.id = l.member_id where not l.lu;
  perform private.enqueue(coalesce(v_users, '{}'), '📢 Annonce à lire', left(m.body, 150), '/messages/' || m.channel);
  return coalesce(array_length(v_users, 1), 0);
end $$;
revoke execute on function lectures_annonce(uuid), relancer_lecture(uuid) from public, anon;
grant execute on function lectures_annonce(uuid), relancer_lecture(uuid) to authenticated;

-- ===== Match à fixer : un sondage dont les options sont des dates =====
alter table polls add column opponent text check (length(opponent) <= 80),
  add column is_home boolean, add column competition text check (competition in ('championnat', 'coupe', 'amical')),
  add column dates timestamptz[], add column fixe_event uuid references events(id) on delete set null;
create index polls_fixe_event on polls(fixe_event);
alter table polls add constraint polls_dates_options check (dates is null or array_length(dates, 1) = array_length(options, 1));

create or replace function fixer_match(p_poll uuid, p_idx int) returns uuid
language plpgsql security definer set search_path = public, private as $$
declare p polls; v_event uuid;
begin
  select * into p from polls where id = p_poll;
  if p is null or private.my_role(p.team_id) is distinct from 'coach' then raise exception 'reserve_au_coach'; end if;
  if p.fixe_event is not null then raise exception 'deja_fixe'; end if;
  if p.dates is null or p_idx < 0 or p_idx >= array_length(p.dates, 1) then raise exception 'choix_invalide'; end if;
  insert into events(team_id, kind, competition, opponent, is_home, starts_at, location)
  values (p.team_id, 'match', coalesce(p.competition, 'amical'), p.opponent, p.is_home, p.dates[p_idx + 1], null)
  returning id into v_event;
  update polls set fixe_event = v_event, closes_at = now() where id = p_poll;
  return v_event;
end $$;
revoke execute on function fixer_match(uuid, int) from public, anon;
grant execute on function fixer_match(uuid, int) to authenticated;

-- ===== Récap du dimanche, 18h (heure de Paris) =====
alter table member_prefs drop constraint if exists member_prefs_muted_kinds_check;
alter table member_prefs add constraint member_prefs_muted_kinds_check
  check (muted_kinds <@ array['sondages', 'anniversaires', 'ressenti', 'coup_envoi', 'rappel_veille', 'taches', 'recap']);
create table recaps_envoyes (team_id uuid not null references teams(id) on delete cascade, semaine date not null, primary key (team_id, semaine));
alter table recaps_envoyes enable row level security;
revoke all on recaps_envoyes from anon, authenticated;

create or replace function private.recap_dimanche(p_now timestamptz default now()) returns int
language plpgsql security definer set search_path = public, private as $$
declare v_local timestamp := p_now at time zone 'Europe/Paris'; v_debut date; v_n int := 0; t record; x record; v_prog text; v_att int;
  v_jours text[] := array['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
begin
  if extract(dow from v_local) <> 0 or extract(hour from v_local) <> 18 then return 0; end if;
  v_debut := v_local::date + 1;
  for t in select distinct e.team_id from events e
           where (e.starts_at at time zone 'Europe/Paris')::date between v_debut and v_debut + 6
             and not exists (select 1 from recaps_envoyes r where r.team_id = e.team_id and r.semaine = v_debut) loop
    select string_agg(v_jours[extract(dow from e.starts_at at time zone 'Europe/Paris')::int + 1] || ' '
             || to_char(e.starts_at at time zone 'Europe/Paris', 'HH24"h"MI') || ' '
             || case when e.kind = 'match' then 'Match vs ' || coalesce(e.opponent, '?') else 'Entraînement' end, ' · ' order by e.starts_at)
      into v_prog from events e
      where e.team_id = t.team_id and (e.starts_at at time zone 'Europe/Paris')::date between v_debut and v_debut + 6;
    for x in select id, user_id from members where team_id = t.team_id and user_id is not null loop
      select count(*) into v_att from convocations c join events e on e.id = c.event_id
        where c.member_id = x.id and c.status = 'en_attente' and (e.starts_at at time zone 'Europe/Paris')::date between v_debut and v_debut + 6;
      perform private.enqueue(array[x.user_id], '🗓️ Ta semaine',
        v_prog || case when v_att > 0 then ' · ' || v_att || ' réponse' || case when v_att > 1 then 's' else '' end || ' à donner' else '' end,
        '/calendrier', 'recap');
    end loop;
    insert into recaps_envoyes(team_id, semaine) values (t.team_id, v_debut);
    v_n := v_n + 1;
  end loop;
  return v_n;
end $$;
revoke execute on function private.recap_dimanche(timestamptz) from public, anon, authenticated;
