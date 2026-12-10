-- Lot 10 : pointage des présences réelles, plans de séance, fiche adversaire (staff).

-- ===== Pointage =====
create table presences (
  event_id uuid not null references events(id) on delete cascade,
  member_id uuid not null references members(id) on delete cascade,
  present boolean not null,
  primary key (event_id, member_id)
);
create index presences_member on presences(member_id);
create or replace function private.check_meme_equipe() returns trigger
language plpgsql security definer set search_path = public, private as $$
begin
  if private.member_team(new.member_id) is distinct from private.event_team(new.event_id) then raise exception 'membre_hors_equipe'; end if;
  return new;
end $$;
create trigger presences_equipe before insert or update on presences for each row execute function private.check_meme_equipe();
alter table presences enable row level security;
create policy presences_read on presences for select using (private.my_role(private.event_team(event_id)) is not null);
create policy presences_coach on presences for all
  using (private.my_role(private.event_team(event_id)) = 'coach') with check (private.my_role(private.event_team(event_id)) = 'coach');
revoke all on presences from anon, authenticated;
grant select, insert, update, delete on presences to authenticated;

-- ===== Plans de séance =====
create table exercices (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references teams(id) on delete cascade,
  titre text not null check (length(trim(titre)) between 1 and 60),
  categorie text not null check (categorie in ('echauffement', 'technique', 'tactique', 'physique', 'jeu', 'retour_calme')),
  duree_min int not null default 10 check (duree_min between 1 and 120),
  description text check (length(description) <= 1500),
  materiel text check (length(materiel) <= 200),
  created_at timestamptz not null default now()
);
create index exercices_team on exercices(team_id);
create table seance_exercices (
  event_id uuid not null references events(id) on delete cascade,
  exercice_id uuid not null references exercices(id) on delete cascade,
  ordre int not null default 0,
  primary key (event_id, exercice_id)
);
create index seance_exercices_exercice on seance_exercices(exercice_id);
alter table exercices enable row level security;
alter table seance_exercices enable row level security;
create policy exercices_read on exercices for select using (private.my_role(team_id) is not null);
create policy exercices_coach on exercices for all using (private.my_role(team_id) = 'coach') with check (private.my_role(team_id) = 'coach');
create policy seance_read on seance_exercices for select using (private.my_role(private.event_team(event_id)) is not null);
create policy seance_coach on seance_exercices for all
  using (private.my_role(private.event_team(event_id)) = 'coach') with check (private.my_role(private.event_team(event_id)) = 'coach');
revoke all on exercices, seance_exercices from anon, authenticated;
grant select, insert, update, delete on exercices, seance_exercices to authenticated;

-- ===== Fiche adversaire =====
create table adversaires_notes (
  team_id uuid not null references teams(id) on delete cascade,
  adversaire text not null check (length(adversaire) between 1 and 80),
  notes text check (length(notes) <= 4000),
  updated_at timestamptz not null default now(),
  primary key (team_id, adversaire)
);
alter table adversaires_notes enable row level security;
create policy adversaires_staff on adversaires_notes for all using (private.my_role(team_id) = 'coach') with check (private.my_role(team_id) = 'coach');
revoke all on adversaires_notes from anon, authenticated;
grant select, insert, update, delete on adversaires_notes to authenticated;
