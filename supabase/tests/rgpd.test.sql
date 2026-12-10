-- Tests RGPD : accord, quitter l équipe, supprimer son compte.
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
insert into auth.users(id,email) values ('00000000-0000-0000-0000-0000000e90c0','cd1@t'),('00000000-0000-0000-0000-0000000e90a1','ad1@t'),('00000000-0000-0000-0000-0000000e90a2','bd1@t');
insert into teams(id,name) values ('10000000-0000-0000-0000-0000000e90aa','Équipe D1');
insert into members(id,team_id,user_id,role,display_name) values
 ('50000000-0000-0000-0000-0000000e90c0','10000000-0000-0000-0000-0000000e90aa','00000000-0000-0000-0000-0000000e90c0','coach','Coach'),
 ('50000000-0000-0000-0000-0000000e90a1','10000000-0000-0000-0000-0000000e90aa','00000000-0000-0000-0000-0000000e90a1','joueuse','Léa Martin'),
 ('50000000-0000-0000-0000-0000000e90a2','10000000-0000-0000-0000-0000000e90aa','00000000-0000-0000-0000-0000000e90a2','joueuse','Inès');
insert into payments(team_id, member_id, montant_cents, methode, paid_on) values ('10000000-0000-0000-0000-0000000e90aa','50000000-0000-0000-0000-0000000e90a1',9000,'cheque','2026-10-01');
insert into blessures(member_id, zone) values ('50000000-0000-0000-0000-0000000e90a1','genou');

-- Accord : chacune le sien, version enregistrée.
select pg_temp.as_user('00000000-0000-0000-0000-0000000e90a1');
select pg_temp.check(ma_version_confidentialite() is null, 'pas encore d''accord');
select accepter_confidentialite(1);
select pg_temp.check(ma_version_confidentialite() = 1, 'accord enregistré');
select pg_temp.as_user('00000000-0000-0000-0000-0000000e90a2');
select pg_temp.check(ma_version_confidentialite() is null, 'l''accord est personnel');

-- Quitter l'équipe : ses données partent, la trésorerie garde le paiement.
select pg_temp.as_user('00000000-0000-0000-0000-0000000e90a1');
select quitter_equipe('10000000-0000-0000-0000-0000000e90aa');
select pg_temp.as_admin();
select pg_temp.check(not exists (select 1 from members where id = '50000000-0000-0000-0000-0000000e90a1'), 'elle a quitté l''équipe');
select pg_temp.check(not exists (select 1 from blessures where member_id = '50000000-0000-0000-0000-0000000e90a1'), 'ses données de santé sont effacées');
select pg_temp.check((select payeur_nom from payments where team_id = '10000000-0000-0000-0000-0000000e90aa') = 'Léa Martin' and (select member_id from payments where team_id = '10000000-0000-0000-0000-0000000e90aa') is null, 'le paiement reste en trésorerie, avec son nom');
select pg_temp.check((select coalesce(sum(montant_cents),0) from payments where team_id = '10000000-0000-0000-0000-0000000e90aa') = 9000, 'total de trésorerie inchangé');

-- Le dernier coach ne peut pas partir.
select pg_temp.as_user('00000000-0000-0000-0000-0000000e90c0');
select pg_temp.fails($$select quitter_equipe('10000000-0000-0000-0000-0000000e90aa')$$, 'dernier_coach', 'le dernier coach doit d''abord passer la main');
select pg_temp.fails($$select supprimer_mon_compte()$$, 'dernier_coach', 'idem pour supprimer son compte');

-- Supprimer son compte : plus de membre, plus d'utilisateur, plus d'accord.
select pg_temp.as_user('00000000-0000-0000-0000-0000000e90a2');
select accepter_confidentialite(1);
select supprimer_mon_compte();
select pg_temp.as_admin();
select pg_temp.check(not exists (select 1 from auth.users where id = '00000000-0000-0000-0000-0000000e90a2'), 'compte supprimé');
select pg_temp.check(not exists (select 1 from members where user_id = '00000000-0000-0000-0000-0000000e90a2'), 'plus membre');
select pg_temp.check(not exists (select 1 from consentements where user_id = '00000000-0000-0000-0000-0000000e90a2'), 'accord effacé');
