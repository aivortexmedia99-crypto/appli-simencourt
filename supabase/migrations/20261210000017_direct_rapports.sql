-- Lot 7 : score en direct sur la page supporters (prénoms des buteuses seulement), rapport du coach.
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
                 select opponent, is_home, starts_at, location from events
                 where team_id = v_team.id and kind = 'match' and starts_at > now() - interval '3 hours'
                 order by starts_at limit 6) x), '[]'::jsonb),
    'resultats', coalesce((select jsonb_agg(r order by r.starts_at desc) from (
                 select cm.starts_at, h.name as home, a.name as away, cm.home_score, cm.away_score
                 from comp_matches cm join comp_teams h on h.id = cm.home_id join comp_teams a on a.id = cm.away_id
                 where cm.competition_id = v_comp and cm.home_score is not null and (h.is_us or a.is_us)
                 order by cm.starts_at desc nulls last limit 10) r), '[]'::jsonb),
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

create table match_rapports (
  event_id uuid primary key references events(id) on delete cascade,
  points_forts text check (length(points_forts) <= 1000),
  a_travailler text check (length(a_travailler) <= 1000),
  notes text check (length(notes) <= 3000),
  updated_at timestamptz not null default now()
);
alter table match_rapports enable row level security;
create policy rapports_staff on match_rapports for all
  using (private.my_role(private.event_team(event_id)) = 'coach') with check (private.my_role(private.event_team(event_id)) = 'coach');
revoke all on match_rapports from anon, authenticated;
grant select, insert, update, delete on match_rapports to authenticated;
