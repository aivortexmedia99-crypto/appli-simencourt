-- Lot 13 : un coach peut créer d'autres équipes du club (U15, U18…) et passer de l'une à l'autre.
create or replace function creer_equipe(p_nom text) returns uuid
language plpgsql security definer set search_path = public, private as $$
declare v_team uuid; v_nom text;
begin
  if auth.uid() is null or not exists (select 1 from members where user_id = auth.uid() and role = 'coach') then raise exception 'reserve_au_coach'; end if;
  if length(trim(coalesce(p_nom, ''))) not between 2 and 60 then raise exception 'nom_invalide'; end if;
  if (select count(*) from members where user_id = auth.uid()) >= 10 then raise exception 'trop_d_equipes'; end if;
  select display_name into v_nom from members where user_id = auth.uid() and role = 'coach' order by created_at limit 1;
  insert into teams(name) values (trim(p_nom)) returning id into v_team;
  insert into members(team_id, user_id, role, display_name) values (v_team, auth.uid(), 'coach', v_nom);
  return v_team;
end $$;
revoke execute on function creer_equipe(text) from public, anon;
grant execute on function creer_equipe(text) to authenticated;
