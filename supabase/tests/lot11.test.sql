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
-- Tests lot 11 : accusés de lecture, récap du dimanche, match à fixer.
insert into auth.users(id,email) values ('00000000-0000-0000-0000-0000000011c0','c11@t'),('00000000-0000-0000-0000-0000000011a1','a11@t'),('00000000-0000-0000-0000-0000000011a2','b11@t');
insert into teams(id,name) values ('10000000-0000-0000-0000-0000000011aa','Équipe 11');
insert into members(id,team_id,user_id,role,display_name) values
 ('50000000-0000-0000-0000-0000000011c0','10000000-0000-0000-0000-0000000011aa','00000000-0000-0000-0000-0000000011c0','coach','Coach'),
 ('50000000-0000-0000-0000-0000000011a1','10000000-0000-0000-0000-0000000011aa','00000000-0000-0000-0000-0000000011a1','joueuse','Léa'),
 ('50000000-0000-0000-0000-0000000011a2','10000000-0000-0000-0000-0000000011aa','00000000-0000-0000-0000-0000000011a2','joueuse','Inès');

-- 1. Accusés de lecture.
select pg_temp.as_user('00000000-0000-0000-0000-0000000011c0');
insert into messages(team_id, channel, body) values ('10000000-0000-0000-0000-0000000011aa','annonces','Entraînement annulé');
select pg_temp.as_admin(); update messages set id = '60000000-0000-0000-0000-0000000011aa', created_at = now() - interval '1 minute' where body = 'Entraînement annulé';
select pg_temp.as_user('00000000-0000-0000-0000-0000000011a1');
select mark_read('10000000-0000-0000-0000-0000000011aa', 'annonces');
select pg_temp.fails($$select * from lectures_annonce('60000000-0000-0000-0000-0000000011aa')$$, 'reserve_au_coach', 'les joueuses ne voient pas les accusés');
select pg_temp.as_user('00000000-0000-0000-0000-0000000011c0');
select pg_temp.check((select string_agg(display_name || ':' || lu, ',' order by display_name) from lectures_annonce('60000000-0000-0000-0000-0000000011aa')) = 'Inès:false,Léa:true', 'qui a lu, qui n''a pas lu (sans l''auteur)');
select pg_temp.as_admin(); delete from notif_outbox;
select pg_temp.as_user('00000000-0000-0000-0000-0000000011c0');
select pg_temp.check(relancer_lecture('60000000-0000-0000-0000-0000000011aa') = 1, 'relance des non-lues');
select pg_temp.as_admin();
select pg_temp.check((select count(*) from notif_outbox where user_id = '00000000-0000-0000-0000-0000000011a2') = 1, 'Inès relancée');

-- 2. Match à fixer : sondage de dates puis création du match.
select pg_temp.as_user('00000000-0000-0000-0000-0000000011c0');
insert into polls(id, team_id, question, options, multiple, opponent, is_home, competition, dates) values
 ('70000000-0000-0000-0000-0000000011aa','10000000-0000-0000-0000-0000000011aa','Amical contre Duisans : quelle date ?', '{"sam. 9 janv. 15h","dim. 10 janv. 10h"}', true, 'Duisans US', true, 'amical',
  array['2027-01-09 14:00+00','2027-01-10 09:00+00']::timestamptz[]);
select pg_temp.as_user('00000000-0000-0000-0000-0000000011a1');
select vote_poll('70000000-0000-0000-0000-0000000011aa', '{1}');
select pg_temp.fails($$select fixer_match('70000000-0000-0000-0000-0000000011aa', 1)$$, 'reserve_au_coach', 'seul le coach fixe la date');
select pg_temp.as_user('00000000-0000-0000-0000-0000000011c0');
select pg_temp.fails($$select fixer_match('70000000-0000-0000-0000-0000000011aa', 5)$$, 'choix_invalide', 'option inconnue');
select fixer_match('70000000-0000-0000-0000-0000000011aa', 1);
select pg_temp.check((select count(*) from events where opponent = 'Duisans US' and kind = 'match' and starts_at = '2027-01-10 09:00+00' and competition = 'amical' and is_home) = 1, 'match créé à la date choisie');
select pg_temp.check((select closes_at is not null and fixe_event is not null from polls where id = '70000000-0000-0000-0000-0000000011aa'), 'sondage clos et relié au match');
select pg_temp.fails($$select fixer_match('70000000-0000-0000-0000-0000000011aa', 0)$$, 'deja_fixe', 'pas deux fois');

-- 3. Récap du dimanche à 18h (heure de Paris), une fois par semaine, coupable dans les réglages.
select pg_temp.as_admin(); delete from notif_outbox; delete from events where team_id = '10000000-0000-0000-0000-0000000011aa';
insert into events(id, team_id, kind, starts_at, location) values ('20000000-0000-0000-0000-0000000011a1','10000000-0000-0000-0000-0000000011aa','entrainement', timestamptz '2027-01-13 19:00 Europe/Paris', 'Stade');
insert into events(id, team_id, kind, competition, opponent, is_home, starts_at, location) values ('20000000-0000-0000-0000-0000000011a2','10000000-0000-0000-0000-0000000011aa','match','championnat','Barlin AS',false, timestamptz '2027-01-17 10:00 Europe/Paris', 'Barlin');
insert into convocations(event_id, member_id) values ('20000000-0000-0000-0000-0000000011a2','50000000-0000-0000-0000-0000000011a1');
insert into member_prefs(member_id, muted_kinds) values ('50000000-0000-0000-0000-0000000011a2', '{recap}');
select pg_temp.check(private.recap_dimanche(timestamptz '2027-01-10 15:00 Europe/Paris') = 0, 'rien en dehors du dimanche 18h');
select private.recap_dimanche(timestamptz '2027-01-10 18:00 Europe/Paris');
select pg_temp.check(exists (select 1 from recaps_envoyes where team_id = '10000000-0000-0000-0000-0000000011aa'), 'récap de l''équipe envoyé');
select pg_temp.check((select body from notif_outbox where user_id = '00000000-0000-0000-0000-0000000011a1' and title = '🗓️ Ta semaine') = 'Mer 19h00 Entraînement · Dim 10h00 Match vs Barlin AS · 1 réponse à donner', 'contenu personnalisé');
select pg_temp.check((select count(*) from notif_outbox where user_id = '00000000-0000-0000-0000-0000000011a2' and title = '🗓️ Ta semaine') = 0, 'Inès a coupé le récap');
select pg_temp.check(private.recap_dimanche(timestamptz '2027-01-10 18:40 Europe/Paris') = 0, 'une seule fois');
