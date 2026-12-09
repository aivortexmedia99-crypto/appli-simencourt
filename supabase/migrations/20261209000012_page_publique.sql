-- Lot 2 : page publique des supporters (sans compte), ouverte ou fermée par le coach.
-- Ne montre que le calendrier des matchs, les résultats et le classement : aucun nom de membre.

alter table teams add column public_slug text unique check (public_slug ~ '^[a-z0-9][a-z0-9-]{2,40}$');
alter table teams add column public_page boolean not null default false;

create or replace function ouvrir_page_publique(p_team uuid, p_slug text) returns void
language plpgsql security definer set search_path = public, private as $$
begin
  if private.my_role(p_team) is distinct from 'coach' then raise exception 'reserve_au_coach'; end if;
  update teams set public_slug = p_slug, public_page = true where id = p_team;
end $$;

create or replace function fermer_page_publique(p_team uuid) returns void
language plpgsql security definer set search_path = public, private as $$
begin
  if private.my_role(p_team) is distinct from 'coach' then raise exception 'reserve_au_coach'; end if;
  update teams set public_page = false where id = p_team;
end $$;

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
    'poule', (select name || coalesce(' · Poule ' || poule, '') from competitions where id = v_comp)
  );
end $$;

revoke execute on function ouvrir_page_publique(uuid, text), fermer_page_publique(uuid) from public, anon;
grant execute on function ouvrir_page_publique(uuid, text), fermer_page_publique(uuid) to authenticated;
revoke execute on function page_publique(text) from public;
grant execute on function page_publique(text) to anon, authenticated;
