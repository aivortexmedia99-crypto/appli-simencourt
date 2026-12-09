-- Poule C « FEMININES SENIORS A 8 » (District Artois 2026-2027).
-- Base : classement FFF publié au 9 décembre 2026 ; Simencourt y apparaît sous « SFFC ».
insert into competitions(id, team_id, name, poule, base_date)
values ('c0000000-0000-0000-0000-00000000000c', '5f000000-0000-0000-0000-000000000001', 'FEMININES SENIORS A 8', 'C', '2026-12-09');

insert into comp_teams(competition_id, name, is_us, forfait_general, initial_pts, initial_j, initial_g, initial_n, initial_p, initial_diff) values
 ('c0000000-0000-0000-0000-00000000000c', 'BONNIERES HOUVIN AS', false, false, 13, 5, 4, 1, 0, 13),
 ('c0000000-0000-0000-0000-00000000000c', 'HAILLICOURT ES',      false, false, 13, 6, 4, 1, 1, 7),
 ('c0000000-0000-0000-0000-00000000000c', 'SERVINS VERDREL FC',  false, false, 7, 5, 2, 1, 2, -1),
 ('c0000000-0000-0000-0000-00000000000c', 'HESDIGNEUL US',       false, false, 6, 4, 2, 0, 2, -4),
 ('c0000000-0000-0000-0000-00000000000c', 'BARLIN AS',           false, false, 3, 5, 1, 0, 4, -5),
 ('c0000000-0000-0000-0000-00000000000c', 'SFFC',                true,  false, 2, 4, 0, 2, 2, -5),
 ('c0000000-0000-0000-0000-00000000000c', 'VERDREL AEP',         false, false, 1, 4, 1, 1, 2, -2),
 ('c0000000-0000-0000-0000-00000000000c', 'HERSIN FC 3',         false, false, 0, 1, 0, 0, 1, -3),
 ('c0000000-0000-0000-0000-00000000000c', 'AUCHEL FC',           false, true,  0, 0, 0, 0, 0, 0);

-- Matchs à venir connus (heure de Paris).
insert into comp_matches(competition_id, journee, starts_at, home_id, away_id)
select 'c0000000-0000-0000-0000-00000000000c', v.j, (v.d || ' Europe/Paris')::timestamptz, h.id, a.id
from (values
  (11, '2026-12-13 10:00', 'VERDREL AEP', 'HERSIN FC 3'),
  (11, '2026-12-13 10:00', 'HAILLICOURT ES', 'SFFC'),
  (11, '2026-12-13 10:00', 'SERVINS VERDREL FC', 'BARLIN AS'),
  (8,  '2027-01-17 10:00', 'HAILLICOURT ES', 'HESDIGNEUL US'),
  (8,  '2027-01-17 10:00', 'VERDREL AEP', 'SERVINS VERDREL FC'),
  (8,  '2027-01-17 10:00', 'HERSIN FC 3', 'BONNIERES HOUVIN AS'),
  (8,  '2027-01-17 10:00', 'SFFC', 'BARLIN AS'),
  (3,  '2027-01-17 10:30', 'HERSIN FC 3', 'VERDREL AEP'),
  (9,  '2027-01-24 10:00', 'BONNIERES HOUVIN AS', 'SFFC'),
  (9,  '2027-01-24 10:00', 'HESDIGNEUL US', 'VERDREL AEP'),
  (9,  '2027-01-24 10:00', 'SERVINS VERDREL FC', 'HERSIN FC 3'),
  (12, '2027-01-31 10:00', 'BONNIERES HOUVIN AS', 'SERVINS VERDREL FC'),
  (12, '2027-01-31 10:00', 'BARLIN AS', 'HESDIGNEUL US'),
  (12, '2027-01-31 10:00', 'SFFC', 'VERDREL AEP'),
  (13, '2027-02-07 10:00', 'HAILLICOURT ES', 'BARLIN AS')
) v(j, d, home, away)
join comp_teams h on h.competition_id = 'c0000000-0000-0000-0000-00000000000c' and h.name = v.home
join comp_teams a on a.competition_id = 'c0000000-0000-0000-0000-00000000000c' and a.name = v.away;
