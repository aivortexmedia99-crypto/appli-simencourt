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
-- Tests lot 10 : pointage, plans de séance, fiche adversaire.
insert into auth.users(id,email) values ('00000000-0000-0000-0000-0000000010c0','c10@t'),('00000000-0000-0000-0000-0000000010a1','a10@t');
insert into teams(id,name) values ('10000000-0000-0000-0000-0000000010aa','Équipe 10'),('10000000-0000-0000-0000-0000000010ab','Autre');
insert into members(id,team_id,user_id,role,display_name) values
 ('50000000-0000-0000-0000-0000000010c0','10000000-0000-0000-0000-0000000010aa','00000000-0000-0000-0000-0000000010c0','coach','Coach'),
 ('50000000-0000-0000-0000-0000000010a1','10000000-0000-0000-0000-0000000010aa','00000000-0000-0000-0000-0000000010a1','joueuse','Léa');
insert into members(id,team_id,role,display_name) values ('50000000-0000-0000-0000-0000000010e1','10000000-0000-0000-0000-0000000010ab','joueuse','Étrangère');
insert into events(id,team_id,kind,starts_at,location) values ('20000000-0000-0000-0000-0000000010aa','10000000-0000-0000-0000-0000000010aa','entrainement',now() - interval '1 hour','Stade');

-- Pointage : le coach coche, la joueuse voit, ne modifie pas.
select pg_temp.as_user('00000000-0000-0000-0000-0000000010c0');
insert into presences(event_id, member_id, present) values ('20000000-0000-0000-0000-0000000010aa','50000000-0000-0000-0000-0000000010a1', true);
select pg_temp.fails($$insert into presences(event_id, member_id, present) values ('20000000-0000-0000-0000-0000000010aa','50000000-0000-0000-0000-0000000010e1', true)$$, 'membre_hors_equipe', 'pas de pointage d''une autre équipe');
select pg_temp.as_user('00000000-0000-0000-0000-0000000010a1');
select pg_temp.check((select count(*) from presences) = 1, 'la joueuse voit le pointage');
select pg_temp.fails($$insert into presences(event_id, member_id, present) values ('20000000-0000-0000-0000-0000000010aa','50000000-0000-0000-0000-0000000010c0', true)$$, '42501', 'une joueuse ne pointe pas');

-- Plans de séance.
select pg_temp.as_user('00000000-0000-0000-0000-0000000010c0');
insert into exercices(id, team_id, titre, categorie, duree_min, description) values ('30000000-0000-0000-0000-0000000010aa','10000000-0000-0000-0000-0000000010aa','Rondo 5c2','technique',15,'Conservation à une touche');
insert into seance_exercices(event_id, exercice_id, ordre) values ('20000000-0000-0000-0000-0000000010aa','30000000-0000-0000-0000-0000000010aa',1);
select pg_temp.fails($$insert into exercices(team_id, titre, categorie, duree_min) values ('10000000-0000-0000-0000-0000000010aa','X','magie',10)$$, '23514', 'catégorie inconnue refusée');
select pg_temp.as_user('00000000-0000-0000-0000-0000000010a1');
select pg_temp.check((select count(*) from seance_exercices) = 1, 'la joueuse voit la séance');
select pg_temp.fails($$insert into exercices(team_id, titre, categorie, duree_min) values ('10000000-0000-0000-0000-0000000010aa','X','jeu',10)$$, '42501', 'une joueuse n''écrit pas d''exercice');

-- Fiche adversaire : staff seulement.
select pg_temp.as_user('00000000-0000-0000-0000-0000000010c0');
insert into adversaires_notes(team_id, adversaire, notes) values ('10000000-0000-0000-0000-0000000010aa','BARLIN AS','Pressing haut, n°9 rapide');
select pg_temp.as_user('00000000-0000-0000-0000-0000000010a1');
select pg_temp.check((select count(*) from adversaires_notes) = 0, 'les joueuses ne voient pas les fiches adversaires');
