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
-- Tests lot 2 : page publique des supporters.
insert into auth.users(id,email) values ('00000000-0000-0000-0000-0000000000c8','c8@t'),('00000000-0000-0000-0000-0000000000a8','a8@t');
insert into teams(id,name) values ('10000000-0000-0000-0000-000000000008','Équipe 8');
insert into members(id,team_id,user_id,role,display_name) values
 ('50000000-0000-0000-0000-0000000000c8','10000000-0000-0000-0000-000000000008','00000000-0000-0000-0000-0000000000c8','coach','Coach Secret'),
 ('50000000-0000-0000-0000-0000000000a8','10000000-0000-0000-0000-000000000008','00000000-0000-0000-0000-0000000000a8','joueuse','Joueuse Secrète');
insert into events(team_id,kind,opponent,is_home,starts_at,location) values
 ('10000000-0000-0000-0000-000000000008','match','Barlin AS',false,now()+interval '3 days','Stade de Barlin'),
 ('10000000-0000-0000-0000-000000000008','entrainement',null,null,now()+interval '1 day','Terrain');
insert into competitions(id,team_id,name,poule) values ('30000000-0000-0000-0000-000000000008','10000000-0000-0000-0000-000000000008','SENIORS A 8','C');
insert into comp_teams(id,competition_id,name,is_us,initial_pts) values
 ('40000000-0000-0000-0000-0000000000a8','30000000-0000-0000-0000-000000000008','NOUS',true,4),
 ('40000000-0000-0000-0000-0000000000b8','30000000-0000-0000-0000-000000000008','EUX',false,6);
insert into comp_matches(competition_id,starts_at,home_id,away_id,home_score,away_score) values
 ('30000000-0000-0000-0000-000000000008',now()-interval '7 days','40000000-0000-0000-0000-0000000000a8','40000000-0000-0000-0000-0000000000b8',2,1);

-- 1. page désactivée par défaut : rien pour un visiteur
select pg_temp.as_user(null);
select pg_temp.check(page_publique('equipe-8') is null, 'page fermée : rien');

-- 2. seul le coach ouvre la page
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a8');
select pg_temp.fails($$select ouvrir_page_publique('10000000-0000-0000-0000-000000000008','equipe-8')$$, 'reserve_au_coach', 'joueuse ne publie pas');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000c8');
select ouvrir_page_publique('10000000-0000-0000-0000-000000000008','equipe-8');
select pg_temp.fails($$select ouvrir_page_publique('10000000-0000-0000-0000-000000000008','Pas Valide!')$$, '23514', 'adresse mal formée refusée');

-- 3. visiteur sans compte : prochain match, résultats, classement ; aucun nom de membre
select pg_temp.as_user(null);
select pg_temp.check(page_publique('equipe-8')->>'equipe' = 'Équipe 8', 'nom de l''équipe');
select pg_temp.check(page_publique('equipe-8')->'prochain'->>'opponent' = 'Barlin AS', 'prochain match (pas l''entraînement)');
select pg_temp.check(jsonb_array_length(page_publique('equipe-8')->'resultats') = 1, 'résultats');
select pg_temp.check((page_publique('equipe-8')->'classement'->0->>'name') = 'NOUS', 'classement calculé (7 pts devant 6)');
select pg_temp.check(page_publique('equipe-8')::text not like '%Secr%', 'aucun nom de membre');
select pg_temp.check(page_publique('inconnue') is null, 'adresse inconnue : rien');

-- 4. le coach referme la page
select pg_temp.as_user('00000000-0000-0000-0000-0000000000c8');
select fermer_page_publique('10000000-0000-0000-0000-000000000008');
select pg_temp.as_user(null);
select pg_temp.check(page_publique('equipe-8') is null, 'page refermée');
