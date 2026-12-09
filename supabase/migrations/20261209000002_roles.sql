-- Gestion des rôles : une équipe garde toujours au moins un coach.
create or replace function members_garde_dernier_coach() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if old.role = 'coach'
     and (tg_op = 'DELETE' or new.role <> 'coach')
     and (select count(*) from members where team_id = old.team_id and role = 'coach') <= 1 then
    raise exception 'dernier_coach';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end $$;
create trigger members_garde_dernier_coach before update or delete on members
  for each row execute function members_garde_dernier_coach();
revoke execute on function members_garde_dernier_coach() from public, anon, authenticated;
