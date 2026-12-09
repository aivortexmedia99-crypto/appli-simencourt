-- Équipe de départ et lien d'invitation coach (valable 14 jours, 1 utilisation).
insert into teams(id, name) values ('5f000000-0000-0000-0000-000000000001', 'Simencourt Féminin FC')
  on conflict do nothing;
insert into invites(token, team_id, role, max_uses) values ('coach-simencourt', '5f000000-0000-0000-0000-000000000001', 'coach', 1)
  on conflict do nothing;
