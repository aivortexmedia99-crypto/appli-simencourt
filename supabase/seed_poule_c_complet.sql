-- Poule C (Féminines seniors à 8, District Artois) : calendrier complet repris des pages FFF (captures du 9/12/2026).
-- Les matchs contre Auchel FC (forfait général) et les exempts ne sont pas repris.
-- Idempotent : n'ajoute que les matchs absents (même domicile, extérieur et date).
begin;
create temp table m(h text, a text, t timestamptz, hs int, as_ int) on commit drop;
insert into m values
 ('SFFC','SERVINS VERDREL FC','2026-09-13 10:00 Europe/Paris',2,2),
 ('VERDREL AEP','HAILLICOURT ES','2026-09-13 10:00 Europe/Paris',3,0),
 ('HAILLICOURT ES','HERSIN FC 3','2026-09-27 10:00 Europe/Paris',3,0),
 ('BONNIERES HOUVIN AS','BARLIN AS','2026-09-27 10:00 Europe/Paris',4,0),
 ('HESDIGNEUL US','SFFC','2026-09-27 11:00 Europe/Paris',2,1),
 ('SFFC','HAILLICOURT ES','2026-10-04 10:00 Europe/Paris',0,4),
 ('BARLIN AS','SERVINS VERDREL FC','2026-10-04 10:00 Europe/Paris',1,2),
 ('SERVINS VERDREL FC','BONNIERES HOUVIN AS','2026-10-11 10:00 Europe/Paris',2,3),
 ('HESDIGNEUL US','BARLIN AS','2026-10-11 10:00 Europe/Paris',4,3),
 ('VERDREL AEP','SFFC','2026-10-11 10:00 Europe/Paris',1,1),
 ('BARLIN AS','HAILLICOURT ES','2026-11-01 10:00 Europe/Paris',1,2),
 ('BONNIERES HOUVIN AS','HESDIGNEUL US','2026-11-01 10:00 Europe/Paris',6,1),
 ('VERDREL AEP','BARLIN AS','2026-11-08 10:00 Europe/Paris',4,6),
 ('HAILLICOURT ES','BONNIERES HOUVIN AS','2026-11-08 10:00 Europe/Paris',2,2),
 ('HESDIGNEUL US','SERVINS VERDREL FC','2026-11-08 11:00 Europe/Paris',0,1),
 ('BONNIERES HOUVIN AS','VERDREL AEP','2026-11-15 10:00 Europe/Paris',3,0),
 ('SERVINS VERDREL FC','HAILLICOURT ES','2026-11-15 11:00 Europe/Paris',0,2),
 -- non joués / reportés : date à refixer
 ('BARLIN AS','HERSIN FC 3',null,null,null),
 ('HERSIN FC 3','HAILLICOURT ES',null,null,null),
 ('SFFC','HESDIGNEUL US',null,null,null),
 ('BARLIN AS','BONNIERES HOUVIN AS',null,null,null),
 -- à venir
 ('HESDIGNEUL US','BONNIERES HOUVIN AS','2027-02-07 10:00 Europe/Paris',null,null),
 ('HERSIN FC 3','SFFC','2027-02-07 10:30 Europe/Paris',null,null),
 ('HESDIGNEUL US','HERSIN FC 3','2027-02-14 10:00 Europe/Paris',null,null),
 ('SFFC','HERSIN FC 3','2027-03-14 10:00 Europe/Paris',null,null),
 ('BARLIN AS','VERDREL AEP','2027-03-14 10:00 Europe/Paris',null,null),
 ('BONNIERES HOUVIN AS','HAILLICOURT ES','2027-03-14 10:00 Europe/Paris',null,null),
 ('SERVINS VERDREL FC','HESDIGNEUL US','2027-03-14 10:00 Europe/Paris',null,null),
 ('HAILLICOURT ES','SERVINS VERDREL FC','2027-03-21 10:00 Europe/Paris',null,null),
 ('VERDREL AEP','BONNIERES HOUVIN AS','2027-03-21 10:00 Europe/Paris',null,null),
 ('HERSIN FC 3','BARLIN AS','2027-03-21 10:30 Europe/Paris',null,null),
 ('HESDIGNEUL US','HAILLICOURT ES','2027-04-11 10:00 Europe/Paris',null,null),
 ('SERVINS VERDREL FC','VERDREL AEP','2027-04-11 10:00 Europe/Paris',null,null),
 ('BONNIERES HOUVIN AS','HERSIN FC 3','2027-04-11 10:00 Europe/Paris',null,null),
 ('BARLIN AS','SFFC','2027-04-11 10:00 Europe/Paris',null,null),
 ('SFFC','BONNIERES HOUVIN AS','2027-05-02 10:00 Europe/Paris',null,null),
 ('VERDREL AEP','HESDIGNEUL US','2027-05-02 10:00 Europe/Paris',null,null),
 ('HERSIN FC 3','SERVINS VERDREL FC','2027-05-02 10:30 Europe/Paris',null,null),
 ('SERVINS VERDREL FC','SFFC','2027-05-30 10:00 Europe/Paris',null,null),
 ('HAILLICOURT ES','VERDREL AEP','2027-05-30 10:00 Europe/Paris',null,null),
 ('HERSIN FC 3','HESDIGNEUL US','2027-05-30 10:30 Europe/Paris',null,null);

insert into comp_matches(competition_id, starts_at, home_id, away_id, home_score, away_score)
select c.id, m.t, h.id, a.id, m.hs, m.as_
from m cross join (select id from competitions where name = 'FEMININES SENIORS A 8' and poule = 'C') c
join comp_teams h on h.competition_id = c.id and h.name = m.h
join comp_teams a on a.competition_id = c.id and a.name = m.a
where not exists (select 1 from comp_matches x where x.competition_id = c.id and x.home_id = h.id and x.away_id = a.id
                  and x.starts_at is not distinct from m.t);

-- Buts pour / contre de la base FFF du 9/12 (classement détaillé).
update comp_teams t set initial_bp = v.bp, initial_bc = v.bc
from (values ('BONNIERES HOUVIN AS',18,5),('HAILLICOURT ES',13,6),('SERVINS VERDREL FC',7,8),('HESDIGNEUL US',7,11),
             ('BARLIN AS',11,16),('SFFC',4,9),('VERDREL AEP',8,10),('HERSIN FC 3',0,3),('AUCHEL FC',0,0)) v(name,bp,bc)
where t.name = v.name;

-- Nos matchs à venir dans l'agenda de l'équipe, reliés au match de poule.
with ours as (
  select cm.id, cm.starts_at, h.is_us as home, case when h.is_us then a.name else h.name end as adv
  from comp_matches cm join comp_teams h on h.id = cm.home_id join comp_teams a on a.id = cm.away_id
  where (h.is_us or a.is_us) and cm.event_id is null and cm.starts_at > now()
), noms(adv, joli) as (values ('HERSIN FC 3','Hersin FC 3'),('BARLIN AS','Barlin AS'),('BONNIERES HOUVIN AS','Bonnières Houvin AS'),
  ('SERVINS VERDREL FC','Servins Verdrel FC'),('VERDREL AEP','Verdrel AEP'),('HAILLICOURT ES','Haillicourt ES'),('HESDIGNEUL US','Hesdigneul US')),
ins as (
  insert into events(team_id, kind, competition, opponent, is_home, meet_at, starts_at, location, format)
  select (select team_id from competitions where poule = 'C' limit 1), 'match', 'championnat', n.joli, o.home,
         o.starts_at - interval '1 hour', o.starts_at, case when o.home then 'Simencourt' else n.joli end, 'a8'
  from ours o join noms n using (adv)
  returning id, starts_at, opponent
)
update comp_matches cm set event_id = ins.id
from ins, ours o, noms n
where cm.id = o.id and o.starts_at = ins.starts_at and n.adv = o.adv and n.joli = ins.opponent;
commit;
