-- Tests étape 4 : salons, annonces, réactions, non-lus, file de notifications, relances.
create or replace function pg_temp.as_user(u uuid) returns void language plpgsql as $$
begin
  perform set_config('role', case when u is null then 'anon' else 'authenticated' end, false);
  perform set_config('request.jwt.claim.sub', coalesce(u::text, ''), false);
end $$;
create or replace function pg_temp.as_admin() returns void language plpgsql as $$
begin perform set_config('role', 'postgres', false); perform set_config('request.jwt.claim.sub', '', false); end $$;
create or replace function pg_temp.check(ok boolean, name text) returns void language plpgsql as $$
begin if ok is not true then raise exception 'ÉCHEC: %', name; end if; raise notice 'ok - %', name; end $$;

insert into auth.users(id,email) values
 ('00000000-0000-0000-0000-0000000000c4','c4@t'),('00000000-0000-0000-0000-0000000000a4','a4@t'),
 ('00000000-0000-0000-0000-0000000000b4','b4@t'),('00000000-0000-0000-0000-0000000000d4','d4@t');
insert into teams(id,name) values ('10000000-0000-0000-0000-000000000004','Équipe msg');
insert into members(id,team_id,user_id,role,display_name) values
 ('50000000-0000-0000-0000-0000000000c4','10000000-0000-0000-0000-000000000004','00000000-0000-0000-0000-0000000000c4','coach','Coach'),
 ('50000000-0000-0000-0000-0000000000a4','10000000-0000-0000-0000-000000000004','00000000-0000-0000-0000-0000000000a4','joueuse','Léa'),
 ('50000000-0000-0000-0000-0000000000b4','10000000-0000-0000-0000-000000000004','00000000-0000-0000-0000-0000000000b4','joueuse','Zoé'),
 ('50000000-0000-0000-0000-0000000000d4','10000000-0000-0000-0000-000000000004','00000000-0000-0000-0000-0000000000d4','parent','Parent');

-- 1. salons : le parent ne lit pas le salon joueuses ; seul le coach publie une annonce
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a4');
insert into messages(team_id, channel, body) values ('10000000-0000-0000-0000-000000000004','joueuses','Qui a les chasubles ?');
insert into messages(team_id, channel, body) values ('10000000-0000-0000-0000-000000000004','equipe','Bonjour à tous');
do $$ begin
  begin insert into messages(team_id, channel, body) values ('10000000-0000-0000-0000-000000000004','annonces','fausse annonce');
    raise exception 'ÉCHEC: une joueuse a publié une annonce';
  exception when insufficient_privilege then raise notice 'ok - joueuse ne publie pas d''annonce'; end;
  begin insert into messages(team_id, channel, body) values ('10000000-0000-0000-0000-000000000004','staff','coucou');
    raise exception 'ÉCHEC: une joueuse a écrit dans staff';
  exception when insufficient_privilege then raise notice 'ok - joueuse n''écrit pas dans staff'; end;
end $$;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000d4');
select pg_temp.check((select count(*) from messages where channel='joueuses')=0, 'parent ne lit pas le salon joueuses');
select pg_temp.check((select count(*) from messages where channel='equipe')=1, 'parent lit le salon équipe');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000c4');
insert into messages(team_id, channel, body) values ('10000000-0000-0000-0000-000000000004','annonces','Entraînement annulé ce soir');
select pg_temp.check((select author_member_id from messages where channel='annonces')='50000000-0000-0000-0000-0000000000c4', 'auteur rempli automatiquement');
do $$ begin
  begin insert into messages(team_id, channel, body) values ('10000000-0000-0000-0000-000000000004','equipe','   ');
    raise exception 'ÉCHEC: message vide accepté';
  exception when check_violation then raise notice 'ok - message vide refusé'; end;
end $$;

-- 2. suppression : l'auteur ou le coach ; pas une autre joueuse
select pg_temp.as_user('00000000-0000-0000-0000-0000000000b4');
update messages set deleted_at = now() where channel='equipe';
select pg_temp.as_admin();
select pg_temp.check((select deleted_at is null from messages where channel='equipe'), 'une autre joueuse ne supprime pas');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000c4');
update messages set deleted_at = now() where channel='equipe';
select pg_temp.as_admin();
select pg_temp.check((select deleted_at is not null from messages where channel='equipe'), 'le coach supprime (masque) un message');

-- 3. réactions et non-lus
select pg_temp.as_user('00000000-0000-0000-0000-0000000000b4');
insert into message_reactions(message_id, emoji) select id, '👍' from messages where channel='annonces';
select pg_temp.check((select count(*) from message_reactions)=1, 'réaction ajoutée');
select pg_temp.check((select n from unread_counts('10000000-0000-0000-0000-000000000004') where channel='annonces')=1, '1 annonce non lue');
select mark_read('10000000-0000-0000-0000-000000000004', 'annonces');
select pg_temp.check(coalesce((select n from unread_counts('10000000-0000-0000-0000-000000000004') where channel='annonces'),0)=0, 'lu après ouverture');

-- 4. file de notifications : message → lecteurs du salon sauf l'auteur et ceux qui l'ont coupé
select pg_temp.as_admin();
delete from notif_outbox;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000b4');
do $$ begin
  begin insert into member_prefs(member_id, muted_channels) values ('50000000-0000-0000-0000-0000000000a4', '{}');
    raise exception 'ÉCHEC: réglages d''une autre modifiés';
  exception when insufficient_privilege then raise notice 'ok - une joueuse ne touche pas les réglages d''une autre'; end;
end $$;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a4');
insert into member_prefs(member_id, muted_channels) values ('50000000-0000-0000-0000-0000000000a4', '{joueuses}');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000b4');
insert into messages(team_id, channel, body) values ('10000000-0000-0000-0000-000000000004','joueuses','RDV 9h');
select pg_temp.as_admin();
select pg_temp.check((select array_agg(user_id order by user_id)::text from notif_outbox)='{00000000-0000-0000-0000-0000000000c4}', 'notif à la coach seulement (auteur exclu, Léa a coupé le salon, parent exclu)');

-- 5. convocation → notification à la convoquée ; but → toute l'équipe
delete from notif_outbox;
insert into events(id,team_id,kind,opponent,is_home,starts_at,location) values
 ('60000000-0000-0000-0000-000000000004','10000000-0000-0000-0000-000000000004','match','Barlin',true,'2027-01-17 09:00+00','Simencourt');
insert into convocations(event_id, member_id) values ('60000000-0000-0000-0000-000000000004','50000000-0000-0000-0000-0000000000b4');
select pg_temp.check((select count(*) from notif_outbox where user_id='00000000-0000-0000-0000-0000000000b4' and url='/evenement/60000000-0000-0000-0000-000000000004')=1, 'convoquée prévenue');
delete from notif_outbox;
insert into match_sheets(event_id) values ('60000000-0000-0000-0000-000000000004');
insert into match_actions(event_id, side, kind, minute, member_id) values ('60000000-0000-0000-0000-000000000004','nous','but',10,'50000000-0000-0000-0000-0000000000b4');
select pg_temp.check((select count(*) from notif_outbox where title like '⚽%')=4, 'but annoncé à toute l''équipe');
select pg_temp.check((select body from notif_outbox limit 1) like '%1 - 0%', 'score dans la notification');

-- 6. relances : veille à 19h puis jour J à 8h, seulement sans réponse, une seule fois par créneau
delete from notif_outbox;
select planifier_relances('2027-01-16 19:05 Europe/Paris');
select pg_temp.check((select count(*) from notif_outbox where title like 'Rappel%')=1, 'relance de la veille');
select planifier_relances('2027-01-16 19:35 Europe/Paris');
select pg_temp.check((select count(*) from notif_outbox where title like 'Rappel%')=1, 'pas de doublon');
select planifier_relances('2027-01-17 08:10 Europe/Paris');
select pg_temp.check((select count(*) from notif_outbox where title like 'Rappel%')=2, 'relance du matin');
update convocations set status='presente' where event_id='60000000-0000-0000-0000-000000000004';
delete from notif_outbox;
update convocations set relance_veille_at = null, relance_jour_at = null;
select planifier_relances('2027-01-16 19:05 Europe/Paris');
select pg_temp.check((select count(*) from notif_outbox)=0, 'pas de relance si la joueuse a répondu');

-- 7. la file et les abonnements ne sont pas lisibles depuis l'appli
select pg_temp.as_user('00000000-0000-0000-0000-0000000000c4');
do $$ begin
  begin perform count(*) from notif_outbox; raise exception 'ÉCHEC: file lisible';
  exception when insufficient_privilege then raise notice 'ok - file de notifications inaccessible'; end;
end $$;
insert into push_subscriptions(endpoint, p256dh, auth) values ('https://push.example/abc','k','a');
select pg_temp.check((select count(*) from push_subscriptions)=1, 'on enregistre son propre abonnement');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a4');
select pg_temp.check((select count(*) from push_subscriptions)=0, 'on ne voit pas les abonnements des autres');
select pg_temp.as_admin();
