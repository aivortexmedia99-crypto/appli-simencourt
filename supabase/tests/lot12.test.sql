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
-- Tests lot 12 : pronostics, défis, temps forts vidéo, livre d'or.
insert into auth.users(id,email) values ('00000000-0000-0000-0000-0000000012c0','c12@t'),('00000000-0000-0000-0000-0000000012a1','a12@t');
insert into teams(id,name,public_slug,public_page) values ('10000000-0000-0000-0000-0000000012aa','Équipe 12','equipe-12',true);
insert into members(id,team_id,user_id,role,display_name) values
 ('50000000-0000-0000-0000-0000000012c0','10000000-0000-0000-0000-0000000012aa','00000000-0000-0000-0000-0000000012c0','coach','Coach'),
 ('50000000-0000-0000-0000-0000000012a1','10000000-0000-0000-0000-0000000012aa','00000000-0000-0000-0000-0000000012a1','joueuse','Léa Martin');
insert into events(id,team_id,kind,competition,opponent,is_home,starts_at,location) values
 ('20000000-0000-0000-0000-0000000012a1','10000000-0000-0000-0000-0000000012aa','match','championnat','Barlin AS',true, now() + interval '2 days','Simencourt'),
 ('20000000-0000-0000-0000-0000000012a2','10000000-0000-0000-0000-0000000012aa','match','championnat','Hersin FC',false, now() - interval '3 days','Hersin');

-- 1. Pronostics : joueuses et supporters, fermés au coup d'envoi, points 3 (score exact) / 1 (bon résultat).
select pg_temp.as_user('00000000-0000-0000-0000-0000000012a1');
select pronostiquer('20000000-0000-0000-0000-0000000012a1', 2, 1);
select pronostiquer('20000000-0000-0000-0000-0000000012a1', 3, 1);
select pg_temp.check((select count(*) from pronostics where member_id = '50000000-0000-0000-0000-0000000012a1') = 1, 'un seul prono par match (modifiable)');
select pg_temp.fails($$select pronostiquer('20000000-0000-0000-0000-0000000012a2', 1, 0)$$, 'pronos_fermes', 'fermé après le coup d''envoi');
select pg_temp.as_user(null);
select pronostiquer_public('equipe-12', 'Papa de Léa', 2, 0);
select pg_temp.fails($$select pronostiquer_public('equipe-12', 'x', 2, 0)$$, 'pseudo_invalide', 'pseudo trop court');
select pg_temp.fails($$select pronostiquer_public('equipe-12', 'Papa de Léa', 9, 9)$$, 'deja_pronostique', 'un prono par pseudo');
select pg_temp.as_admin();
-- Match fini 3-1 : Léa (3-1) exact = 3 pts ; le supporter (2-0) bon résultat = 1 pt.
update events set starts_at = now() - interval '2 hours' where id = '20000000-0000-0000-0000-0000000012a1';
insert into match_sheets(event_id, status) values ('20000000-0000-0000-0000-0000000012a1', 'termine');
insert into match_actions(event_id, side, kind, minute) values ('20000000-0000-0000-0000-0000000012a1','nous','but',10),('20000000-0000-0000-0000-0000000012a1','nous','but',20),('20000000-0000-0000-0000-0000000012a1','nous','but',30),('20000000-0000-0000-0000-0000000012a1','adverse','but',40);
select pg_temp.as_user(null);
select pg_temp.check((select string_agg(nom || '=' || points, ',' order by points desc) from classement_pronos('equipe-12')) = 'Léa=3,Papa de Léa=1', 'classement des pronostiqueurs (prénom des joueuses)');

-- 2. Défis d'équipe.
select pg_temp.as_user('00000000-0000-0000-0000-0000000012c0');
insert into defis(team_id, titre, type, objectif) values ('10000000-0000-0000-0000-0000000012aa','30 buts cette saison','buts',30);
select pg_temp.fails($$insert into defis(team_id, titre, type, objectif) values ('10000000-0000-0000-0000-0000000012aa','x','magie',1)$$, '23514', 'type de défi inconnu');
select pg_temp.as_user('00000000-0000-0000-0000-0000000012a1');
select pg_temp.check((select count(*) from defis) = 1, 'les joueuses voient les défis');
select pg_temp.fails($$insert into defis(team_id, titre, type, objectif) values ('10000000-0000-0000-0000-0000000012aa','x','buts',1)$$, '42501', 'seul le coach crée un défi');

-- 3. Temps forts vidéo : tout membre ajoute un lien https, visible sur la page publique.
insert into videos(event_id, titre, url) values ('20000000-0000-0000-0000-0000000012a1','Le but de Léa','https://www.youtube.com/watch?v=abc');
select pg_temp.fails($$insert into videos(event_id, titre, url) values ('20000000-0000-0000-0000-0000000012a1','x','javascript:alert(1)')$$, '23514', 'lien https seulement');
select pg_temp.as_user(null);
select pg_temp.check(page_publique('equipe-12')->'videos'->0->>'titre' = 'Le but de Léa', 'vidéos sur la page publique');

-- 4. Livre d'or : message public, visible seulement après validation du coach.
select pg_temp.as_admin(); delete from notif_outbox;
select pg_temp.as_user(null);
select laisser_message('equipe-12', 'Mamie Jeanne', 'Allez les filles, on est fiers de vous !');
select pg_temp.check(jsonb_array_length(page_publique('equipe-12')->'livre_or') = 0, 'pas affiché avant validation');
select pg_temp.as_admin();
select pg_temp.check((select count(*) from notif_outbox where user_id = '00000000-0000-0000-0000-0000000012c0') = 1, 'le coach est prévenu');
select pg_temp.as_user('00000000-0000-0000-0000-0000000012c0');
update livre_or set valide = true;
select pg_temp.as_user(null);
select pg_temp.check(page_publique('equipe-12')->'livre_or'->0->>'pseudo' = 'Mamie Jeanne', 'affiché après validation');
select pg_temp.fails($$select * from livre_or$$, '42501', 'les visiteurs ne lisent pas la table');
