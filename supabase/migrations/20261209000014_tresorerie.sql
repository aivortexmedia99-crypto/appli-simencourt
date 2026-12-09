-- Lot 4 : trésorerie du club (recettes et dépenses hors cotisations), réservée aux coachs / dirigeants.
create table finances (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references teams(id) on delete cascade,
  jour date not null default current_date,
  libelle text not null check (length(trim(libelle)) between 1 and 80),
  categorie text not null check (categorie in ('buvette', 'tournoi', 'equipement', 'arbitrage', 'licences', 'deplacement', 'subvention', 'sponsor', 'autre')),
  sens text not null check (sens in ('recette', 'depense')),
  montant_cents int not null check (montant_cents between 1 and 10000000),
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now()
);
create index finances_team on finances(team_id, jour);
alter table finances enable row level security;
create policy finances_coach on finances for all
  using (private.my_role(team_id) = 'coach') with check (private.my_role(team_id) = 'coach');
revoke all on finances from anon, authenticated;
grant select, insert, update, delete on finances to authenticated;
