-- Tests étape 2 : classement de poule calculé (base de départ FFF + scores saisis).
create or replace function pg_temp.as_user(u uuid) returns void language plpgsql as $$
begin
  perform set_config('role', case when u is null then 'anon' else 'authenticated' end, false);
  perform set_config('request.jwt.claim.sub', coalesce(u::text, ''), false);
end $$;
create or replace function pg_temp.as_admin() returns void language plpgsql as $$
begin perform set_config('role', 'postgres', false); perform set_config('request.jwt.claim.sub', '', false); end $$;
create or replace function pg_temp.check(ok boolean, name text) returns void language plpgsql as $$
begin if ok is not true then raise exception 'ÉCHEC: %', name; end if; raise notice 'ok - %', name; end $$;

insert into auth.users(id,email) values ('00000000-0000-0000-0000-0000000000c2','c2@t'),('00000000-0000-0000-0000-0000000000a2','a2@t');
insert into teams(id,name) values ('10000000-0000-0000-0000-000000000002','Équipe test');
insert into members(team_id,user_id,role,display_name) values
 ('10000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-0000000000c2','coach','C'),
 ('10000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-0000000000a2','joueuse','A');
insert into competitions(id,team_id,name,poule) values ('30000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000002','FEMININES SENIORS A 8','C');
insert into comp_teams(id,competition_id,name,is_us,initial_pts,initial_j,initial_g,initial_n,initial_p,initial_diff) values
 ('40000000-0000-0000-0000-00000000000a','30000000-0000-0000-0000-000000000001','Alpha',false,6,2,2,0,0,4),
 ('40000000-0000-0000-0000-00000000000b','30000000-0000-0000-0000-000000000001','Nous',true,1,2,0,1,1,-1),
 ('40000000-0000-0000-0000-00000000000c','30000000-0000-0000-0000-000000000001','Gamma',false,1,2,0,1,1,-1),
 ('40000000-0000-0000-0000-00000000000d','30000000-0000-0000-0000-000000000001','Delta',false,0,0,0,0,0,0);
update comp_teams set forfait_general = true where name='Delta';

-- 1. classement de départ = base FFF, ordre points puis différence
select pg_temp.check((select string_agg(name, ',' order by rang) from classement('30000000-0000-0000-0000-000000000001'))='Alpha,Gamma,Nous,Delta'
  or (select string_agg(name, ',' order by rang) from classement('30000000-0000-0000-0000-000000000001'))='Alpha,Nous,Gamma,Delta', 'classement de départ trié');
select pg_temp.check((select pts from classement('30000000-0000-0000-0000-000000000001') where name='Alpha')=6, 'points de départ repris');

-- 2. un match joué : victoire 3 pts, défaite 0, J/G/P et diff mis à jour
insert into comp_matches(competition_id,journee,starts_at,home_id,away_id,home_score,away_score) values
 ('30000000-0000-0000-0000-000000000001',3,now()-interval '1 day','40000000-0000-0000-0000-00000000000b','40000000-0000-0000-0000-00000000000c',2,0);
select pg_temp.check((select pts from classement('30000000-0000-0000-0000-000000000001') where name='Nous')=4, 'victoire = +3 points');
select pg_temp.check((select j||'/'||g||'/'||n||'/'||p||'/'||diff from classement('30000000-0000-0000-0000-000000000001') where name='Nous')='3/1/1/1/1', 'J/G/N/P/diff mis à jour');
select pg_temp.check((select rang from classement('30000000-0000-0000-0000-000000000001') where name='Nous')=2, 'rang recalculé');

-- 3. nul = 1 point chacun ; match sans score ignoré
insert into comp_matches(competition_id,journee,starts_at,home_id,away_id,home_score,away_score) values
 ('30000000-0000-0000-0000-000000000001',4,now()-interval '1 hour','40000000-0000-0000-0000-00000000000a','40000000-0000-0000-0000-00000000000c',1,1),
 ('30000000-0000-0000-0000-000000000001',5,now()+interval '3 days','40000000-0000-0000-0000-00000000000a','40000000-0000-0000-0000-00000000000b',null,null);
select pg_temp.check((select pts from classement('30000000-0000-0000-0000-000000000001') where name='Alpha')=7, 'nul = +1 point');
select pg_temp.check((select j from classement('30000000-0000-0000-0000-000000000001') where name='Alpha')=3, 'match à venir non compté');

-- 4. forfait : perdant -1 point, score 3-0 pour l'autre
insert into comp_matches(competition_id,journee,starts_at,home_id,away_id,home_score,away_score,forfait) values
 ('30000000-0000-0000-0000-000000000001',6,now()-interval '2 hours','40000000-0000-0000-0000-00000000000c','40000000-0000-0000-0000-00000000000a',0,3,'home');
select pg_temp.check((select pts from classement('30000000-0000-0000-0000-000000000001') where name='Gamma')=1, 'forfait = -1 point (2-1)');
select pg_temp.check((select pts from classement('30000000-0000-0000-0000-000000000001') where name='Alpha')=10, 'victoire par forfait = +3');

-- 5. équipe en forfait général toujours dernière
select pg_temp.check((select name from classement('30000000-0000-0000-0000-000000000001') order by rang desc limit 1)='Delta', 'forfait général en dernier');

-- 6. droits : joueuse lit, ne saisit pas ; coach saisit
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a2');
select pg_temp.check((select count(*) from classement('30000000-0000-0000-0000-000000000001'))=4, 'joueuse voit le classement');
update comp_matches set home_score=9 where journee=3;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000c2');
select pg_temp.check((select home_score from comp_matches where journee=3)=2, 'joueuse ne modifie pas un score');
update comp_matches set home_score=1, away_score=1 where journee=5;
select pg_temp.check((select home_score from comp_matches where journee=5)=1, 'coach saisit un score');
select pg_temp.as_user('00000000-0000-0000-0000-00000000000e');
select pg_temp.check((select count(*) from classement('30000000-0000-0000-0000-000000000001'))=0, 'étranger ne voit pas le classement');
select pg_temp.as_admin();

-- 7. base FFF datée : un match joué avant la base est déjà compté dedans, on ne le recompte pas
select pg_temp.as_admin();
update competitions set base_date = (now() - interval '10 days')::date where id='30000000-0000-0000-0000-000000000001';
select pg_temp.check((select pts from classement('30000000-0000-0000-0000-000000000001') where name='Delta')=0, 'avant : Delta 0 pt');
insert into comp_matches(competition_id,journee,starts_at,home_id,away_id,home_score,away_score) values
 ('30000000-0000-0000-0000-000000000001',1,now()-interval '30 days','40000000-0000-0000-0000-00000000000d','40000000-0000-0000-0000-00000000000c',5,0);
select pg_temp.check((select pts from classement('30000000-0000-0000-0000-000000000001') where name='Delta')=0, 'match antérieur à la base non recompté');
select pg_temp.check((select pts from classement('30000000-0000-0000-0000-000000000001') where name='Nous')=5, 'match postérieur à la base toujours compté');
-- un match reporté sans date mais avec score est compté
insert into comp_matches(competition_id,journee,starts_at,home_id,away_id,home_score,away_score) values
 ('30000000-0000-0000-0000-000000000001',9,null,'40000000-0000-0000-0000-00000000000d','40000000-0000-0000-0000-00000000000c',1,0);
select pg_temp.check((select pts from classement('30000000-0000-0000-0000-000000000001') where name='Delta')=3, 'match sans date mais joué compté');
