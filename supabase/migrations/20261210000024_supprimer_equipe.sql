-- Supprimer une équipe qu'on a créée (U15, réserve…). L'équipe d'origine du club ne peut pas l'être.
alter table teams add column creee_par uuid references auth.users(id) on delete set null;
create index teams_creee_par on teams(creee_par);

create or replace function creer_equipe(p_nom text) returns uuid
language plpgsql security definer set search_path = public, private as $$
declare v_team uuid; v_nom text;
begin
  if auth.uid() is null or not exists (select 1 from members where user_id = auth.uid() and role = 'coach') then raise exception 'reserve_au_coach'; end if;
  if length(trim(coalesce(p_nom, ''))) not between 2 and 60 then raise exception 'nom_invalide'; end if;
  if (select count(*) from members where user_id = auth.uid()) >= 10 then raise exception 'trop_d_equipes'; end if;
  select display_name into v_nom from members where user_id = auth.uid() and role = 'coach' order by created_at limit 1;
  insert into teams(name, creee_par) values (trim(p_nom), auth.uid()) returning id into v_team;
  insert into members(team_id, user_id, role, display_name) values (v_team, auth.uid(), 'coach', v_nom);
  return v_team;
end $$;

-- Efface l'équipe et tout son contenu (joueuses, agenda, messages…), par cascade.
create or replace function supprimer_equipe(p_team uuid) returns void
language plpgsql security definer set search_path = public, private as $$
declare t teams;
begin
  select * into t from teams where id = p_team;
  if t is null or private.my_role(p_team) is distinct from 'coach' then raise exception 'reserve_au_coach'; end if;
  if t.creee_par is distinct from auth.uid() then raise exception 'pas_creee_par_vous'; end if;
  if (select count(*) from members where user_id = auth.uid()) < 2 then raise exception 'derniere_equipe'; end if;
  delete from teams where id = p_team;
end $$;
revoke execute on function supprimer_equipe(uuid) from public, anon;
grant execute on function supprimer_equipe(uuid) to authenticated;

-- Le garde « au moins un coach » ne s'applique pas quand c'est l'équipe entière qui est supprimée.
create or replace function members_garde_dernier_coach() returns trigger
language plpgsql security definer set search_path = public, private as $$
begin
  if old.role = 'coach'
     and (tg_op = 'DELETE' or new.role <> 'coach')
     and exists (select 1 from teams where id = old.team_id)
     and (select count(*) from members where team_id = old.team_id and role = 'coach') <= 1 then
    raise exception 'dernier_coach';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end $$;

-- Personne ne peut se déclarer après coup « créateur » d'une équipe (ce qui permettrait de la supprimer).
create or replace function private.garde_creee_par() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.creee_par is distinct from old.creee_par then raise exception 'createur_fixe'; end if;
  return new;
end $$;
create trigger teams_garde_creee_par before update on teams for each row execute function private.garde_creee_par();
