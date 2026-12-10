-- Tests club 4 : objectifs perso.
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
insert into auth.users(id,email) values ('00000000-0000-0000-0000-0000000c40c0','cc4@t'),('00000000-0000-0000-0000-0000000c40a1','ac4@t'),('00000000-0000-0000-0000-0000000c40a2','bc4@t');
insert into teams(id,name) values ('10000000-0000-0000-0000-0000000c40aa','Équipe C4');
insert into members(id,team_id,user_id,role,display_name) values
 ('50000000-0000-0000-0000-0000000c40c0','10000000-0000-0000-0000-0000000c40aa','00000000-0000-0000-0000-0000000c40c0','coach','Coach'),
 ('50000000-0000-0000-0000-0000000c40a1','10000000-0000-0000-0000-0000000c40aa','00000000-0000-0000-0000-0000000c40a1','joueuse','Léa'),
 ('50000000-0000-0000-0000-0000000c40a2','10000000-0000-0000-0000-0000000c40aa','00000000-0000-0000-0000-0000000c40a2','joueuse','Inès');

select pg_temp.as_user('00000000-0000-0000-0000-0000000c40a1');
insert into objectifs(member_id, texte, echeance) values ('50000000-0000-0000-0000-0000000c40a1', 'Réussir 20 jongles', '2027-03-01');
select pg_temp.fails($$insert into objectifs(member_id, texte) values ('50000000-0000-0000-0000-0000000c40a2', 'Pas à moi')$$, '42501', 'pas d''objectif pour une autre');
select pg_temp.as_user('00000000-0000-0000-0000-0000000c40a2');
select pg_temp.check((select count(*) from objectifs) = 0, 'les coéquipières ne voient pas mes objectifs');
select pg_temp.as_admin(); delete from notif_outbox;
select pg_temp.as_user('00000000-0000-0000-0000-0000000c40c0');
update objectifs set commentaire_coach = 'Super, travaille aussi le pied gauche' where member_id = '50000000-0000-0000-0000-0000000c40a1';
insert into objectifs(member_id, texte) values ('50000000-0000-0000-0000-0000000c40a1', 'Être à 8 entraînements sur 10');
select pg_temp.check((select count(*) from objectifs) = 2, 'le coach suit et propose');
select pg_temp.as_admin();
select pg_temp.check((select count(*) from notif_outbox where user_id = '00000000-0000-0000-0000-0000000c40a1') = 2, 'la joueuse est prévenue du mot et du nouvel objectif');
select pg_temp.as_user('00000000-0000-0000-0000-0000000c40a1');
update objectifs set atteint = true where texte = 'Réussir 20 jongles';
select pg_temp.check((select atteint from objectifs where texte = 'Réussir 20 jongles'), 'objectif atteint');
select pg_temp.as_admin();
select pg_temp.check((select count(*) from notif_outbox where user_id = '00000000-0000-0000-0000-0000000c40c0') = 1, 'le coach est prévenu quand un objectif est atteint');
