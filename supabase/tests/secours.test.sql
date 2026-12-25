-- Serveur de secours : la reprise respecte les droits réels, et la copie ne contient rien de sensible.
begin;
create temp table r(n text, ok boolean);
do $$
declare t uuid; uc uuid := gen_random_uuid(); uj uuid := gen_random_uuid(); ux uuid := gen_random_uuid(); mj uuid; mk uuid; ev uuid; c1 uuid; c2 uuid; i uuid := gen_random_uuid(); k jsonb;
begin
  insert into auth.users(id, email) values (uc, 'c@s.fr'), (uj, 'J@s.fr'), (ux, 'x@s.fr');
  insert into teams(name) values ('Secours') returning id into t;
  insert into members(team_id, user_id, role, display_name) values (t, uc, 'coach', 'Coach');
  insert into members(team_id, user_id, role, display_name) values (t, uj, 'joueuse', 'Jo') returning id into mj;
  insert into members(team_id, user_id, role, display_name) values (t, null, 'joueuse', 'Ka') returning id into mk;
  insert into events(team_id, kind, starts_at) values (t, 'entrainement', now() + interval '2 days') returning id into ev;
  insert into convocations(event_id, member_id) values (ev, mj) returning id into c1;
  insert into convocations(event_id, member_id) values (ev, mk) returning id into c2;
  insert into absences(team_id, member_id, starts_on, ends_on, motif, note) values (t, mj, current_date + 40, current_date + 41, 'blessure', 'NOTE-SECRETE');
  insert into r values
    ('message', private.secours_rejouer(uj, jsonb_build_object('type','message','id',i,'team_id',t,'channel','equipe','body','salut'), now() - interval '1 hour'));
  insert into r values
    ('auteur, id et heure gardés', exists(select 1 from messages where id = i and author_member_id = mj and created_at < now() - interval '50 minutes')),
    ('annonce refusée à une joueuse', not private.secours_rejouer(uj, jsonb_build_object('type','message','id',gen_random_uuid(),'team_id',t,'channel','annonces','body','non'), now())),
    ('message refusé à une inconnue', not private.secours_rejouer(ux, jsonb_build_object('type','message','id',gen_random_uuid(),'team_id',t,'channel','equipe','body','non'), now())),
    ('sa réponse', private.secours_rejouer(uj, jsonb_build_object('type','reponse','id',c1,'status','presente'), now())),
    ('pas celle d''une autre', not private.secours_rejouer(uj, jsonb_build_object('type','reponse','id',c2,'status','absente'), now())),
    ('le coach peut', private.secours_rejouer(uc, jsonb_build_object('type','reponse','id',c2,'status','absente'), now())),
    ('réaction', private.secours_rejouer(uc, jsonb_build_object('type','reaction','message_id',i,'emoji','👍'), now())),
    ('type inconnu', not private.secours_rejouer(uc, '{"type":"pirate"}', now())),
    ('rôle rendu', current_user = session_user);
  k := private.secours_copie();
  insert into r values ('copie complète', jsonb_array_length(k->'members') >= 3 and k ? 'classements'),
    ('rien de sensible', k::text !~* 'NOTE-SECRETE|blessure|j@s\.fr|response_token'),
    ('empreinte sans majuscules', k::text like '%' || encode(sha256('j@s.fr'), 'hex') || '%');
end $$;
do $$ declare x text; begin select string_agg(n, ', ') into x from r where ok is not true; if x is not null then raise exception 'ECHEC secours : %', x; end if; end $$;
rollback;
