-- Étape 5 : compo sur terrain, tâches par événement, vote de la joueuse du match.

create table compositions (
  event_id uuid primary key references events(id) on delete cascade,
  formation text not null check (formation ~ '^[0-9](-[0-9]){2,4}$'),
  placements jsonb not null default '{}' check (jsonb_typeof(placements) = 'object' and length(placements::text) <= 4000),
  updated_at timestamptz not null default now()
);
alter table compositions enable row level security;
create policy compo_read on compositions for select using (private.my_role(private.event_team(event_id)) is not null);
create policy compo_coach on compositions for all
  using (private.my_role(private.event_team(event_id)) = 'coach') with check (private.my_role(private.event_team(event_id)) = 'coach');
revoke all on compositions from anon, authenticated;
grant select, insert, update, delete on compositions to authenticated;

create table event_tasks (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events(id) on delete cascade,
  label text not null check (length(trim(label)) between 1 and 60),
  member_id uuid references members(id) on delete set null,
  done boolean not null default false,
  created_at timestamptz not null default now()
);
create index event_tasks_event on event_tasks(event_id);
create index event_tasks_member on event_tasks(member_id);
alter table event_tasks enable row level security;
create policy tasks_read on event_tasks for select using (private.my_role(private.event_team(event_id)) is not null);
create policy tasks_coach on event_tasks for all
  using (private.my_role(private.event_team(event_id)) = 'coach') with check (private.my_role(private.event_team(event_id)) = 'coach');
revoke all on event_tasks from anon, authenticated;
grant select, insert, update, delete on event_tasks to authenticated;

-- Se porter volontaire sur une tâche libre (ou la rendre si c'est la sienne).
create or replace function take_task(p_task uuid) returns void
language plpgsql security definer set search_path = public, private as $$
declare t event_tasks; v_me uuid;
begin
  select * into t from event_tasks where id = p_task for update;
  if not found then raise exception 'tache_introuvable'; end if;
  v_me := private.my_member_id(private.event_team(t.event_id));
  if v_me is null then raise exception 'non_autorise'; end if;
  if t.member_id is not null and t.member_id <> v_me then raise exception 'tache_prise'; end if;
  update event_tasks set member_id = case when t.member_id = v_me then null else v_me end where id = p_task;
end $$;

-- Nombre de tâches par membre sur la saison (pour une répartition équitable).
create or replace function task_counts(p_team uuid) returns table (member_id uuid, n int)
language sql stable security definer set search_path = public, private as $$
  select m.id, count(t.id)::int from members m
  left join event_tasks t on t.member_id = m.id
  where m.team_id = p_team and m.role in ('coach', 'joueuse', 'parent') and private.my_role(p_team) is not null
  group by m.id
$$;

create or replace function private.notify_task() returns trigger
language plpgsql security definer set search_path = public, private as $$
declare e events;
begin
  if new.member_id is not null and new.member_id is distinct from (case when tg_op = 'UPDATE' then old.member_id end)
     and new.member_id is distinct from private.my_member_id(private.event_team(new.event_id)) then
    select * into e from events where id = new.event_id;
    perform private.enqueue(array(select user_id from members where id = new.member_id), '🧺 Tâche : ' || new.label,
      'Pour ' || coalesce('le match vs ' || e.opponent, 'l''entraînement') || ' du ' || private.fmt_date(e.starts_at) || '.', '/evenement/' || e.id);
  end if;
  return null;
end $$;
create trigger event_tasks_notify after insert or update on event_tasks for each row execute function private.notify_task();

-- Vote de la joueuse du match : ouvert 48 h après la fin, réservé aux joueuses de la feuille et aux coachs.
alter table match_sheets add column ended_at timestamptz;
create or replace function private.set_ended_at() returns trigger language plpgsql as $$
begin if new.status = 'termine' and old.status <> 'termine' and new.ended_at is null then new.ended_at := now(); end if; return new; end $$;
alter function private.set_ended_at() set search_path = public;
create trigger match_sheets_ended before update on match_sheets for each row execute function private.set_ended_at();

create table match_votes (
  event_id uuid not null references match_sheets(event_id) on delete cascade,
  voter_member_id uuid not null references members(id) on delete cascade,
  voted_member_id uuid not null references members(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (event_id, voter_member_id)
);
create index match_votes_voted on match_votes(voted_member_id);
alter table match_votes enable row level security;
revoke all on match_votes from anon, authenticated;  -- uniquement via voter() / resultats_vote()

create or replace function voter(p_event uuid, p_for uuid) returns void
language plpgsql security definer set search_path = public, private as $$
declare s match_sheets; v_me uuid; v_role member_role;
begin
  select * into s from match_sheets where event_id = p_event;
  if not found or s.status <> 'termine' or s.ended_at is null or now() > s.ended_at + interval '48 hours' then raise exception 'vote_ferme'; end if;
  v_me := private.my_member_id(private.event_team(p_event));
  v_role := private.my_role(private.event_team(p_event));
  if v_me is null or not (v_role = 'coach' or exists (select 1 from match_lineup where event_id = p_event and member_id = v_me)) then
    raise exception 'pas_votante';
  end if;
  if p_for = v_me then raise exception 'vote_pour_soi'; end if;
  if not exists (select 1 from match_lineup where event_id = p_event and member_id = p_for) then raise exception 'pas_sur_la_feuille'; end if;
  insert into match_votes(event_id, voter_member_id, voted_member_id) values (p_event, v_me, p_for)
  on conflict (event_id, voter_member_id) do update set voted_member_id = excluded.voted_member_id, created_at = now();
end $$;

-- Mon vote (pendant le vote) et nombre de votantes.
create or replace function mon_vote(p_event uuid) returns table (voted_member_id uuid, votantes int, ferme_le timestamptz)
language sql stable security definer set search_path = public, private as $$
  select (select voted_member_id from match_votes where event_id = p_event and voter_member_id = private.my_member_id(private.event_team(p_event))),
         (select count(*)::int from match_votes where event_id = p_event),
         (select ended_at + interval '48 hours' from match_sheets where event_id = p_event)
  where private.my_role(private.event_team(p_event)) is not null
$$;

-- Résultats publiés une fois le vote clos.
create or replace function resultats_vote(p_event uuid) returns table (member_id uuid, display_name text, votes int)
language sql stable security definer set search_path = public, private as $$
  select v.voted_member_id, m.display_name, count(*)::int from match_votes v join members m on m.id = v.voted_member_id
  join match_sheets s on s.event_id = v.event_id
  where v.event_id = p_event and private.my_role(private.event_team(p_event)) is not null and now() > s.ended_at + interval '48 hours'
  group by v.voted_member_id, m.display_name order by 3 desc, 2
$$;

revoke execute on function take_task(uuid), task_counts(uuid), voter(uuid, uuid), mon_vote(uuid), resultats_vote(uuid) from public, anon;
grant execute on function take_task(uuid), task_counts(uuid), voter(uuid, uuid), mon_vote(uuid), resultats_vote(uuid) to authenticated;
revoke execute on function private.notify_task(), private.set_ended_at() from public, anon, authenticated;
