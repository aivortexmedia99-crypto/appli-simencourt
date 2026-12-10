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
-- Tests lot 6 : licences et certificats, matériel prêté, commandes de tenues.
insert into auth.users(id,email) values ('00000000-0000-0000-0000-0000000006c0','c6@t'),('00000000-0000-0000-0000-0000000006a1','a6@t'),('00000000-0000-0000-0000-0000000006a2','b6@t');
insert into teams(id,name) values ('10000000-0000-0000-0000-0000000006aa','Équipe 6');
insert into members(id,team_id,user_id,role,display_name) values
 ('50000000-0000-0000-0000-0000000006c0','10000000-0000-0000-0000-0000000006aa','00000000-0000-0000-0000-0000000006c0','coach','Coach'),
 ('50000000-0000-0000-0000-0000000006a1','10000000-0000-0000-0000-0000000006aa','00000000-0000-0000-0000-0000000006a1','joueuse','Léa'),
 ('50000000-0000-0000-0000-0000000006a2','10000000-0000-0000-0000-0000000006aa','00000000-0000-0000-0000-0000000006a2','joueuse','Inès');

-- Licences : chacune la sienne, le coach voit tout, les autres joueuses rien.
select pg_temp.as_user('00000000-0000-0000-0000-0000000006a1');
insert into licences(member_id, numero, certificat_jusquau) values ('50000000-0000-0000-0000-0000000006a1', '2547896321', current_date + 30);
select pg_temp.fails($$insert into licences(member_id, numero) values ('50000000-0000-0000-0000-0000000006a2', '1')$$, '42501', 'pas la licence d''une autre');
select pg_temp.as_user('00000000-0000-0000-0000-0000000006a2');
select pg_temp.check((select count(*) from licences) = 0, 'une joueuse ne voit pas les licences des autres');
select pg_temp.as_user('00000000-0000-0000-0000-0000000006c0');
select pg_temp.check((select count(*) from licences) = 1, 'le coach voit les licences');
update licences set validee = true where member_id = '50000000-0000-0000-0000-0000000006a1';
select pg_temp.check((select validee from licences where member_id = '50000000-0000-0000-0000-0000000006a1'), 'le coach valide la licence');
-- Rappel automatique 30 jours avant la fin du certificat (joueuse + coach).
select pg_temp.as_admin();
delete from notif_outbox;
select private.rappeler_certificats();
select pg_temp.check((select count(*) from notif_outbox where title ilike '%certificat%') = 2, 'rappel certificat à J-30 pour la joueuse et le coach');

-- Matériel : le coach prête, tout le monde voit, une joueuse ne modifie pas.
select pg_temp.as_user('00000000-0000-0000-0000-0000000006c0');
insert into materiel(id, team_id, nom, categorie, detenteur) values ('60000000-0000-0000-0000-0000000006aa','10000000-0000-0000-0000-0000000006aa','Jeu de maillots domicile','maillots','50000000-0000-0000-0000-0000000006a1');
select pg_temp.check((select depuis from materiel) = current_date, 'date du prêt enregistrée');
select pg_temp.as_user('00000000-0000-0000-0000-0000000006a2');
select pg_temp.check((select count(*) from materiel) = 1, 'les joueuses voient le matériel');
update materiel set detenteur = null;
select pg_temp.check((select detenteur from materiel) is not null, 'une joueuse ne change pas le matériel');

-- Commandes de tenues.
select pg_temp.as_user('00000000-0000-0000-0000-0000000006c0');
insert into tenue_campagnes(id, team_id, titre, date_limite) values ('70000000-0000-0000-0000-0000000006aa','10000000-0000-0000-0000-0000000006aa','Survêtements 2027', current_date + 10);
insert into tenue_articles(id, campagne_id, nom, prix_cents) values ('71000000-0000-0000-0000-0000000006aa','70000000-0000-0000-0000-0000000006aa','Survêtement',4500);
select pg_temp.as_user('00000000-0000-0000-0000-0000000006a1');
insert into tenue_commandes(article_id, member_id, taille, quantite, flocage) values ('71000000-0000-0000-0000-0000000006aa','50000000-0000-0000-0000-0000000006a1','M',1,'LÉA 9');
select pg_temp.fails($$insert into tenue_commandes(article_id, member_id, taille, quantite) values ('71000000-0000-0000-0000-0000000006aa','50000000-0000-0000-0000-0000000006a2','M',1)$$, '42501', 'pas de commande pour une autre');
select pg_temp.fails($$insert into tenue_commandes(article_id, member_id, taille, quantite) values ('71000000-0000-0000-0000-0000000006aa','50000000-0000-0000-0000-0000000006a1','XXXXL',1)$$, '23514', 'taille inconnue refusée');
select pg_temp.as_user('00000000-0000-0000-0000-0000000006a2');
select pg_temp.check((select count(*) from tenue_commandes) = 0, 'une joueuse ne voit pas les commandes des autres');
select pg_temp.check((select count(*) from tenue_articles) = 1, 'les articles sont visibles');
-- Campagne close : plus de commande.
select pg_temp.as_admin();
update tenue_campagnes set date_limite = current_date - 1;
select pg_temp.as_user('00000000-0000-0000-0000-0000000006a2');
select pg_temp.fails($$insert into tenue_commandes(article_id, member_id, taille, quantite) values ('71000000-0000-0000-0000-0000000006aa','50000000-0000-0000-0000-0000000006a2','S',1)$$, '42501', 'commande refusée après la date limite');
select pg_temp.as_user('00000000-0000-0000-0000-0000000006c0');
select pg_temp.check((select count(*) from tenue_commandes) = 1, 'le coach voit toutes les commandes');
