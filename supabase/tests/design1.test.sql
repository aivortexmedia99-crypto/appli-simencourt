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
-- Tests design 1 : photos de profil, logos des adversaires, photo d'équipe.
insert into auth.users(id,email) values ('00000000-0000-0000-0000-0000000d10c0','cd1@t'),('00000000-0000-0000-0000-0000000d10a1','ad1@t'),('00000000-0000-0000-0000-0000000d10a2','bd1@t');
insert into teams(id,name) values ('10000000-0000-0000-0000-0000000d10aa','Équipe D1');
insert into members(id,team_id,user_id,role,display_name) values
 ('50000000-0000-0000-0000-0000000d10c0','10000000-0000-0000-0000-0000000d10aa','00000000-0000-0000-0000-0000000d10c0','coach','Coach'),
 ('50000000-0000-0000-0000-0000000d10a1','10000000-0000-0000-0000-0000000d10aa','00000000-0000-0000-0000-0000000d10a1','joueuse','Léa'),
 ('50000000-0000-0000-0000-0000000d10a2','10000000-0000-0000-0000-0000000d10aa','00000000-0000-0000-0000-0000000d10a2','joueuse','Inès');

-- Photo de profil : chacune la sienne, dans son dossier.
select pg_temp.as_user('00000000-0000-0000-0000-0000000d10a1');
select ma_photo('10000000-0000-0000-0000-0000000d10aa', 'avatars/10000000-0000-0000-0000-0000000d10aa/50000000-0000-0000-0000-0000000d10a1/x.jpg');
select pg_temp.check((select avatar_path from members_public where id = '50000000-0000-0000-0000-0000000d10a1') like 'avatars/%', 'photo visible dans l''effectif');
select pg_temp.fails($$select ma_photo('10000000-0000-0000-0000-0000000d10aa', 'avatars/10000000-0000-0000-0000-0000000d10aa/50000000-0000-0000-0000-0000000d10a2/x.jpg')$$, 'chemin_invalide', 'pas la photo d''une autre');
select pg_temp.fails($$insert into storage.objects(bucket_id, name) values ('visuels', 'avatars/10000000-0000-0000-0000-0000000d10aa/50000000-0000-0000-0000-0000000d10a2/y.jpg')$$, '42501', 'pas d''envoi dans le dossier d''une autre');
insert into storage.objects(bucket_id, name) values ('visuels', 'avatars/10000000-0000-0000-0000-0000000d10aa/50000000-0000-0000-0000-0000000d10a1/y.jpg');
select pg_temp.fails($$insert into storage.objects(bucket_id, name) values ('visuels', 'logos/10000000-0000-0000-0000-0000000d10aa/l.png')$$, '42501', 'une joueuse n''ajoute pas de logo');
select ma_photo('10000000-0000-0000-0000-0000000d10aa', null);
select pg_temp.check((select avatar_path from members_public where id = '50000000-0000-0000-0000-0000000d10a1') is null, 'photo retirée');

-- Logos des adversaires et photo d'équipe : coach.
select pg_temp.as_user('00000000-0000-0000-0000-0000000d10c0');
insert into storage.objects(bucket_id, name) values ('visuels', 'logos/10000000-0000-0000-0000-0000000d10aa/l.png');
insert into logos_adversaires(team_id, adversaire, path) values ('10000000-0000-0000-0000-0000000d10aa', 'BARLIN AS', 'logos/10000000-0000-0000-0000-0000000d10aa/l.png');
update teams set photo_path = 'equipe/10000000-0000-0000-0000-0000000d10aa/p.jpg' where id = '10000000-0000-0000-0000-0000000d10aa';
select pg_temp.as_user('00000000-0000-0000-0000-0000000d10a2');
select pg_temp.check((select count(*) from logos_adversaires) = 1, 'les joueuses voient les logos');
select pg_temp.check((select photo_path from teams where id = '10000000-0000-0000-0000-0000000d10aa') like 'equipe/%', 'photo d''équipe visible');
select pg_temp.fails($$insert into logos_adversaires(team_id, adversaire, path) values ('10000000-0000-0000-0000-0000000d10aa', 'X', 'logos/x.png')$$, '42501', 'une joueuse n''ajoute pas de logo adverse');

-- Couleur par équipe (palette fixe), choisie par le coach.
select pg_temp.as_user('00000000-0000-0000-0000-0000000d10c0');
update teams set couleur = '#3B82F6' where id = '10000000-0000-0000-0000-0000000d10aa';
select pg_temp.fails($$update teams set couleur = 'red; background:url(x)' where id = '10000000-0000-0000-0000-0000000d10aa'$$, '23514', 'seulement une couleur #RRGGBB');
select pg_temp.as_user('00000000-0000-0000-0000-0000000d10a1');
select pg_temp.check((select couleur from teams where id = '10000000-0000-0000-0000-0000000d10aa') = '#3B82F6', 'les joueuses voient la couleur');
