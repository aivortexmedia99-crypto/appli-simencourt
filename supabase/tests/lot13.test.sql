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
-- Tests lot 13 : plusieurs équipes dans le même club.
insert into auth.users(id,email) values ('00000000-0000-0000-0000-0000000013c0','c13@t'),('00000000-0000-0000-0000-0000000013a1','a13@t');
insert into teams(id,name) values ('10000000-0000-0000-0000-0000000013aa','Seniors F');
insert into members(id,team_id,user_id,role,display_name) values
 ('50000000-0000-0000-0000-0000000013c0','10000000-0000-0000-0000-0000000013aa','00000000-0000-0000-0000-0000000013c0','coach','David'),
 ('50000000-0000-0000-0000-0000000013a1','10000000-0000-0000-0000-0000000013aa','00000000-0000-0000-0000-0000000013a1','joueuse','Léa');

select pg_temp.as_user('00000000-0000-0000-0000-0000000013a1');
select pg_temp.fails($$select creer_equipe('U15 F')$$, 'reserve_au_coach', 'seul un coach crée une équipe');
select pg_temp.as_user('00000000-0000-0000-0000-0000000013c0');
select pg_temp.fails($$select creer_equipe(' ')$$, 'nom_invalide', 'nom obligatoire');
select creer_equipe('U15 F');
select pg_temp.check((select count(*) from members_public where user_id = '00000000-0000-0000-0000-0000000013c0') = 2, 'le coach est membre des deux équipes');
select pg_temp.check((select role from members m join teams t on t.id = m.team_id where t.name = 'U15 F' and m.user_id = '00000000-0000-0000-0000-0000000013c0') = 'coach', 'coach de la nouvelle équipe, sous le même nom');
select pg_temp.check((select display_name from members m join teams t on t.id = m.team_id where t.name = 'U15 F') = 'David', 'même nom affiché');
select pg_temp.as_user('00000000-0000-0000-0000-0000000013a1');
select pg_temp.check((select count(*) from teams where name = 'U15 F') = 0, 'les joueuses des seniors ne voient pas la nouvelle équipe');

-- Suppression : seulement une équipe qu'on a créée soi-même, et pas la dernière qui reste.
select pg_temp.as_user('00000000-0000-0000-0000-0000000013c0');
select pg_temp.fails($$select supprimer_equipe('10000000-0000-0000-0000-0000000013aa')$$, 'pas_creee_par_vous', 'l''équipe d''origine ne se supprime pas');
select pg_temp.as_user('00000000-0000-0000-0000-0000000013a1');
select pg_temp.fails($$select supprimer_equipe((select id from teams where name = 'U15 F'))$$, 'reserve_au_coach', 'une joueuse ne supprime rien');
select pg_temp.as_admin();
insert into events(team_id, kind, starts_at, location) select id, 'entrainement', now(), 'Stade' from teams where name = 'U15 F';
select pg_temp.as_user('00000000-0000-0000-0000-0000000013c0');
select supprimer_equipe((select id from teams where name = 'U15 F'));
select pg_temp.as_admin();
select pg_temp.check((select count(*) from teams where name = 'U15 F') = 0, 'équipe supprimée');
select pg_temp.check((select count(*) from members where user_id = '00000000-0000-0000-0000-0000000013c0') = 1, 'le coach garde son équipe d''origine');
select pg_temp.as_user('00000000-0000-0000-0000-0000000013c0');
select pg_temp.fails($$update teams set creee_par = '00000000-0000-0000-0000-0000000013c0' where id = '10000000-0000-0000-0000-0000000013aa'$$, 'createur_fixe', 'impossible de se déclarer créateur après coup');
