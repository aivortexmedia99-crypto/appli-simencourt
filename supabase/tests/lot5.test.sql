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
-- Tests lot 5 : trésorerie réservée au bureau (président, vice-président, trésorière).
insert into auth.users(id,email) values ('00000000-0000-0000-0000-0000000005c0','c@t'),('00000000-0000-0000-0000-0000000005b1','p@t'),('00000000-0000-0000-0000-0000000005b2','v@t'),('00000000-0000-0000-0000-0000000005b3','t@t'),('00000000-0000-0000-0000-0000000005b4','j@t');
insert into teams(id,name) values ('10000000-0000-0000-0000-0000000005aa','Équipe 5');
insert into members(id,team_id,user_id,role,display_name) values
 ('50000000-0000-0000-0000-0000000005c0','10000000-0000-0000-0000-0000000005aa','00000000-0000-0000-0000-0000000005c0','coach','Coach'),
 ('50000000-0000-0000-0000-0000000005b1','10000000-0000-0000-0000-0000000005aa','00000000-0000-0000-0000-0000000005b1','parent','Présidente'),
 ('50000000-0000-0000-0000-0000000005b2','10000000-0000-0000-0000-0000000005aa','00000000-0000-0000-0000-0000000005b2','joueuse','Vice'),
 ('50000000-0000-0000-0000-0000000005b3','10000000-0000-0000-0000-0000000005aa','00000000-0000-0000-0000-0000000005b3','joueuse','Trésorière'),
 ('50000000-0000-0000-0000-0000000005b4','10000000-0000-0000-0000-0000000005aa','00000000-0000-0000-0000-0000000005b4','joueuse','Joueuse');
insert into payments(team_id,member_id,montant_cents,methode) values ('10000000-0000-0000-0000-0000000005aa','50000000-0000-0000-0000-0000000005b4',6000,'especes');

-- Le coach attribue les fonctions du bureau.
select pg_temp.as_user('00000000-0000-0000-0000-0000000005c0');
update members set bureau = 'president' where id = '50000000-0000-0000-0000-0000000005b1';
update members set bureau = 'vice_president' where id = '50000000-0000-0000-0000-0000000005b2';
update members set bureau = 'tresoriere' where id = '50000000-0000-0000-0000-0000000005b3';
select pg_temp.check((select bureau from members_public where id = '50000000-0000-0000-0000-0000000005b1') = 'president', 'la fonction est visible dans l''effectif');
select pg_temp.fails($$update members set bureau = 'president' where id = '50000000-0000-0000-0000-0000000005b4'$$, '23505', 'un seul président par équipe');
select pg_temp.fails($$update members set bureau = 'secretaire' where id = '50000000-0000-0000-0000-0000000005b4'$$, '23514', 'fonction inconnue refusée');
-- Un coach hors bureau n'a pas accès à la trésorerie.
select pg_temp.check((select count(*) from finances) = 0, 'le coach hors bureau ne voit pas la trésorerie');
select pg_temp.fails($$insert into finances(team_id,libelle,categorie,sens,montant_cents) values ('10000000-0000-0000-0000-0000000005aa','X','autre','recette',100)$$, '42501', 'le coach hors bureau ne saisit pas');
select pg_temp.fails($$select total_cotisations('10000000-0000-0000-0000-0000000005aa')$$, 'reserve_bureau', 'le coach hors bureau n''a pas le total des cotisations');

-- Chaque membre du bureau y a accès, même joueuse ou parent.
select pg_temp.as_user('00000000-0000-0000-0000-0000000005b3');
insert into finances(team_id,libelle,categorie,sens,montant_cents) values ('10000000-0000-0000-0000-0000000005aa','Buvette','buvette','recette',5000);
select pg_temp.check(total_cotisations('10000000-0000-0000-0000-0000000005aa') = 6000, 'la trésorière a le total des cotisations');
select pg_temp.fails($$update members set bureau = 'president' where id = '50000000-0000-0000-0000-0000000005b3'$$, 'pas_d_erreur', 'la trésorière ne change pas les fonctions');
select pg_temp.check((select bureau from members where id = '50000000-0000-0000-0000-0000000005b3') = 'tresoriere', 'fonction inchangée');
select pg_temp.as_user('00000000-0000-0000-0000-0000000005b1');
select pg_temp.check((select count(*) from finances) = 1, 'la présidente voit la trésorerie');
select pg_temp.as_user('00000000-0000-0000-0000-0000000005b2');
select pg_temp.check((select count(*) from finances) = 1, 'le vice-président voit la trésorerie');
select pg_temp.as_user('00000000-0000-0000-0000-0000000005b4');
select pg_temp.check((select count(*) from finances) = 0, 'une joueuse hors bureau ne voit rien');
