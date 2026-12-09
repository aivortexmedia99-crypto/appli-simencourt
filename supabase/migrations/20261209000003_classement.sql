-- Étape 2 : championnat, équipes de la poule, matchs et classement calculé.
-- Le classement part d'une base (classement FFF à une date) et y ajoute les scores saisis ensuite.

create table competitions (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references teams(id) on delete cascade,
  name text not null,
  poule text,
  fff_url text,
  base_date date,               -- date du classement FFF repris comme base
  created_at timestamptz not null default now()
);

create table comp_teams (
  id uuid primary key default gen_random_uuid(),
  competition_id uuid not null references competitions(id) on delete cascade,
  name text not null,
  is_us boolean not null default false,
  forfait_general boolean not null default false,
  initial_pts int not null default 0,
  initial_j int not null default 0,
  initial_g int not null default 0,
  initial_n int not null default 0,
  initial_p int not null default 0,
  initial_bp int not null default 0,
  initial_bc int not null default 0,
  initial_diff int not null default 0,
  unique (competition_id, name)
);

create table comp_matches (
  id uuid primary key default gen_random_uuid(),
  competition_id uuid not null references competitions(id) on delete cascade,
  journee int,
  starts_at timestamptz,
  home_id uuid not null references comp_teams(id) on delete cascade,
  away_id uuid not null references comp_teams(id) on delete cascade,
  home_score int check (home_score >= 0),
  away_score int check (away_score >= 0),
  forfait text check (forfait in ('home', 'away')),  -- équipe déclarée forfait
  event_id uuid references events(id) on delete set null,
  check (home_id <> away_id),
  check ((home_score is null) = (away_score is null))
);
create index comp_matches_comp on comp_matches(competition_id, starts_at);

create or replace function competition_team(p_comp uuid) returns uuid
language sql stable security definer set search_path = public as
$$ select team_id from competitions where id = p_comp $$;

alter table competitions enable row level security;
alter table comp_teams enable row level security;
alter table comp_matches enable row level security;

create policy competitions_read on competitions for select using (my_role(team_id) is not null);
create policy competitions_coach on competitions for all using (my_role(team_id) = 'coach') with check (my_role(team_id) = 'coach');
create policy comp_teams_read on comp_teams for select using (my_role(competition_team(competition_id)) is not null);
create policy comp_teams_coach on comp_teams for all
  using (my_role(competition_team(competition_id)) = 'coach') with check (my_role(competition_team(competition_id)) = 'coach');
create policy comp_matches_read on comp_matches for select using (my_role(competition_team(competition_id)) is not null);
create policy comp_matches_coach on comp_matches for all
  using (my_role(competition_team(competition_id)) = 'coach') with check (my_role(competition_team(competition_id)) = 'coach');

revoke all on competitions, comp_teams, comp_matches from anon, authenticated;
grant select, insert, update, delete on competitions, comp_teams, comp_matches to authenticated;
revoke execute on function competition_team(uuid) from public, anon;
grant execute on function competition_team(uuid) to authenticated;

-- Classement : victoire 3 pts, nul 1, défaite 0, défaite par forfait -1 (barème FFF).
-- Tri : forfait général en dernier, puis points, différence de buts, buts marqués, nom.
-- Fonction « invoker » : les droits (RLS) des tables s'appliquent, un non-membre n'obtient rien.
create or replace function classement(p_competition uuid)
returns table (rang int, team_id uuid, name text, is_us boolean, forfait_general boolean,
               pts int, j int, g int, n int, p int, bp int, bc int, diff int)
language sql stable security invoker set search_path = public as $$
  with played as (
    select home_id as tid, home_score as gf, away_score as ga, forfait = 'home' as ff from comp_matches
      where competition_id = p_competition and home_score is not null
    union all
    select away_id, away_score, home_score, forfait = 'away' from comp_matches
      where competition_id = p_competition and home_score is not null
  ), agg as (
    select t.id, t.name, t.is_us, t.forfait_general,
      t.initial_j + count(pl.tid)::int as j,
      t.initial_g + count(*) filter (where pl.gf > pl.ga)::int as g,
      t.initial_n + count(*) filter (where pl.gf = pl.ga)::int as n,
      t.initial_p + count(*) filter (where pl.gf < pl.ga)::int as p,
      t.initial_bp + coalesce(sum(pl.gf), 0)::int as bp,
      t.initial_bc + coalesce(sum(pl.ga), 0)::int as bc,
      t.initial_diff + coalesce(sum(pl.gf - pl.ga), 0)::int as diff,
      t.initial_pts + coalesce(sum(case when pl.gf > pl.ga then 3 when pl.gf = pl.ga then 1
                                         when coalesce(pl.ff, false) then -1 else 0 end), 0)::int as pts
    from comp_teams t left join played pl on pl.tid = t.id
    where t.competition_id = p_competition
    group by t.id
  )
  select (row_number() over (order by forfait_general, pts desc, diff desc, bp desc, name))::int,
         id, name, is_us, forfait_general, pts, j, g, n, p, bp, bc, diff
  from agg order by 1
$$;
revoke execute on function classement(uuid) from public, anon;
grant execute on function classement(uuid) to authenticated;
