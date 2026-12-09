-- Équipe de départ et lien d'invitation coach (jeton aléatoire, 1 utilisation, valable 14 jours).
insert into teams(id, name) values ('5f000000-0000-0000-0000-000000000001', 'Simencourt Féminin FC')
  on conflict do nothing;
insert into invites(team_id, role, max_uses) values ('5f000000-0000-0000-0000-000000000001', 'coach', 1);
-- Ton lien coach : https://<ton-site>/rejoindre/<token ci-dessous>
select token as lien_coach from invites where role = 'coach' order by expires_at desc limit 1;
