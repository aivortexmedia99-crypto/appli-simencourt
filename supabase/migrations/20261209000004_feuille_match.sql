-- Étape 3 : feuille de match en direct (coach/dirigeant ou arbitre du club).

create type sheet_status as enum ('avant', 'premiere', 'mi_temps', 'seconde', 'termine');
create type action_kind as enum ('but', 'jaune', 'rouge', 'changement');

create table match_sheets (
  event_id uuid primary key references events(id) on delete cascade,
  status sheet_status not null default 'avant',
  period_started_at timestamptz,
  duree int not null default 90 check (duree between 20 and 120),
  comp_match_id uuid references comp_matches(id) on delete set null,
  updated_at timestamptz not null default now()
);

create table match_lineup (
  event_id uuid not null references match_sheets(event_id) on delete cascade,
  member_id uuid not null references members(id) on delete cascade,
  titulaire boolean not null default true,
  primary key (event_id, member_id)
);

create table match_actions (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references match_sheets(event_id) on delete cascade,
  side text not null check (side in ('nous', 'adverse')),
  kind action_kind not null,
  minute int not null check (minute between 0 and 150),
  member_id uuid references members(id) on delete set null,
  assist_member_id uuid references members(id) on delete set null,
  member_out_id uuid references members(id) on delete set null,
  opp_number int check (opp_number between 0 and 99),
  opp_name text check (length(opp_name) <= 60),
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid()
);
create index match_actions_event on match_actions(event_id, created_at);
create index match_lineup_member on match_lineup(member_id);
create index match_sheets_comp on match_sheets(comp_match_id);

-- Peut tenir la feuille : coach/dirigeant ou arbitre de l'équipe.
create or replace function can_score(p_event uuid) returns boolean
language sql stable security definer set search_path = public as
$$ select coalesce(my_role(event_team(p_event)) in ('coach', 'arbitre'), false) $$;

alter table match_sheets enable row level security;
alter table match_lineup enable row level security;
alter table match_actions enable row level security;

create policy sheets_read on match_sheets for select using (my_role(event_team(event_id)) is not null);
create policy sheets_write on match_sheets for all using (can_score(event_id)) with check (can_score(event_id));
create policy lineup_read on match_lineup for select using (my_role(event_team(event_id)) is not null);
create policy lineup_write on match_lineup for all using (can_score(event_id)) with check (can_score(event_id));
create policy actions_read on match_actions for select using (my_role(event_team(event_id)) is not null);
create policy actions_write on match_actions for all using (can_score(event_id)) with check (can_score(event_id));

revoke all on match_sheets, match_lineup, match_actions from anon, authenticated;
grant select, insert, update, delete on match_sheets, match_lineup, match_actions to authenticated;

-- Coup de sifflet final : statut terminé et score reporté dans le match de championnat lié.
create or replace function terminer_match(p_event uuid) returns void
language plpgsql security definer set search_path = public as $$
declare v_cm comp_matches; v_nous int; v_adv int; v_us_home boolean;
begin
  if not can_score(p_event) then raise exception 'non_autorise'; end if;
  update match_sheets set status = 'termine', updated_at = now() where event_id = p_event;
  select count(*) filter (where side = 'nous'), count(*) filter (where side = 'adverse')
    into v_nous, v_adv from match_actions where event_id = p_event and kind = 'but';
  select cm.* into v_cm from comp_matches cm join match_sheets s on s.comp_match_id = cm.id where s.event_id = p_event;
  if found then
    select is_us into v_us_home from comp_teams where id = v_cm.home_id;
    update comp_matches set
      home_score = case when v_us_home then v_nous else v_adv end,
      away_score = case when v_us_home then v_adv else v_nous end,
      forfait = null, event_id = p_event
    where id = v_cm.id;
  end if;
end $$;

revoke execute on function can_score(uuid), terminer_match(uuid) from public, anon;
grant execute on function can_score(uuid), terminer_match(uuid) to authenticated;
