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
-- Tests lot 1 : heure de fin, absences longues, relance des non-réponses, jeton d'agenda.
insert into auth.users(id,email) values
 ('00000000-0000-0000-0000-0000000000c7','c7@t'),('00000000-0000-0000-0000-0000000000a7','a7@t'),
 ('00000000-0000-0000-0000-0000000000b7','b7@t'),('00000000-0000-0000-0000-0000000000e7','e7@t');
insert into teams(id,name) values ('10000000-0000-0000-0000-000000000007','Équipe 7'),('10000000-0000-0000-0000-000000000077','Autre');
insert into members(id,team_id,user_id,role,display_name) values
 ('50000000-0000-0000-0000-0000000000c7','10000000-0000-0000-0000-000000000007','00000000-0000-0000-0000-0000000000c7','coach','Coach'),
 ('50000000-0000-0000-0000-0000000000a7','10000000-0000-0000-0000-000000000007','00000000-0000-0000-0000-0000000000a7','joueuse','Léa'),
 ('50000000-0000-0000-0000-0000000000b7','10000000-0000-0000-0000-000000000007','00000000-0000-0000-0000-0000000000b7','joueuse','Zoé'),
 ('50000000-0000-0000-0000-0000000000e7','10000000-0000-0000-0000-000000000077','00000000-0000-0000-0000-0000000000e7','joueuse','Ext');
insert into events(id,team_id,kind,starts_at) values
 ('60000000-0000-0000-0000-000000000071','10000000-0000-0000-0000-000000000007','entrainement',now()+interval '3 days'),
 ('60000000-0000-0000-0000-000000000072','10000000-0000-0000-0000-000000000007','entrainement',now()+interval '20 days');

-- 1. heure de fin : doit être après le début
select pg_temp.fails($$update events set ends_at = starts_at - interval '1 hour' where id='60000000-0000-0000-0000-000000000071'$$, '23514', 'fin avant le début refusée');
update events set ends_at = starts_at + interval '90 minutes' where id='60000000-0000-0000-0000-000000000071';
select pg_temp.check((select ends_at - starts_at from events where id='60000000-0000-0000-0000-000000000071') = interval '90 minutes', 'heure de fin enregistrée');

-- 2. une joueuse déclare une blessure : ses convocations de la période passent en absente
insert into convocations(event_id,member_id,status) values
 ('60000000-0000-0000-0000-000000000071','50000000-0000-0000-0000-0000000000a7','presente'),
 ('60000000-0000-0000-0000-000000000072','50000000-0000-0000-0000-0000000000a7','en_attente');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a7');
insert into absences(team_id,member_id,starts_on,ends_on,motif) values
 ('10000000-0000-0000-0000-000000000007','50000000-0000-0000-0000-0000000000a7',current_date,current_date+7,'blessure');
select pg_temp.as_admin();
select pg_temp.check((select status from convocations where event_id='60000000-0000-0000-0000-000000000071' and member_id='50000000-0000-0000-0000-0000000000a7')='absente', 'convocation dans la période → absente');
select pg_temp.check((select status from convocations where event_id='60000000-0000-0000-0000-000000000072' and member_id='50000000-0000-0000-0000-0000000000a7')='en_attente', 'hors période : inchangée');

-- 3. une convocation créée pendant l'absence arrive déjà en absente
insert into events(id,team_id,kind,starts_at) values ('60000000-0000-0000-0000-000000000073','10000000-0000-0000-0000-000000000007','match',now()+interval '5 days');
insert into convocations(event_id,member_id) values ('60000000-0000-0000-0000-000000000073','50000000-0000-0000-0000-0000000000a7'),('60000000-0000-0000-0000-000000000073','50000000-0000-0000-0000-0000000000b7');
select pg_temp.check((select status from convocations where event_id='60000000-0000-0000-0000-000000000073' and member_id='50000000-0000-0000-0000-0000000000a7')='absente', 'nouvelle convocation pendant l''absence → absente');
select pg_temp.check((select status from convocations where event_id='60000000-0000-0000-0000-000000000073' and member_id='50000000-0000-0000-0000-0000000000b7')='en_attente', 'les autres ne sont pas touchées');

-- 4. droits sur les absences
select pg_temp.as_user('00000000-0000-0000-0000-0000000000b7');
select pg_temp.check((select count(*) from absences)=0, 'une autre joueuse ne voit pas l''absence');
select pg_temp.fails($$insert into absences(team_id,member_id,starts_on,ends_on,motif) values ('10000000-0000-0000-0000-000000000007','50000000-0000-0000-0000-0000000000a7',current_date,current_date,'autre')$$, '42501', 'déclarer pour une autre refusé');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000c7');
select pg_temp.check((select count(*) from absences)=1, 'le coach voit les absences');
select pg_temp.fails($$insert into absences(team_id,member_id,starts_on,ends_on,motif) values ('10000000-0000-0000-0000-000000000007','50000000-0000-0000-0000-0000000000a7',current_date,current_date-1,'autre')$$, '23514', 'fin avant début refusée');

-- 5. relance des non-réponses : coach seulement, notifie seulement celles en attente
select pg_temp.as_admin(); delete from notif_outbox;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000c7');
select pg_temp.check(relancer_non_reponses('60000000-0000-0000-0000-000000000073') = 1, 'une relance (Zoé)');
select pg_temp.as_admin();
select pg_temp.check((select count(*) from notif_outbox where user_id='00000000-0000-0000-0000-0000000000b7')=1, 'Zoé notifiée');
select pg_temp.check((select count(*) from notif_outbox where user_id='00000000-0000-0000-0000-0000000000a7')=0, 'Léa (absente) non notifiée');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000b7');
select pg_temp.fails($$select relancer_non_reponses('60000000-0000-0000-0000-000000000073')$$, 'reserve_au_coach', 'joueuse ne relance pas');

-- 6. jeton d'agenda personnel : stable, et l'agenda ne montre que son équipe
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a7');
select pg_temp.check(mon_jeton_agenda() = mon_jeton_agenda(), 'jeton stable');
select pg_temp.as_admin();
select pg_temp.check((select count(*) from private.agenda_ical((select token from ical_tokens where member_id='50000000-0000-0000-0000-0000000000a7')))=3, 'agenda : les 3 événements de l''équipe');
select pg_temp.check((select count(*) from private.agenda_ical(gen_random_uuid()))=0, 'jeton inconnu : rien');
select pg_temp.as_user(null);
select pg_temp.fails($$select * from private.agenda_ical(gen_random_uuid())$$, '42501', 'anonyme n''appelle pas la fonction interne');
