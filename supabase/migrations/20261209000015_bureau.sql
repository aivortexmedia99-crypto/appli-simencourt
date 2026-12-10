-- Lot 5 : fonctions du bureau (président, vice-président, trésorière), attribuées par le coach.
-- La trésorerie leur est réservée, quel que soit leur rôle dans l'équipe.
alter table members add column bureau text check (bureau in ('president', 'vice_president', 'tresoriere'));
create unique index members_bureau_unique on members(team_id, bureau) where bureau is not null;
grant select (bureau) on members to authenticated;

create or replace view members_public with (security_invoker = true) as
  select id, team_id, user_id, role, display_name, created_at, bureau
  from members
  where private.my_role(team_id) is not null;
revoke all on members_public from anon;
grant select on members_public to authenticated;

create or replace function private.est_bureau(p_team uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from members where team_id = p_team and user_id = auth.uid() and bureau is not null)
$$;
revoke execute on function private.est_bureau(uuid) from public, anon;
grant execute on function private.est_bureau(uuid) to authenticated;

drop policy finances_coach on finances;
create policy finances_bureau on finances for all
  using (private.est_bureau(team_id)) with check (private.est_bureau(team_id));

-- Total des cotisations encaissées, pour le solde de la trésorerie.
create or replace function total_cotisations(p_team uuid) returns bigint
language plpgsql stable security definer set search_path = public as $$
begin
  if not private.est_bureau(p_team) then raise exception 'reserve_bureau'; end if;
  return (select coalesce(sum(montant_cents), 0) from payments where team_id = p_team);
end $$;
revoke execute on function total_cotisations(uuid) from public, anon;
grant execute on function total_cotisations(uuid) to authenticated;
