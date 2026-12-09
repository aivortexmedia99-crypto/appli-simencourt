-- Tests étape 6 : cotisations, covoiturage, sondages, fiches joueuses, photos.
create or replace function pg_temp.as_user(u uuid) returns void language plpgsql as $$
begin
  perform set_config('role', case when u is null then 'anon' else 'authenticated' end, false);
  perform set_config('request.jwt.claim.sub', coalesce(u::text, ''), false);
end $$;
create or replace function pg_temp.as_admin() returns void language plpgsql as $$
begin perform set_config('role', 'postgres', false); perform set_config('request.jwt.claim.sub', '', false); end $$;
create or replace function pg_temp.check(ok boolean, name text) returns void language plpgsql as $$
begin if ok is not true then raise exception 'ÉCHEC: %', name; end if; raise notice 'ok - %', name; end $$;
create or replace function pg_temp.fails(sql text, expected text, name text) returns void language plpgsql as $$
begin
  begin execute sql; raise exception 'pas_d_erreur';
  exception when others then
    if sqlerrm <> expected and sqlstate <> expected then raise exception 'ÉCHEC: % → % (%)', name, sqlerrm, sqlstate; end if;
  end;
  raise notice 'ok - %', name;
end $$;
-- Tests lot 3 : anniversaires, ressenti après match.
insert into auth.users(id,email) values ('00000000-0000-0000-0000-0000000000c9','c9@t'),('00000000-0000-0000-0000-0000000000a9','a9@t'),('00000000-0000-0000-0000-0000000000b9','b9@t');
insert into teams(id,name) values ('10000000-0000-0000-0000-000000000009','Équipe 9');
insert into members(id,team_id,user_id,role,display_name) values
 ('50000000-0000-0000-0000-0000000000c9','10000000-0000-0000-0000-000000000009','00000000-0000-0000-0000-0000000000c9','coach','Coach'),
 ('50000000-0000-0000-0000-0000000000a9','10000000-0000-0000-0000-000000000009','00000000-0000-0000-0000-0000000000a9','joueuse','Léa'),
 ('50000000-0000-0000-0000-0000000000b9','10000000-0000-0000-0000-000000000009','00000000-0000-0000-0000-0000000000b9','joueuse','Zoé');

-- 1. anniversaire : jour et mois seulement, valeurs contrôlées
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a9');
insert into player_profiles(member_id, birth_day, birth_month) values ('50000000-0000-0000-0000-0000000000a9',
  extract(day from (now() at time zone 'Europe/Paris'))::int, extract(month from (now() at time zone 'Europe/Paris'))::int);
select pg_temp.fails($$update player_profiles set birth_day = 32 where member_id='50000000-0000-0000-0000-0000000000a9'$$, '23514', 'jour impossible refusé');
select pg_temp.fails($$update player_profiles set birth_day = 30, birth_month = 2 where member_id='50000000-0000-0000-0000-0000000000a9'$$, '23514', '30 février refusé');

-- 2. le jour J, toute l'équipe sauf elle est prévenue (une seule fois)
select pg_temp.as_admin(); delete from notif_outbox;
select private.notifier_anniversaires();
select private.notifier_anniversaires();
select pg_temp.check((select count(*) from notif_outbox where title like '🎂%')=2, 'coach et Zoé prévenues, une fois');
select pg_temp.check((select count(*) from notif_outbox where user_id='00000000-0000-0000-0000-0000000000a9')=0, 'pas elle-même');

-- 3. ressenti après match : une réponse par joueuse, notes de 1 à 5
insert into events(id,team_id,kind,opponent,starts_at) values ('60000000-0000-0000-0000-000000000091','10000000-0000-0000-0000-000000000009','match','X',now()-interval '2 hours');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a9');
insert into match_feedback(event_id,member_id,forme,fatigue) values ('60000000-0000-0000-0000-000000000091','50000000-0000-0000-0000-0000000000a9',4,2);
select pg_temp.fails($$insert into match_feedback(event_id,member_id,forme,fatigue) values ('60000000-0000-0000-0000-000000000091','50000000-0000-0000-0000-0000000000b9',5,5)$$, '42501', 'pas de réponse au nom d''une autre');
select pg_temp.fails($$insert into match_feedback(event_id,member_id,forme,fatigue) values ('60000000-0000-0000-0000-000000000091','50000000-0000-0000-0000-0000000000a9',6,1)$$, '23514', 'note hors 1-5 refusée');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000b9');
insert into match_feedback(event_id,member_id,forme,fatigue) values ('60000000-0000-0000-0000-000000000091','50000000-0000-0000-0000-0000000000b9',2,4);
select pg_temp.check((select count(*) from match_feedback)=1, 'une joueuse ne voit que sa réponse');

-- 4. le coach voit tout
select pg_temp.as_user('00000000-0000-0000-0000-0000000000c9');
select pg_temp.check((select count(*) from match_feedback)=2, 'le coach voit les réponses');
select pg_temp.check((select avg(forme) from match_feedback)=3, 'moyenne de forme');
