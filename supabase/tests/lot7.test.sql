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
-- Tests lot 7 : score en direct sur la page publique, rapport du coach.
insert into auth.users(id,email) values ('00000000-0000-0000-0000-0000000007c0','c7@t'),('00000000-0000-0000-0000-0000000007a1','a7@t');
insert into teams(id,name,public_slug,public_page) values ('10000000-0000-0000-0000-0000000007aa','Équipe 7','equipe-7',true);
insert into members(id,team_id,user_id,role,display_name) values
 ('50000000-0000-0000-0000-0000000007c0','10000000-0000-0000-0000-0000000007aa','00000000-0000-0000-0000-0000000007c0','coach','Coach'),
 ('50000000-0000-0000-0000-0000000007a1','10000000-0000-0000-0000-0000000007aa','00000000-0000-0000-0000-0000000007a1','joueuse','Léa Martin');
insert into events(id,team_id,kind,competition,opponent,is_home,starts_at,location) values
 ('20000000-0000-0000-0000-0000000007aa','10000000-0000-0000-0000-0000000007aa','match','championnat','Barlin AS',true,now() - interval '30 minutes','Simencourt');

select pg_temp.as_user(null);
select pg_temp.check((page_publique('equipe-7')->'direct') = 'null'::jsonb, 'pas de direct avant la feuille');

select pg_temp.as_user('00000000-0000-0000-0000-0000000007c0');
insert into match_sheets(event_id, status, period_started_at, duree) values ('20000000-0000-0000-0000-0000000007aa','premiere', now() - interval '20 minutes', 90);
insert into match_actions(event_id, side, kind, minute, member_id) values
 ('20000000-0000-0000-0000-0000000007aa','nous','but',12,'50000000-0000-0000-0000-0000000007a1'),
 ('20000000-0000-0000-0000-0000000007aa','adverse','but',15,null),
 ('20000000-0000-0000-0000-0000000007aa','nous','jaune',16,'50000000-0000-0000-0000-0000000007a1');

select pg_temp.as_user(null);
select pg_temp.check((page_publique('equipe-7')->'direct'->>'nous')::int = 1 and (page_publique('equipe-7')->'direct'->>'adverse')::int = 1, 'score en direct visible par les supporters');
select pg_temp.check(page_publique('equipe-7')->'direct'->>'statut' = 'premiere', 'statut du match');
select pg_temp.check(page_publique('equipe-7')->'direct'->'buts' = '[{"minute": 12, "nous": true, "nom": "Léa"}, {"minute": 15, "nous": false, "nom": null}]'::jsonb, 'buts avec le prénom seulement, sans les cartons');

-- Match terminé depuis plus de 3 h : plus de direct.
select pg_temp.as_admin();
update match_sheets set status = 'termine', updated_at = now() - interval '4 hours';
select pg_temp.as_user(null);
select pg_temp.check((page_publique('equipe-7')->'direct') = 'null'::jsonb, 'plus de direct longtemps après la fin');

-- Rapport du coach : réservé au staff.
select pg_temp.as_user('00000000-0000-0000-0000-0000000007c0');
insert into match_rapports(event_id, points_forts, a_travailler, notes) values ('20000000-0000-0000-0000-0000000007aa','Pressing haut','Relances courtes','Léa très bien');
select pg_temp.check((select count(*) from match_rapports) = 1, 'le coach écrit son rapport');
select pg_temp.as_user('00000000-0000-0000-0000-0000000007a1');
select pg_temp.check((select count(*) from match_rapports) = 0, 'une joueuse ne voit pas le rapport');
select pg_temp.fails($$insert into match_rapports(event_id, notes) values ('20000000-0000-0000-0000-0000000007aa','x')$$, '42501', 'une joueuse n''écrit pas de rapport');
