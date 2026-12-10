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
-- Tests lot 8 : notifications réglables, rappel la veille, messages programmés, parents rattachés.
insert into auth.users(id,email) values ('00000000-0000-0000-0000-0000000008c0','c8@t'),('00000000-0000-0000-0000-0000000008a1','a8@t'),('00000000-0000-0000-0000-0000000008a2','b8@t'),('00000000-0000-0000-0000-0000000008b1','p8@t');
insert into teams(id,name) values ('10000000-0000-0000-0000-0000000008aa','Équipe 8');
insert into members(id,team_id,user_id,role,display_name) values
 ('50000000-0000-0000-0000-0000000008c0','10000000-0000-0000-0000-0000000008aa','00000000-0000-0000-0000-0000000008c0','coach','Coach'),
 ('50000000-0000-0000-0000-0000000008a1','10000000-0000-0000-0000-0000000008aa','00000000-0000-0000-0000-0000000008a1','joueuse','Léa Martin'),
 ('50000000-0000-0000-0000-0000000008a2','10000000-0000-0000-0000-0000000008aa','00000000-0000-0000-0000-0000000008a2','joueuse','Inès'),
 ('50000000-0000-0000-0000-0000000008b1','10000000-0000-0000-0000-0000000008aa','00000000-0000-0000-0000-0000000008b1','parent','Maman de Léa');

-- 1. Notifications réglables : Inès coupe les sondages.
select pg_temp.as_user('00000000-0000-0000-0000-0000000008a2');
insert into member_prefs(member_id, muted_kinds) values ('50000000-0000-0000-0000-0000000008a2', '{sondages}');
select pg_temp.fails($$update member_prefs set muted_kinds = '{convocations}' where member_id = '50000000-0000-0000-0000-0000000008a2'$$, '23514', 'les convocations ne se coupent pas');
select pg_temp.as_admin(); delete from notif_outbox;
select pg_temp.as_user('00000000-0000-0000-0000-0000000008c0');
insert into polls(team_id, question, options) values ('10000000-0000-0000-0000-0000000008aa', 'Resto samedi ?', '{oui,non}');
select pg_temp.as_admin();
select pg_temp.check((select count(*) from notif_outbox where title like '%sondage%' and user_id = '00000000-0000-0000-0000-0000000008a2') = 0, 'Inès ne reçoit plus les sondages');
select pg_temp.check((select count(*) from notif_outbox where title like '%sondage%' and user_id = '00000000-0000-0000-0000-0000000008a1') = 1, 'Léa les reçoit toujours');

-- 2. Parent rattaché : le coach relie la maman à Léa ; elle reçoit les convocations de Léa.
select pg_temp.as_user('00000000-0000-0000-0000-0000000008b1');
select pg_temp.fails($$insert into parent_links(parent_id, joueuse_id) values ('50000000-0000-0000-0000-0000000008b1','50000000-0000-0000-0000-0000000008a2')$$, '42501', 'un parent ne se rattache pas tout seul');
select pg_temp.as_user('00000000-0000-0000-0000-0000000008c0');
insert into parent_links(parent_id, joueuse_id) values ('50000000-0000-0000-0000-0000000008b1','50000000-0000-0000-0000-0000000008a1');
select pg_temp.fails($$insert into parent_links(parent_id, joueuse_id) values ('50000000-0000-0000-0000-0000000008a2','50000000-0000-0000-0000-0000000008a1')$$, 'lien_parent_invalide', 'seul un parent se rattache à une joueuse');
insert into events(id,team_id,kind,competition,opponent,is_home,starts_at,meet_at,location) values
 ('20000000-0000-0000-0000-0000000008aa','10000000-0000-0000-0000-0000000008aa','match','championnat','Barlin AS',false,
  ((current_date + 1)::timestamp + time '10:00') at time zone 'Europe/Paris', ((current_date + 1)::timestamp + time '09:00') at time zone 'Europe/Paris','Stade Raymond Derancy');
select pg_temp.as_admin(); delete from notif_outbox;
select pg_temp.as_user('00000000-0000-0000-0000-0000000008c0');
insert into convocations(event_id, member_id) values ('20000000-0000-0000-0000-0000000008aa','50000000-0000-0000-0000-0000000008a1'),('20000000-0000-0000-0000-0000000008aa','50000000-0000-0000-0000-0000000008a2');
select pg_temp.as_admin();
select pg_temp.check((select count(*) from notif_outbox where user_id = '00000000-0000-0000-0000-0000000008b1' and title = '📋 Convocation de Léa Martin') = 1, 'la maman reçoit la convocation de Léa');
select pg_temp.as_user('00000000-0000-0000-0000-0000000008b1');
select pg_temp.check((select count(*) from parent_links) = 1, 'le parent voit son rattachement');

-- 3. Rappel la veille à 19h (heure de Paris) pour les présentes/incertaines et leurs parents, une seule fois.
select pg_temp.as_admin();
update convocations set status = 'presente' where member_id = '50000000-0000-0000-0000-0000000008a1';
update convocations set status = 'absente' where member_id = '50000000-0000-0000-0000-0000000008a2';
delete from notif_outbox;
select pg_temp.check(private.rappel_veille((current_date::timestamp + time '15:00') at time zone 'Europe/Paris') = 0, 'rien en dehors de 19h');
select pg_temp.check(private.rappel_veille((current_date::timestamp + time '19:00') at time zone 'Europe/Paris') = 1, 'un match rappelé');
select pg_temp.check((select body from notif_outbox where user_id = '00000000-0000-0000-0000-0000000008a1') = 'vs Barlin AS à 10h00 · RDV 09h00 · Stade Raymond Derancy', 'contenu du rappel');
select pg_temp.check((select count(*) from notif_outbox where user_id = '00000000-0000-0000-0000-0000000008b1') = 1, 'la maman a le rappel');
select pg_temp.check((select count(*) from notif_outbox where user_id = '00000000-0000-0000-0000-0000000008a2') = 0, 'pas de rappel pour une absente');
select pg_temp.check(private.rappel_veille((current_date::timestamp + time '19:30') at time zone 'Europe/Paris') = 0, 'pas deux fois');

-- 4. Messages programmés.
select pg_temp.as_user('00000000-0000-0000-0000-0000000008a1');
select pg_temp.fails($$insert into messages_programmes(team_id, channel, body, envoyer_a) values ('10000000-0000-0000-0000-0000000008aa','annonces','x', now() + interval '1 hour')$$, '42501', 'une joueuse ne programme pas d''annonce');
select pg_temp.as_user('00000000-0000-0000-0000-0000000008c0');
insert into messages_programmes(team_id, channel, body, envoyer_a) values ('10000000-0000-0000-0000-0000000008aa','annonces','RDV 9h au stade', now() + interval '1 hour');
select pg_temp.fails($$insert into messages_programmes(team_id, channel, body, envoyer_a) values ('10000000-0000-0000-0000-0000000008aa','annonces','x', now() - interval '1 hour')$$, '23514', 'pas dans le passé');
select pg_temp.as_user('00000000-0000-0000-0000-0000000008a1');
select pg_temp.check((select count(*) from messages_programmes) = 0, 'les messages programmés des autres restent invisibles');
select pg_temp.as_admin();
select pg_temp.check(private.envoyer_programmes() = 0, 'rien avant l''heure');
update messages_programmes set envoyer_a = now() - interval '1 minute';
select pg_temp.check(private.envoyer_programmes() = 1, 'envoyé à l''heure');
select pg_temp.check((select author_member_id from messages where body = 'RDV 9h au stade') = '50000000-0000-0000-0000-0000000008c0', 'au nom du coach');
select pg_temp.check(private.envoyer_programmes() = 0, 'envoyé une seule fois');
