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

insert into auth.users(id,email) values
 ('00000000-0000-0000-0000-0000000000c6','c6@t'),('00000000-0000-0000-0000-0000000000a6','a6@t'),
 ('00000000-0000-0000-0000-0000000000b6','b6@t'),('00000000-0000-0000-0000-0000000000d6','d6@t');
insert into teams(id,name) values ('10000000-0000-0000-0000-000000000006','Équipe 6');
insert into members(id,team_id,user_id,role,display_name) values
 ('50000000-0000-0000-0000-0000000000c6','10000000-0000-0000-0000-000000000006','00000000-0000-0000-0000-0000000000c6','coach','Coach'),
 ('50000000-0000-0000-0000-0000000000a6','10000000-0000-0000-0000-000000000006','00000000-0000-0000-0000-0000000000a6','joueuse','Léa'),
 ('50000000-0000-0000-0000-0000000000b6','10000000-0000-0000-0000-000000000006','00000000-0000-0000-0000-0000000000b6','joueuse','Zoé'),
 ('50000000-0000-0000-0000-0000000000d6','10000000-0000-0000-0000-000000000006','00000000-0000-0000-0000-0000000000d6','parent','Parent');
insert into events(id,team_id,kind,opponent,is_home,starts_at,location) values
 ('60000000-0000-0000-0000-000000000006','10000000-0000-0000-0000-000000000006','match','Bonnières',false,now()+interval '2 days','Bonnières');

-- 1. cotisations
select pg_temp.as_user('00000000-0000-0000-0000-0000000000c6');
insert into cotisation_settings(team_id, saison, montant_cents, helloasso_url) values ('10000000-0000-0000-0000-000000000006','2026-2027',8000,'https://www.helloasso.com/associations/simencourt/adhesions/2026');
insert into payments(team_id, member_id, montant_cents, methode) values ('10000000-0000-0000-0000-000000000006','50000000-0000-0000-0000-0000000000a6',3000,'especes');
select pg_temp.fails($$update cotisation_settings set helloasso_url='https://evil.example/pay'$$, '23514', 'lien de paiement hors HelloAsso refusé');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a6');
select pg_temp.check((select sum(montant_cents) from payments)=3000, 'joueuse voit ses paiements');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000b6');
select pg_temp.check((select count(*) from payments)=0, 'joueuse ne voit pas les paiements des autres');
select pg_temp.fails($$insert into payments(team_id, member_id, montant_cents, methode) values ('10000000-0000-0000-0000-000000000006','50000000-0000-0000-0000-0000000000b6',8000,'especes')$$, '42501', 'joueuse ne déclare pas un paiement elle-même');
select pg_temp.check((select montant_cents from cotisation_settings)=8000, 'montant de la cotisation visible');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000c6');
select pg_temp.check((select reste_cents from cotisations_bilan('10000000-0000-0000-0000-000000000006') where member_id='50000000-0000-0000-0000-0000000000a6')=5000, 'bilan coach : reste 50 €');
select pg_temp.check((select count(*) from cotisations_bilan('10000000-0000-0000-0000-000000000006'))=2, 'bilan : joueuses seulement');
select relancer_cotisation('50000000-0000-0000-0000-0000000000b6');
select pg_temp.as_admin();
select pg_temp.check((select count(*) from notif_outbox where title like '💶%' and user_id='00000000-0000-0000-0000-0000000000b6')=1, 'relance de cotisation envoyée');

-- 2. covoiturage
select pg_temp.as_user('00000000-0000-0000-0000-0000000000d6');
insert into rides(event_id, seats, depart) values ('60000000-0000-0000-0000-000000000006',1,'Église de Simencourt 9h');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a6');
select join_ride((select id from rides limit 1));
select pg_temp.as_user('00000000-0000-0000-0000-0000000000b6');
select pg_temp.fails($$select join_ride((select id from rides limit 1))$$, 'complet', 'voiture complète');
delete from rides;
select pg_temp.as_admin();
select pg_temp.check((select count(*) from rides)=1, 'on ne supprime pas la voiture d''un autre');
select pg_temp.check((select driver_member_id from rides)='50000000-0000-0000-0000-0000000000d6', 'conducteur rempli automatiquement');

-- 3. sondages
select pg_temp.as_user('00000000-0000-0000-0000-0000000000c6');
insert into polls(id, team_id, question, options, multiple) values ('a0000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000006','Repas d''équipe ?','{Samedi,Dimanche}',false);
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a6');
select pg_temp.fails($$insert into polls(team_id, question, options) values ('10000000-0000-0000-0000-000000000006','x','{a,b}')$$, '42501', 'joueuse ne crée pas de sondage');
select vote_poll('a0000000-0000-0000-0000-000000000001', '{1}');
select vote_poll('a0000000-0000-0000-0000-000000000001', '{0}');
select pg_temp.fails($$select vote_poll('a0000000-0000-0000-0000-000000000001', '{0,1}')$$, 'choix_unique', 'un seul choix si sondage à choix unique');
select pg_temp.fails($$select vote_poll('a0000000-0000-0000-0000-000000000001', '{5}')$$, 'choix_invalide', 'choix inexistant refusé');
select pg_temp.check((select string_agg(n::text, ',' order by idx) from poll_results('a0000000-0000-0000-0000-000000000001'))='1,0', 'résultats : revote remplace le vote');
select pg_temp.as_admin();
select pg_temp.check((select count(*) from notif_outbox where title like '📊%')=3, 'nouveau sondage annoncé (sauf au coach)');

-- 4. fiches joueuses : poste/numéro pour l'équipe, contact d'urgence pour soi et les coachs
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a6');
insert into player_profiles(member_id, poste, numero) values ('50000000-0000-0000-0000-0000000000a6','Gardienne',1);
insert into emergency_contacts(member_id, nom, tel) values ('50000000-0000-0000-0000-0000000000a6','Maman','0600000000');
select pg_temp.fails($$insert into player_profiles(member_id, poste) values ('50000000-0000-0000-0000-0000000000b6','Attaquante')$$, '42501', 'on ne remplit pas la fiche d''une autre');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000b6');
select pg_temp.check((select numero from player_profiles where member_id='50000000-0000-0000-0000-0000000000a6')=1, 'l''équipe voit poste et numéro');
select pg_temp.check((select count(*) from emergency_contacts)=0, 'contact d''urgence caché aux autres joueuses');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000c6');
select pg_temp.check((select tel from emergency_contacts where member_id='50000000-0000-0000-0000-0000000000a6')='0600000000', 'le coach voit le contact d''urgence');

-- 5. photos : chaque équipe a son dossier ; un parent regarde, une joueuse ajoute ; on ne supprime que les siennes
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a6');
insert into storage.objects(bucket_id, name) values ('photos', '10000000-0000-0000-0000-000000000006/match1/p1.jpg');
select pg_temp.fails($$insert into storage.objects(bucket_id, name) values ('photos', '10000000-0000-0000-0000-000000000001/x/p.jpg')$$, '42501', 'pas d''envoi dans le dossier d''une autre équipe');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000d6');
select pg_temp.check((select count(*) from storage.objects where bucket_id='photos')=1, 'un parent voit les photos de l''équipe');
select pg_temp.fails($$insert into storage.objects(bucket_id, name) values ('photos', '10000000-0000-0000-0000-000000000006/x/p.jpg')$$, '42501', 'un parent n''ajoute pas de photo');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000b6');
delete from storage.objects where bucket_id='photos';
select pg_temp.as_admin();
select pg_temp.check((select count(*) from storage.objects)=1, 'une joueuse ne supprime pas la photo d''une autre');
select pg_temp.check((select file_size_limit from storage.buckets where id='photos')=5242880, 'photos limitées à 5 Mo');
select pg_temp.check((select allowed_mime_types from storage.buckets where id='photos')='{image/jpeg,image/png,image/webp}', 'images uniquement');
