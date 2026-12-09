-- Le classement ne recompte pas les matchs déjà inclus dans la base FFF (joués jusqu'à base_date).
-- Permet d'afficher tout l'historique des résultats de la poule sans fausser le classement.
create or replace function classement(p_competition uuid)
returns table (rang int, team_id uuid, name text, is_us boolean, forfait_general boolean,
               pts int, j int, g int, n int, p int, bp int, bc int, diff int)
language sql stable security invoker set search_path = public as $$
  with counted as (
    -- La base FFF inclut déjà tout ce qui s'est joué jusqu'à base_date : on n'ajoute que la suite.
    select m.* from comp_matches m join competitions c on c.id = m.competition_id
    where m.competition_id = p_competition and m.home_score is not null
      and (c.base_date is null or m.starts_at is null or (m.starts_at at time zone 'Europe/Paris')::date > c.base_date)
  ), played as (
    select home_id as tid, home_score as gf, away_score as ga, forfait = 'home' as ff from counted
    union all
    select away_id, away_score, home_score, forfait = 'away' from counted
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
