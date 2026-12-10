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
-- Tests lot 9 : sponsors, recrutement, calendrier public complet.
insert into auth.users(id,email) values ('00000000-0000-0000-0000-0000000009c0','c9@t'),('00000000-0000-0000-0000-0000000009a1','a9@t');
insert into teams(id,name,public_slug,public_page) values ('10000000-0000-0000-0000-0000000009aa','Équipe 9','equipe-9',true),('10000000-0000-0000-0000-0000000009ab','Fermée','fermee',false);
insert into members(id,team_id,user_id,role,display_name) values
 ('50000000-0000-0000-0000-0000000009c0','10000000-0000-0000-0000-0000000009aa','00000000-0000-0000-0000-0000000009c0','coach','Coach'),
 ('50000000-0000-0000-0000-0000000009a1','10000000-0000-0000-0000-0000000009aa','00000000-0000-0000-0000-0000000009a1','joueuse','Léa');

-- Sponsors : le coach les gère, ils apparaissent sur la page publique.
select pg_temp.as_user('00000000-0000-0000-0000-0000000009c0');
insert into sponsors(team_id, nom, url, logo_path, ordre) values ('10000000-0000-0000-0000-0000000009aa','Boulangerie Dupont','https://dupont.fr','10000000-0000-0000-0000-0000000009aa/dupont.png',1);
select pg_temp.fails($$insert into sponsors(team_id, nom, url) values ('10000000-0000-0000-0000-0000000009aa','X','javascript:alert(1)')$$, '23514', 'lien de sponsor en https seulement');
select pg_temp.as_user('00000000-0000-0000-0000-0000000009a1');
select pg_temp.fails($$insert into sponsors(team_id, nom) values ('10000000-0000-0000-0000-0000000009aa','X')$$, '42501', 'une joueuse n''ajoute pas de sponsor');
select pg_temp.as_user(null);
select pg_temp.check(page_publique('equipe-9')->'sponsors'->0->>'nom' = 'Boulangerie Dupont', 'sponsors sur la page publique');

-- Calendrier public : tous les matchs à venir, pas seulement les 6 prochains.
select pg_temp.as_admin();
insert into events(team_id,kind,competition,opponent,is_home,starts_at,location)
  select '10000000-0000-0000-0000-0000000009aa','match','championnat','Adversaire ' || i, i % 2 = 0, now() + (i || ' weeks')::interval, 'Stade' from generate_series(1, 9) i;
insert into events(team_id,kind,starts_at,location) values ('10000000-0000-0000-0000-0000000009aa','entrainement', now() + interval '1 day','Stade');
select pg_temp.as_user(null);
select pg_temp.check(jsonb_array_length(page_publique('equipe-9')->'a_venir') = 9, 'les 9 matchs à venir, sans les entraînements');

-- Recrutement : n'importe qui peut postuler depuis la page publique.
select pg_temp.as_admin(); delete from notif_outbox;
select pg_temp.as_user(null);
select postuler('equipe-9', 'Camille', 'Petit', '06 12 34 56 78', 'Milieu', 'J''ai joué 2 ans à Arras', true);
select pg_temp.fails($$select postuler('equipe-9', 'Camille', 'Petit', '06 12 34 56 78', 'Milieu', '', false)$$, 'consentement_requis', 'consentement obligatoire');
select pg_temp.fails($$select postuler('equipe-9', 'Camille', 'Petit', 'pas un contact', 'Milieu', '', true)$$, 'contact_invalide', 'téléphone ou e-mail obligatoire');
select pg_temp.fails($$select postuler('fermee', 'Camille', 'Petit', 'c@t.fr', null, '', true)$$, 'page_introuvable', 'pas de recrutement sur une page fermée');
select pg_temp.fails($$select * from candidatures$$, '42501', 'les visiteurs ne lisent pas les candidatures');
select pg_temp.as_admin();
select pg_temp.check((select count(*) from notif_outbox where user_id = '00000000-0000-0000-0000-0000000009c0' and title like '%candidature%') = 1, 'le coach est prévenu');
select pg_temp.as_user('00000000-0000-0000-0000-0000000009c0');
select pg_temp.check((select prenom from candidatures) = 'Camille', 'le coach lit la candidature');
update candidatures set traitee = true;
select pg_temp.as_user('00000000-0000-0000-0000-0000000009a1');
select pg_temp.check((select count(*) from candidatures) = 0, 'une joueuse ne voit pas les candidatures');
-- Anti-abus : 10 demandes par heure et par club au maximum.
select pg_temp.as_user(null);
select postuler('equipe-9', 'P' || i, 'N', 'x' || i || '@t.fr', null, '', true) from generate_series(1, 9) i;
select pg_temp.fails($$select postuler('equipe-9', 'Trop', 'N', 'y@t.fr', null, '', true)$$, 'trop_de_demandes', 'limite de demandes par heure');
-- Les candidatures de plus de 6 mois sont effacées.
select pg_temp.as_admin();
update candidatures set created_at = now() - interval '7 months' where prenom = 'Camille';
select private.purger_candidatures();
select pg_temp.check((select count(*) from candidatures where prenom = 'Camille') = 0, 'effacement après 6 mois');
