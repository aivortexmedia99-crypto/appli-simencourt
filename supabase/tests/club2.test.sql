-- Tests club 2 : parrainage.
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
insert into auth.users(id,email) values ('00000000-0000-0000-0000-0000000c20c0','cc2@t'),('00000000-0000-0000-0000-0000000c20a1','ac2@t'),('00000000-0000-0000-0000-0000000c20a2','bc2@t');
insert into teams(id,name,public_slug,public_page) values ('10000000-0000-0000-0000-0000000c20aa','Équipe C2','equipe-c2',true),('10000000-0000-0000-0000-0000000c20bb','Autre C2','autre-c2',true);
insert into members(id,team_id,user_id,role,display_name) values
 ('50000000-0000-0000-0000-0000000c20c0','10000000-0000-0000-0000-0000000c20aa','00000000-0000-0000-0000-0000000c20c0','coach','Coach'),
 ('50000000-0000-0000-0000-0000000c20a1','10000000-0000-0000-0000-0000000c20aa','00000000-0000-0000-0000-0000000c20a1','joueuse','Léa Martin'),
 ('50000000-0000-0000-0000-0000000c20a2','10000000-0000-0000-0000-0000000c20bb','00000000-0000-0000-0000-0000000c20a2','joueuse','Autre');

-- Une amie postule via le lien de Léa (sans compte).
select pg_temp.as_admin(); delete from notif_outbox;
select pg_temp.as_user(null);
select postuler('equipe-c2', 'Camille', '', '06 12 34 56 78', 'Milieu', '', true, '50000000-0000-0000-0000-0000000c20a1');
select postuler('equipe-c2', 'Zoé', '', '06 12 34 56 79', '', '', true, '50000000-0000-0000-0000-0000000c20a2');
select postuler('equipe-c2', 'Jade', '', '06 12 34 56 70', '', '', true);
select pg_temp.as_admin();
select pg_temp.check((select marraine_id from candidatures where prenom = 'Camille') = '50000000-0000-0000-0000-0000000c20a1', 'la marraine est enregistrée');
select pg_temp.check((select marraine_id from candidatures where prenom = 'Zoé') is null, 'une marraine d''une autre équipe est ignorée');
select pg_temp.check((select count(*) from notif_outbox where user_id = '00000000-0000-0000-0000-0000000c20a1') = 1, 'la marraine est prévenue');

-- Le compteur : visible par l'équipe, la filleule ne compte qu'une fois accueillie (traitée).
select pg_temp.as_user('00000000-0000-0000-0000-0000000c20a1');
select pg_temp.check((select count(*) from marraines('10000000-0000-0000-0000-0000000c20aa')) = 0, 'pas encore de filleule accueillie');
select pg_temp.check((select en_attente from mon_parrainage('10000000-0000-0000-0000-0000000c20aa')) = 1, 'Léa voit une demande en attente');
select pg_temp.as_user('00000000-0000-0000-0000-0000000c20c0');
update candidatures set traitee = true where prenom = 'Camille';
select pg_temp.as_user('00000000-0000-0000-0000-0000000c20a1');
select pg_temp.check((select n from marraines('10000000-0000-0000-0000-0000000c20aa') where member_id = '50000000-0000-0000-0000-0000000c20a1') = 1, 'Léa est marraine');
select pg_temp.check((select accueillies from mon_parrainage('10000000-0000-0000-0000-0000000c20aa')) = 1, 'compteur personnel');
select pg_temp.as_user('00000000-0000-0000-0000-0000000c20a2');
select pg_temp.check((select count(*) from marraines('10000000-0000-0000-0000-0000000c20aa')) = 0, 'hors équipe : rien');
