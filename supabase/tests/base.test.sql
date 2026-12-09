-- Tests de l'étape 1 : invitations, droits (RLS), réponses en un clic, horaires.
-- Chaque test lève une exception en cas d'échec (psql s'arrête : ON_ERROR_STOP).
create or replace function pg_temp.as_user(u uuid) returns void language plpgsql as $$
begin
  if u is null then
    perform set_config('role', 'anon', false);
    perform set_config('request.jwt.claim.sub', '', false);
  else
    perform set_config('role', 'authenticated', false);
    perform set_config('request.jwt.claim.sub', u::text, false);
  end if;
end $$;
create or replace function pg_temp.as_admin() returns void language plpgsql as $$
begin perform set_config('role', 'postgres', false); perform set_config('request.jwt.claim.sub', '', false); end $$;
create or replace function pg_temp.check(ok boolean, name text) returns void language plpgsql as $$
begin if ok is not true then raise exception 'ÉCHEC: %', name; end if; raise notice 'ok - %', name; end $$;

-- Utilisateurs : c=coach, a=joueuse A, b=joueuse B, d=parent, e=étranger
insert into auth.users(id,email) values
 ('00000000-0000-0000-0000-00000000000c','coach@t'),
 ('00000000-0000-0000-0000-00000000000a','a@t'),
 ('00000000-0000-0000-0000-00000000000b','b@t'),
 ('00000000-0000-0000-0000-00000000000d','parent@t'),
 ('00000000-0000-0000-0000-00000000000e','etranger@t');

insert into teams(id,name) values ('10000000-0000-0000-0000-000000000001','Simencourt Féminin FC');
insert into invites(token,team_id,role) values
 ('inv-coach','10000000-0000-0000-0000-000000000001','coach'),
 ('inv-joueuse','10000000-0000-0000-0000-000000000001','joueuse'),
 ('inv-parent','10000000-0000-0000-0000-000000000001','parent');
insert into invites(token,team_id,role,expires_at) values
 ('inv-expiree','10000000-0000-0000-0000-000000000001','joueuse', now() - interval '1 day');
insert into invites(token,team_id,role,max_uses,uses) values
 ('inv-epuisee','10000000-0000-0000-0000-000000000001','joueuse', 3, 3);

-- 1. accept_invite valide
select pg_temp.as_user('00000000-0000-0000-0000-00000000000c');
select accept_invite('inv-coach','Le Coach');
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
select accept_invite('inv-joueuse','Léa M.');
select pg_temp.as_user('00000000-0000-0000-0000-00000000000b');
select accept_invite('inv-joueuse','Chloé D.');
select pg_temp.as_user('00000000-0000-0000-0000-00000000000d');
select accept_invite('inv-parent','Parent de Léa');
select pg_temp.as_admin();
select pg_temp.check((select role::text from members where user_id='00000000-0000-0000-0000-00000000000a')='joueuse', 'accept_invite donne le rôle de l''invitation');
select pg_temp.check((select uses from invites where token='inv-joueuse')=2, 'accept_invite incrémente uses');

-- 2. invitation expirée / épuisée
select pg_temp.as_user('00000000-0000-0000-0000-00000000000e');
do $$ begin
  begin perform accept_invite('inv-expiree','X'); raise exception 'pas_d_erreur';
  exception when others then if sqlerrm <> 'invite_invalide' then raise exception 'ÉCHEC: expirée → %', sqlerrm; end if; end;
  begin perform accept_invite('inv-epuisee','X'); raise exception 'pas_d_erreur';
  exception when others then if sqlerrm <> 'invite_invalide' then raise exception 'ÉCHEC: épuisée → %', sqlerrm; end if; end;
  raise notice 'ok - invitation expirée ou épuisée refusée (invite_invalide)';
end $$;
select pg_temp.as_admin();
select pg_temp.check(not exists(select 1 from members where user_id='00000000-0000-0000-0000-00000000000e'), 'étranger non ajouté');

-- 3. seuls les coachs créent des événements
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
do $$ begin
  begin
    insert into events(team_id,kind,starts_at,location) values ('10000000-0000-0000-0000-000000000001','entrainement',now()+interval '1 day','Stade');
    raise exception 'ÉCHEC: une joueuse a créé un événement';
  exception when insufficient_privilege then raise notice 'ok - joueuse ne peut pas créer d''événement'; end;
end $$;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000d');
do $$ begin
  begin
    insert into events(team_id,kind,starts_at,location) values ('10000000-0000-0000-0000-000000000001','entrainement',now()+interval '1 day','Stade');
    raise exception 'ÉCHEC: un parent a créé un événement';
  exception when insufficient_privilege then raise notice 'ok - parent ne peut pas créer d''événement'; end;
end $$;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000c');
insert into events(id,team_id,kind,competition,opponent,is_home,starts_at,location)
 values ('20000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001','match','championnat','Labourse RC',false, now()+interval '3 days','Stade de Labourse');
insert into events(id,team_id,kind,competition,opponent,is_home,starts_at,location)
 values ('20000000-0000-0000-0000-000000000002','10000000-0000-0000-0000-000000000001','match','amical','Salomé AS',true, now()-interval '1 hour','Simencourt');
select pg_temp.check(true, 'coach crée des événements');

-- coach convoque A et B aux deux matchs
insert into convocations(event_id, member_id)
 select e.id, m.id from events e cross join members m where m.role='joueuse';
select pg_temp.check((select count(*) from convocations)=4, 'coach convoque');

-- 4. un parent ne peut pas convoquer
select pg_temp.as_user('00000000-0000-0000-0000-00000000000d');
do $$ begin
  begin
    insert into convocations(event_id, member_id) values ('20000000-0000-0000-0000-000000000001', (select id from members_public where display_name='Léa M.'));
    raise exception 'ÉCHEC: un parent a convoqué';
  exception when insufficient_privilege then raise notice 'ok - parent ne peut pas convoquer'; end;
end $$;

-- 5. étranger ne voit rien
select pg_temp.as_user('00000000-0000-0000-0000-00000000000e');
select pg_temp.check((select count(*) from events)=0, 'étranger ne voit aucun événement');
select pg_temp.check((select count(*) from members_public)=0, 'étranger ne voit aucun membre');

-- 6. membre voit son équipe
select pg_temp.as_user('00000000-0000-0000-0000-00000000000d');
select pg_temp.check((select count(*) from events)=2, 'parent voit le calendrier');

-- 7. réponse en un clic (sans session) : ne change que SA convocation
select pg_temp.as_admin();
create temp table toks as
 select c.id, c.response_token, m.display_name, c.event_id from convocations c join members m on m.id=c.member_id;
grant select on toks to anon, authenticated;
select pg_temp.as_user(null);
select respond_convocation((select response_token from toks where display_name='Léa M.' and event_id='20000000-0000-0000-0000-000000000001'), 'presente');
select pg_temp.as_admin();
select pg_temp.check((select status::text from convocations c join toks t on t.id=c.id where t.display_name='Léa M.' and t.event_id='20000000-0000-0000-0000-000000000001')='presente', 'réponse enregistrée');
select pg_temp.check((select status::text from convocations c join toks t on t.id=c.id where t.display_name='Chloé D.' and t.event_id='20000000-0000-0000-0000-000000000001')='en_attente', 'l''autre convocation est inchangée');
select pg_temp.check((select responded_at is not null from convocations c join toks t on t.id=c.id where t.display_name='Léa M.' and t.event_id='20000000-0000-0000-0000-000000000001'), 'responded_at rempli');

-- 8. après le coup d'envoi : match_commence
select pg_temp.as_user(null);
do $$ begin
  begin perform respond_convocation((select response_token from toks where display_name='Léa M.' and event_id='20000000-0000-0000-0000-000000000002'), 'absente');
    raise exception 'pas_d_erreur';
  exception when others then if sqlerrm <> 'match_commence' then raise exception 'ÉCHEC: après coup d''envoi → %', sqlerrm; end if; end;
  begin perform respond_convocation('jeton-bidon', 'absente'); raise exception 'pas_d_erreur';
  exception when others then if sqlerrm <> 'convocation_introuvable' then raise exception 'ÉCHEC: jeton bidon → %', sqlerrm; end if; end;
  raise notice 'ok - match_commence et jeton inconnu refusés';
end $$;

-- 9. la joueuse répond depuis l'appli à SA convocation, pas à celle d'une autre
select pg_temp.as_user('00000000-0000-0000-0000-00000000000b');
update convocations set status='absente' where id=(select id from toks where display_name='Chloé D.' and event_id='20000000-0000-0000-0000-000000000001');
update convocations set status='absente' where id=(select id from toks where display_name='Léa M.' and event_id='20000000-0000-0000-0000-000000000001');
select pg_temp.as_admin();
select pg_temp.check((select status::text from convocations where id=(select id from toks where display_name='Chloé D.' and event_id='20000000-0000-0000-0000-000000000001'))='absente', 'joueuse met à jour sa convocation');
select pg_temp.check((select status::text from convocations where id=(select id from toks where display_name='Léa M.' and event_id='20000000-0000-0000-0000-000000000001'))='presente', 'joueuse ne touche pas la convocation d''une autre');

-- 10. décalage d'horaire : réponses gardées, horaire_modifie
select pg_temp.as_user('00000000-0000-0000-0000-00000000000c');
update events set starts_at = starts_at + interval '2 hours' where id='20000000-0000-0000-0000-000000000001';
select pg_temp.as_admin();
select pg_temp.check((select bool_and(horaire_modifie) from convocations where event_id='20000000-0000-0000-0000-000000000001'), 'horaire_modifie après décalage');
select pg_temp.check((select status::text from convocations where id=(select id from toks where display_name='Léa M.' and event_id='20000000-0000-0000-0000-000000000001'))='presente', 'réponse conservée après décalage');

-- 11. téléphones : visibles du coach seulement
update members set phone='0600000000' where display_name='Léa M.';
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
select pg_temp.check(not exists(select 1 from information_schema.columns where table_name='members_public' and column_name='phone'), 'members_public sans téléphone');
do $$ begin
  begin perform phone from members limit 1; raise exception 'ÉCHEC: téléphone lisible par une joueuse';
  exception when insufficient_privilege then raise notice 'ok - joueuse ne lit pas les téléphones'; end;
end $$;
select pg_temp.check((select count(*) from members_public)=4, 'joueuse voit les membres de l''équipe');
select pg_temp.check((select count(*) from team_phones('10000000-0000-0000-0000-000000000001'))=0, 'joueuse n''obtient aucun téléphone par la fonction');
select pg_temp.as_user('00000000-0000-0000-0000-00000000000e');
select pg_temp.check((select count(*) from members_public)=0, 'étranger ne voit pas les membres (vue sans contournement)');
select pg_temp.as_user('00000000-0000-0000-0000-00000000000c');
select pg_temp.check((select phone from team_phones('10000000-0000-0000-0000-000000000001') where display_name='Léa M.')='0600000000', 'coach voit les téléphones');

-- 12. les jetons de réponse ne sont lisibles par personne côté appli (sinon on répond pour une autre)
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
do $$ begin
  begin perform response_token from convocations limit 1; raise exception 'ÉCHEC: jeton lisible';
  exception when insufficient_privilege then raise notice 'ok - jetons de réponse illisibles'; end;
end $$;
select pg_temp.check((select count(*) from (select id, status from convocations) x)=4, 'joueuse lit les statuts de l''équipe');

-- 13. gestion des rôles par le coach
select pg_temp.as_admin();
select pg_temp.as_user('00000000-0000-0000-0000-00000000000c');
update members set role = 'arbitre' where display_name = 'Chloé D.';
select pg_temp.as_admin();
select pg_temp.check((select role::text from members where display_name='Chloé D.')='arbitre', 'coach change le rôle d''un membre');
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
update members set role = 'coach' where display_name = 'Léa M.';
select pg_temp.as_admin();
select pg_temp.check((select role::text from members where display_name='Léa M.')='joueuse', 'une joueuse ne peut pas se promouvoir coach');
-- le dernier coach ne peut pas se rétrograder ni être retiré
select pg_temp.as_user('00000000-0000-0000-0000-00000000000c');
do $$ begin
  begin update members set role = 'joueuse' where display_name = 'Le Coach'; raise exception 'pas_d_erreur';
  exception when others then if sqlerrm <> 'dernier_coach' then raise exception 'ÉCHEC: rétrograder dernier coach → %', sqlerrm; end if; end;
  begin delete from members where display_name = 'Le Coach'; raise exception 'pas_d_erreur';
  exception when others then if sqlerrm <> 'dernier_coach' then raise exception 'ÉCHEC: retirer dernier coach → %', sqlerrm; end if; end;
  raise notice 'ok - le dernier coach est protégé';
end $$;
-- avec deux coachs, on peut en rétrograder un
update members set role = 'coach' where display_name = 'Léa M.';
update members set role = 'joueuse' where display_name = 'Le Coach';
select pg_temp.as_admin();
select pg_temp.check((select count(*) from members where role='coach')=1, 'rétrograder un coach quand il en reste un autre');

-- 14. sécurité : la vue members_public respecte les droits de l'utilisateur, fonctions internes hors API
select pg_temp.as_admin();
select pg_temp.check((select coalesce(reloptions::text, '') like '%security_invoker=true%' from pg_class where relname='members_public'), 'vue en security_invoker');
select pg_temp.check(not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace
  where n.nspname='public' and p.proname in ('my_role','is_my_member','event_team','competition_team','can_score')), 'fonctions internes sorties du schéma public');
-- 15. textes trop longs refusés par la base (Léa est coach depuis le test 13)
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
do $$ begin
  begin insert into events(team_id,kind,starts_at,location) values ('10000000-0000-0000-0000-000000000001','entrainement',now(),repeat('x',300));
    raise exception 'ÉCHEC: lieu de 300 caractères accepté';
  exception when check_violation then raise notice 'ok - texte trop long refusé'; end;
end $$;
select pg_temp.as_admin();
