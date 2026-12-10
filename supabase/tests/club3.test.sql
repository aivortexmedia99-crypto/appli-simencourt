-- Tests club 3 : reçus, actus, lettre aux supporters.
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
insert into auth.users(id,email) values ('00000000-0000-0000-0000-0000000c30c0','cc3@t'),('00000000-0000-0000-0000-0000000c30a1','ac3@t'),('00000000-0000-0000-0000-0000000c30a2','bc3@t'),('00000000-0000-0000-0000-0000000c30d1','dc3@t');
insert into teams(id,name,public_slug,public_page) values ('10000000-0000-0000-0000-0000000c30aa','Équipe C3','equipe-c3',true);
insert into members(id,team_id,user_id,role,display_name,bureau) values
 ('50000000-0000-0000-0000-0000000c30c0','10000000-0000-0000-0000-0000000c30aa','00000000-0000-0000-0000-0000000c30c0','coach','Coach',null),
 ('50000000-0000-0000-0000-0000000c30a1','10000000-0000-0000-0000-0000000c30aa','00000000-0000-0000-0000-0000000c30a1','joueuse','Léa Martin',null),
 ('50000000-0000-0000-0000-0000000c30a2','10000000-0000-0000-0000-0000000c30aa','00000000-0000-0000-0000-0000000c30a2','joueuse','Inès',null),
 ('50000000-0000-0000-0000-0000000c30d1','10000000-0000-0000-0000-0000000c30aa','00000000-0000-0000-0000-0000000c30d1','parent','Marie Président','president');
insert into cotisation_settings(team_id, saison, montant_cents) values ('10000000-0000-0000-0000-0000000c30aa','2026-2027',9000);
insert into payments(id, team_id, member_id, montant_cents, methode, paid_on) values ('80000000-0000-0000-0000-0000000c30aa','10000000-0000-0000-0000-0000000c30aa','50000000-0000-0000-0000-0000000c30a1',9000,'cheque','2026-10-01');

-- Reçu : la joueuse et le coach, pas les coéquipières.
select pg_temp.as_user('00000000-0000-0000-0000-0000000c30a1');
select pg_temp.check((recu('80000000-0000-0000-0000-0000000c30aa')->>'joueuse') = 'Léa Martin', 'la joueuse a son reçu');
select pg_temp.check((recu('80000000-0000-0000-0000-0000000c30aa')->>'president') = 'Marie Président', 'signé par le président');
select pg_temp.check((recu('80000000-0000-0000-0000-0000000c30aa')->>'numero') like 'R2026-%', 'numéro de reçu');
select pg_temp.as_user('00000000-0000-0000-0000-0000000c30a2');
select pg_temp.fails($$select recu('80000000-0000-0000-0000-0000000c30aa')$$, 'recu_introuvable', 'une coéquipière ne voit pas le reçu');
select pg_temp.as_user('00000000-0000-0000-0000-0000000c30c0');
select pg_temp.check((recu('80000000-0000-0000-0000-0000000c30aa')->>'montant_cents')::int = 9000, 'le coach aussi');

-- Actus : le coach publie, l'équipe lit, la page publique affiche les publiées.
insert into actus(team_id, titre, texte) values ('10000000-0000-0000-0000-0000000c30aa', 'Tournoi de Noël', 'Venez nombreux samedi !');
insert into actus(team_id, titre, texte, publiee) values ('10000000-0000-0000-0000-0000000c30aa', 'Brouillon', 'Pas encore', false);
select pg_temp.as_user('00000000-0000-0000-0000-0000000c30a1');
select pg_temp.fails($$insert into actus(team_id, titre, texte) values ('10000000-0000-0000-0000-0000000c30aa', 'x', 'y')$$, '42501', 'une joueuse ne publie pas');
select pg_temp.check((select count(*) from actus) = 1, 'l''équipe ne voit pas les brouillons');
select pg_temp.as_user(null);
select pg_temp.check(jsonb_array_length(page_publique('equipe-c3')->'actus') = 1, 'page publique : actus publiées');

-- Lettre : inscription sans compte, désinscription par jeton, envoi réservé au service.
select s_abonner('equipe-c3', 'Fan@Mail.fr', true);
select s_abonner('equipe-c3', 'fan@mail.fr', true);
select pg_temp.fails($$select s_abonner('equipe-c3', 'pas-un-mail', true)$$, 'email_invalide', 'e-mail invalide');
select pg_temp.fails($$select s_abonner('equipe-c3', 'a@b.fr', false)$$, 'consentement_requis', 'consentement obligatoire');
select pg_temp.fails($$select * from abonnes$$, '42501', 'liste invisible au public');
select pg_temp.as_admin();
select pg_temp.check((select count(*) from abonnes) = 1, 'pas de doublon, e-mail en minuscules');
select pg_temp.as_user('00000000-0000-0000-0000-0000000c30c0');
select pg_temp.check(nb_abonnes('10000000-0000-0000-0000-0000000c30aa') = 1, 'le coach voit le nombre');
select pg_temp.fails($$select * from abonnes$$, '42501', 'le coach ne voit pas les adresses');
insert into lettres(id, team_id, sujet, contenu) values ('90000000-0000-0000-0000-0000000c30aa', '10000000-0000-0000-0000-0000000c30aa', 'Les news de décembre', 'Bonjour à tous');
select pg_temp.fails($$select lettre_a_envoyer('90000000-0000-0000-0000-0000000c30aa', '00000000-0000-0000-0000-0000000c30c0')$$, '42501', 'préparation réservée au serveur');
select pg_temp.as_admin();
select pg_temp.check(jsonb_array_length(lettre_a_envoyer('90000000-0000-0000-0000-0000000c30aa', '00000000-0000-0000-0000-0000000c30c0')->'abonnes') = 1, 'le serveur prépare l''envoi pour un coach');
select pg_temp.fails($$select lettre_a_envoyer('90000000-0000-0000-0000-0000000c30aa', '00000000-0000-0000-0000-0000000c30a1')$$, 'reserve_au_coach', 'pas pour une joueuse');
select lettre_envoyee('90000000-0000-0000-0000-0000000c30aa', 1);
select pg_temp.fails($$select lettre_a_envoyer('90000000-0000-0000-0000-0000000c30aa', '00000000-0000-0000-0000-0000000c30c0')$$, 'deja_envoyee', 'pas d''envoi en double');
select set_config('t.jeton', (select jeton::text from abonnes limit 1), false);
select pg_temp.as_user(null);
select se_desabonner(current_setting('t.jeton')::uuid);
select pg_temp.as_admin();
select pg_temp.check((select count(*) from abonnes) = 0, 'adresse effacée');
