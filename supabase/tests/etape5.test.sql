-- Tests étape 5 : compo, tâches, vote de la joueuse du match.
create or replace function pg_temp.as_user(u uuid) returns void language plpgsql as $$
begin
  perform set_config('role', case when u is null then 'anon' else 'authenticated' end, false);
  perform set_config('request.jwt.claim.sub', coalesce(u::text, ''), false);
end $$;
create or replace function pg_temp.as_admin() returns void language plpgsql as $$
begin perform set_config('role', 'postgres', false); perform set_config('request.jwt.claim.sub', '', false); end $$;
create or replace function pg_temp.check(ok boolean, name text) returns void language plpgsql as $$
begin if ok is not true then raise exception 'ÉCHEC: %', name; end if; raise notice 'ok - %', name; end $$;

insert into auth.users(id,email) values
 ('00000000-0000-0000-0000-0000000000c5','c5@t'),('00000000-0000-0000-0000-0000000000a5','a5@t'),
 ('00000000-0000-0000-0000-0000000000b5','b5@t'),('00000000-0000-0000-0000-0000000000e5','e5@t');
insert into teams(id,name) values ('10000000-0000-0000-0000-000000000005','Équipe 5');
insert into members(id,team_id,user_id,role,display_name) values
 ('50000000-0000-0000-0000-0000000000c5','10000000-0000-0000-0000-000000000005','00000000-0000-0000-0000-0000000000c5','coach','Coach'),
 ('50000000-0000-0000-0000-0000000000a5','10000000-0000-0000-0000-000000000005','00000000-0000-0000-0000-0000000000a5','joueuse','Léa'),
 ('50000000-0000-0000-0000-0000000000b5','10000000-0000-0000-0000-000000000005','00000000-0000-0000-0000-0000000000b5','joueuse','Zoé'),
 ('50000000-0000-0000-0000-0000000000e5','10000000-0000-0000-0000-000000000005','00000000-0000-0000-0000-0000000000e5','joueuse','Inès');
insert into events(id,team_id,kind,opponent,is_home,starts_at,location,format) values
 ('60000000-0000-0000-0000-000000000005','10000000-0000-0000-0000-000000000005','match','Barlin',true,now() - interval '3 hours','Simencourt','a8');

-- 1. compo : le coach l'enregistre, une joueuse la lit sans la modifier
select pg_temp.as_user('00000000-0000-0000-0000-0000000000c5');
insert into compositions(event_id, formation, placements) values
 ('60000000-0000-0000-0000-000000000005', '1-3-3-1', '{"G":"50000000-0000-0000-0000-0000000000a5","ATT":"50000000-0000-0000-0000-0000000000b5"}');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a5');
select pg_temp.check((select formation from compositions)='1-3-3-1', 'joueuse lit la compo');
update compositions set formation='1-2-3-2';
select pg_temp.check((select formation from compositions)='1-3-3-1', 'joueuse ne modifie pas la compo');

-- 2. tâches : le coach crée et attribue ; une joueuse se porte volontaire sur une tâche libre, pas sur celle d'une autre
select pg_temp.as_user('00000000-0000-0000-0000-0000000000c5');
insert into event_tasks(id, event_id, label, member_id) values
 ('80000000-0000-0000-0000-000000000001','60000000-0000-0000-0000-000000000005','Maillots','50000000-0000-0000-0000-0000000000b5'),
 ('80000000-0000-0000-0000-000000000002','60000000-0000-0000-0000-000000000005','Goûter',null);
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a5');
select take_task('80000000-0000-0000-0000-000000000002');
select pg_temp.check((select member_id from event_tasks where label='Goûter')='50000000-0000-0000-0000-0000000000a5', 'volontaire pour une tâche libre');
do $$ begin
  begin perform take_task('80000000-0000-0000-0000-000000000001'); raise exception 'pas_d_erreur';
  exception when others then if sqlerrm <> 'tache_prise' then raise exception 'ÉCHEC: prendre la tâche d''une autre → %', sqlerrm; end if; end;
  raise notice 'ok - impossible de prendre la tâche d''une autre';
end $$;
do $$ begin
  begin insert into event_tasks(event_id, label) values ('60000000-0000-0000-0000-000000000005','x');
    raise exception 'ÉCHEC: une joueuse a créé une tâche';
  exception when insufficient_privilege then raise notice 'ok - joueuse ne crée pas de tâche'; end;
end $$;
select pg_temp.as_admin();
select pg_temp.check((select count(*) from notif_outbox where title like '🧺%' and user_id='00000000-0000-0000-0000-0000000000b5')=1, 'joueuse prévenue de sa tâche');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000c5');
select pg_temp.check((select member_id from task_counts('10000000-0000-0000-0000-000000000005') where member_id <> '50000000-0000-0000-0000-0000000000c5' order by n, member_id limit 1)='50000000-0000-0000-0000-0000000000e5', 'Inès (0 tâche) proposée en premier');

-- 3. vote : seulement match terminé, joueuses de la feuille, pas pour soi, un vote chacune, résultats après clôture
select pg_temp.as_admin();
insert into match_sheets(event_id, duree) values ('60000000-0000-0000-0000-000000000005', 80);
insert into match_lineup(event_id, member_id, titulaire) values
 ('60000000-0000-0000-0000-000000000005','50000000-0000-0000-0000-0000000000a5',true),
 ('60000000-0000-0000-0000-000000000005','50000000-0000-0000-0000-0000000000b5',true);
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a5');
do $$ begin
  begin perform voter('60000000-0000-0000-0000-000000000005','50000000-0000-0000-0000-0000000000b5'); raise exception 'pas_d_erreur';
  exception when others then if sqlerrm <> 'vote_ferme' then raise exception 'ÉCHEC: vote avant la fin → %', sqlerrm; end if; end;
  raise notice 'ok - vote fermé avant la fin du match';
end $$;
select pg_temp.as_admin();
update match_sheets set status='termine', ended_at=now() where event_id='60000000-0000-0000-0000-000000000005';
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a5');
do $$ begin
  begin perform voter('60000000-0000-0000-0000-000000000005','50000000-0000-0000-0000-0000000000a5'); raise exception 'pas_d_erreur';
  exception when others then if sqlerrm <> 'vote_pour_soi' then raise exception 'ÉCHEC: vote pour soi → %', sqlerrm; end if; end;
  begin perform voter('60000000-0000-0000-0000-000000000005','50000000-0000-0000-0000-0000000000e5'); raise exception 'pas_d_erreur';
  exception when others then if sqlerrm <> 'pas_sur_la_feuille' then raise exception 'ÉCHEC: vote pour une absente → %', sqlerrm; end if; end;
  raise notice 'ok - pas de vote pour soi ni pour une joueuse absente';
end $$;
select voter('60000000-0000-0000-0000-000000000005','50000000-0000-0000-0000-0000000000b5');
select voter('60000000-0000-0000-0000-000000000005','50000000-0000-0000-0000-0000000000b5');
select pg_temp.as_admin();
select pg_temp.check((select count(*) from match_votes)=1, 'un seul vote par joueuse (revote = changement)');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000e5');
do $$ begin
  begin perform voter('60000000-0000-0000-0000-000000000005','50000000-0000-0000-0000-0000000000b5'); raise exception 'pas_d_erreur';
  exception when others then if sqlerrm <> 'pas_votante' then raise exception 'ÉCHEC: absente qui vote → %', sqlerrm; end if; end;
  raise notice 'ok - une joueuse absente ne vote pas';
end $$;
select pg_temp.check((select count(*) from resultats_vote('60000000-0000-0000-0000-000000000005'))=0, 'résultats cachés pendant le vote');
select pg_temp.as_admin();
update match_sheets set ended_at = now() - interval '49 hours' where event_id='60000000-0000-0000-0000-000000000005';
select pg_temp.as_user('00000000-0000-0000-0000-0000000000e5');
select pg_temp.check((select display_name from resultats_vote('60000000-0000-0000-0000-000000000005') order by votes desc limit 1)='Zoé', 'joueuse du match publiée après 48 h');
select pg_temp.as_admin();
