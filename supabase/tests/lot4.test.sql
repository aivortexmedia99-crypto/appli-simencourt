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
-- Tests lot 4 : trésorerie du club (coach / dirigeants seulement).
insert into auth.users(id,email) values ('00000000-0000-0000-0000-0000000000ca','ca@t'),('00000000-0000-0000-0000-0000000000aa','aa@t'),('00000000-0000-0000-0000-0000000000ea','ea@t');
insert into teams(id,name) values ('10000000-0000-0000-0000-00000000000a','Équipe A'),('10000000-0000-0000-0000-0000000000ab','Équipe B');
insert into members(id,team_id,user_id,role,display_name) values
 ('50000000-0000-0000-0000-0000000000ca','10000000-0000-0000-0000-00000000000a','00000000-0000-0000-0000-0000000000ca','coach','Coach'),
 ('50000000-0000-0000-0000-0000000000aa','10000000-0000-0000-0000-00000000000a','00000000-0000-0000-0000-0000000000aa','joueuse','Léa'),
 ('50000000-0000-0000-0000-0000000000ea','10000000-0000-0000-0000-0000000000ab','00000000-0000-0000-0000-0000000000ea','coach','Autre coach');

update members set bureau = 'tresoriere' where id = '50000000-0000-0000-0000-0000000000ca';
select pg_temp.as_user('00000000-0000-0000-0000-0000000000ca');
insert into finances(team_id,jour,libelle,categorie,sens,montant_cents) values
 ('10000000-0000-0000-0000-00000000000a','2026-12-01','Buvette match','buvette','recette',12000),
 ('10000000-0000-0000-0000-00000000000a','2026-12-02','Ballons','equipement','depense',4500);
select pg_temp.check((select sum(case sens when 'recette' then montant_cents else -montant_cents end) from finances)=7500, 'solde calculé');
select pg_temp.fails($$insert into finances(team_id,jour,libelle,categorie,sens,montant_cents) values ('10000000-0000-0000-0000-00000000000a','2026-12-02','X','autre','depense',0)$$, '23514', 'montant nul refusé');
select pg_temp.fails($$insert into finances(team_id,jour,libelle,categorie,sens,montant_cents) values ('10000000-0000-0000-0000-00000000000a','2026-12-02','X','casino','depense',100)$$, '23514', 'catégorie inconnue refusée');

select pg_temp.as_user('00000000-0000-0000-0000-0000000000aa');
select pg_temp.check((select count(*) from finances)=0, 'une joueuse ne voit pas la trésorerie');
select pg_temp.fails($$insert into finances(team_id,jour,libelle,categorie,sens,montant_cents) values ('10000000-0000-0000-0000-00000000000a','2026-12-02','X','autre','recette',100)$$, '42501', 'une joueuse ne saisit pas');

select pg_temp.as_user('00000000-0000-0000-0000-0000000000ea');
select pg_temp.check((select count(*) from finances)=0, 'le coach d''une autre équipe ne voit rien');
