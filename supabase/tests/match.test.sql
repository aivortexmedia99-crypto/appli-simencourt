-- Tests étape 3 : feuille de match (droits, fin de match → score du championnat).
create or replace function pg_temp.as_user(u uuid) returns void language plpgsql as $$
begin
  perform set_config('role', case when u is null then 'anon' else 'authenticated' end, false);
  perform set_config('request.jwt.claim.sub', coalesce(u::text, ''), false);
end $$;
create or replace function pg_temp.as_admin() returns void language plpgsql as $$
begin perform set_config('role', 'postgres', false); perform set_config('request.jwt.claim.sub', '', false); end $$;
create or replace function pg_temp.check(ok boolean, name text) returns void language plpgsql as $$
begin if ok is not true then raise exception 'ÉCHEC: %', name; end if; raise notice 'ok - %', name; end $$;

insert into auth.users(id,email) values ('00000000-0000-0000-0000-0000000000c3','c3@t'),('00000000-0000-0000-0000-0000000000a3','a3@t'),('00000000-0000-0000-0000-0000000000f3','arb@t');
insert into teams(id,name) values ('10000000-0000-0000-0000-000000000003','Équipe match');
insert into members(id,team_id,user_id,role,display_name) values
 ('50000000-0000-0000-0000-0000000000c3','10000000-0000-0000-0000-000000000003','00000000-0000-0000-0000-0000000000c3','coach','Coach'),
 ('50000000-0000-0000-0000-0000000000a3','10000000-0000-0000-0000-000000000003','00000000-0000-0000-0000-0000000000a3','joueuse','Léa'),
 ('50000000-0000-0000-0000-0000000000f3','10000000-0000-0000-0000-000000000003','00000000-0000-0000-0000-0000000000f3','arbitre','Arbitre');
insert into events(id,team_id,kind,opponent,is_home,starts_at,location) values
 ('60000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000003','match','Adv',false,now(),'X');
insert into competitions(id,team_id,name) values ('30000000-0000-0000-0000-000000000003','10000000-0000-0000-0000-000000000003','Champ');
insert into comp_teams(id,competition_id,name,is_us) values
 ('40000000-0000-0000-0000-0000000000a3','30000000-0000-0000-0000-000000000003','Adv',false),
 ('40000000-0000-0000-0000-0000000000b3','30000000-0000-0000-0000-000000000003','Nous',true);
insert into comp_matches(id,competition_id,home_id,away_id) values
 ('70000000-0000-0000-0000-000000000001','30000000-0000-0000-0000-000000000003','40000000-0000-0000-0000-0000000000a3','40000000-0000-0000-0000-0000000000b3');

-- 1. l'arbitre du club crée la feuille et saisit des actions
select pg_temp.as_user('00000000-0000-0000-0000-0000000000f3');
insert into match_sheets(event_id, duree, comp_match_id) values ('60000000-0000-0000-0000-000000000001', 80, '70000000-0000-0000-0000-000000000001');
insert into match_lineup(event_id, member_id, titulaire) values ('60000000-0000-0000-0000-000000000001','50000000-0000-0000-0000-0000000000a3',true);
update match_sheets set status='premiere', period_started_at=now() where event_id='60000000-0000-0000-0000-000000000001';
insert into match_actions(event_id, side, kind, minute, member_id) values
 ('60000000-0000-0000-0000-000000000001','nous','but',12,'50000000-0000-0000-0000-0000000000a3'),
 ('60000000-0000-0000-0000-000000000001','nous','but',30,'50000000-0000-0000-0000-0000000000a3'),
 ('60000000-0000-0000-0000-000000000001','adverse','but',50,null);
select pg_temp.check((select count(*) from match_actions)=3, 'arbitre saisit les actions');

-- 2. une joueuse lit mais n'écrit pas
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a3');
select pg_temp.check((select count(*) from match_actions)=3, 'joueuse suit le direct');
do $$ begin
  begin insert into match_actions(event_id, side, kind, minute) values ('60000000-0000-0000-0000-000000000001','nous','but',60);
    raise exception 'ÉCHEC: une joueuse a saisi une action';
  exception when insufficient_privilege then raise notice 'ok - joueuse ne saisit pas d''action'; end;
end $$;

-- 3. fin du match : score reporté dans le championnat, côté « nous » à l'extérieur
select pg_temp.as_user('00000000-0000-0000-0000-0000000000f3');
select terminer_match('60000000-0000-0000-0000-000000000001');
select pg_temp.as_admin();
select pg_temp.check((select status from match_sheets where event_id='60000000-0000-0000-0000-000000000001')='termine', 'feuille terminée');
select pg_temp.check((select home_score||'-'||away_score from comp_matches where id='70000000-0000-0000-0000-000000000001')='1-2', 'score reporté dans le classement (Adv 1 - 2 Nous)');

-- 4. une feuille d'une autre équipe est invisible
select pg_temp.as_user('00000000-0000-0000-0000-00000000000e');
select pg_temp.check((select count(*) from match_sheets)=0, 'étranger ne voit pas la feuille');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a3');
do $$ begin
  begin perform terminer_match('60000000-0000-0000-0000-000000000001'); raise exception 'pas_d_erreur';
  exception when others then if sqlerrm <> 'non_autorise' then raise exception 'ÉCHEC: joueuse termine le match → %', sqlerrm; end if; end;
  raise notice 'ok - joueuse ne peut pas terminer le match';
end $$;
select pg_temp.as_admin();
