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
-- Tests club 1 : contact d'urgence, blessures, signalement confidentiel.
insert into auth.users(id,email) values ('00000000-0000-0000-0000-0000000c10c0','cc1@t'),('00000000-0000-0000-0000-0000000c10a1','ac1@t'),('00000000-0000-0000-0000-0000000c10a2','bc1@t'),('00000000-0000-0000-0000-0000000c10b1','rc1@t');
insert into teams(id,name) values ('10000000-0000-0000-0000-0000000c10aa','Équipe C1');
insert into members(id,team_id,user_id,role,display_name) values
 ('50000000-0000-0000-0000-0000000c10c0','10000000-0000-0000-0000-0000000c10aa','00000000-0000-0000-0000-0000000c10c0','coach','Coach'),
 ('50000000-0000-0000-0000-0000000c10a1','10000000-0000-0000-0000-0000000c10aa','00000000-0000-0000-0000-0000000c10a1','joueuse','Léa'),
 ('50000000-0000-0000-0000-0000000c10a2','10000000-0000-0000-0000-0000000c10aa','00000000-0000-0000-0000-0000000c10a2','joueuse','Inès'),
 ('50000000-0000-0000-0000-0000000c10b1','10000000-0000-0000-0000-0000000c10aa','00000000-0000-0000-0000-0000000c10b1','parent','Référente');

-- Contact d'urgence : la joueuse et le staff seulement.
select pg_temp.as_user('00000000-0000-0000-0000-0000000c10a1');
insert into emergency_contacts(member_id, nom, tel, lien, infos) values ('50000000-0000-0000-0000-0000000c10a1','Paul Martin','06 11 22 33 44','Conjoint','Asthme : Ventoline dans le sac');
select pg_temp.as_user('00000000-0000-0000-0000-0000000c10a2');
select pg_temp.check((select count(*) from emergency_contacts) = 0, 'une coéquipière ne voit pas le contact d''urgence');
select pg_temp.as_user('00000000-0000-0000-0000-0000000c10c0');
select pg_temp.check((select infos from emergency_contacts) = 'Asthme : Ventoline dans le sac', 'le coach le voit');

-- Blessures : la joueuse déclare, le coach suit la reprise.
select pg_temp.as_user('00000000-0000-0000-0000-0000000c10a2');
insert into blessures(id, member_id, zone, description) values ('70000000-0000-0000-0000-0000000c10aa','50000000-0000-0000-0000-0000000c10a2','cheville','Entorse à l''entraînement');
select pg_temp.fails($$insert into blessures(member_id, zone) values ('50000000-0000-0000-0000-0000000c10a1','genou')$$, '42501', 'pas de blessure pour une autre');
select pg_temp.as_user('00000000-0000-0000-0000-0000000c10a1');
select pg_temp.check((select count(*) from blessures) = 0, 'les coéquipières ne voient pas le détail');
select pg_temp.check((select count(*) from blessees_actives('10000000-0000-0000-0000-0000000c10aa')) = 0, 'seul le staff a la liste des blessées');
select pg_temp.as_user('00000000-0000-0000-0000-0000000c10c0');
update blessures set etape = 'reprise_individuelle' where id = '70000000-0000-0000-0000-0000000c10aa';
select pg_temp.check((select member_id from blessees_actives('10000000-0000-0000-0000-0000000c10aa')) = '50000000-0000-0000-0000-0000000c10a2', 'le coach voit qui est blessée');
update blessures set etape = 'apte' where id = '70000000-0000-0000-0000-0000000c10aa';
select pg_temp.check((select count(*) from blessees_actives('10000000-0000-0000-0000-0000000c10aa')) = 0, 'apte : plus dans la liste');
select pg_temp.fails($$update blessures set etape = 'n_importe' where id = '70000000-0000-0000-0000-0000000c10aa'$$, '23514', 'étape inconnue');

-- Signalement confidentiel : seule la référente lit, même le coach ne voit rien.
select pg_temp.as_user('00000000-0000-0000-0000-0000000c10c0');
select choisir_referente('10000000-0000-0000-0000-0000000c10aa', '50000000-0000-0000-0000-0000000c10b1');
select pg_temp.as_admin(); delete from notif_outbox;
select pg_temp.as_user('00000000-0000-0000-0000-0000000c10a1');
select signaler('10000000-0000-0000-0000-0000000c10aa', 'propos', 'Remarques déplacées après le match', true);
select signaler('10000000-0000-0000-0000-0000000c10aa', 'autre', 'Je veux en parler', false);
select pg_temp.fails($$select * from signalements$$, '42501', 'pas d''accès direct à la table');
select pg_temp.as_user('00000000-0000-0000-0000-0000000c10c0');
select pg_temp.fails($$select * from mes_signalements_recus('10000000-0000-0000-0000-0000000c10aa')$$, 'reserve_referente', 'le coach ne lit pas les signalements');
select pg_temp.as_user('00000000-0000-0000-0000-0000000c10b1');
select pg_temp.check((select count(*) from mes_signalements_recus('10000000-0000-0000-0000-0000000c10aa')) = 2, 'la référente lit les signalements');
select pg_temp.check((select auteur from mes_signalements_recus('10000000-0000-0000-0000-0000000c10aa') where categorie = 'propos') is null, 'anonyme : aucun nom');
select pg_temp.check((select auteur from mes_signalements_recus('10000000-0000-0000-0000-0000000c10aa') where categorie = 'autre') = 'Léa', 'non anonyme : le prénom');
select pg_temp.as_admin();
select pg_temp.check((select count(*) from notif_outbox where user_id = '00000000-0000-0000-0000-0000000c10b1' and body not like '%Remarques%') = 2, 'la référente est prévenue sans le contenu');
select pg_temp.check((select count(*) from signalements where auteur_id is null) = 1, 'l''anonyme n''est pas stocké');
-- Changer de référente prévient l'ancienne (pas de lecture en douce).
delete from notif_outbox;
select pg_temp.as_user('00000000-0000-0000-0000-0000000c10c0');
update teams set referente_id = '50000000-0000-0000-0000-0000000c10c0' where id = '10000000-0000-0000-0000-0000000c10aa';
select pg_temp.as_admin();
select pg_temp.check((select count(*) from notif_outbox where user_id = '00000000-0000-0000-0000-0000000c10b1' and title like '%référente%') = 1, 'l''ancienne référente est prévenue du changement');
