-- Club 3 : reçus de cotisation, actus du club, lettre aux supporters.

-- ===== Reçu de cotisation =====
create or replace function recu(p_payment uuid) returns jsonb
language plpgsql stable security definer set search_path = public, private as $$
declare p payments; r jsonb;
begin
  select * into p from payments where id = p_payment;
  if p.id is null or not (private.my_role(p.team_id) = 'coach' or private.is_my_member(p.member_id)) then raise exception 'recu_introuvable'; end if;
  select jsonb_build_object(
    'numero', 'R' || to_char(p.paid_on, 'YYYY') || '-' || upper(left(replace(p.id::text, '-', ''), 6)),
    'club', t.name, 'joueuse', m.display_name, 'montant_cents', p.montant_cents, 'methode', p.methode, 'paid_on', p.paid_on,
    'saison', (select saison from cotisation_settings where team_id = p.team_id),
    'president', (select display_name from members where team_id = p.team_id and bureau = 'president' limit 1),
    'tresoriere', (select display_name from members where team_id = p.team_id and bureau = 'tresoriere' limit 1))
  into r from members m join teams t on t.id = m.team_id where m.id = p.member_id;
  return r;
end $$;
revoke execute on function recu(uuid) from public, anon;
grant execute on function recu(uuid) to authenticated;

-- ===== Actus du club =====
create table actus (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references teams(id) on delete cascade,
  titre text not null check (length(trim(titre)) between 1 and 100),
  texte text not null check (length(trim(texte)) between 1 and 3000),
  publiee boolean not null default true,
  created_at timestamptz not null default now()
);
create index actus_team on actus(team_id, created_at);
alter table actus enable row level security;
create policy actus_lire on actus for select using (private.my_role(team_id) = 'coach' or (publiee and private.my_role(team_id) is not null));
create policy actus_coach on actus for all using (private.my_role(team_id) = 'coach') with check (private.my_role(team_id) = 'coach');
revoke all on actus from anon, authenticated;
grant select, insert, update, delete on actus to authenticated;

create or replace function page_publique(p_slug text) returns jsonb
language plpgsql stable security definer set search_path = public, private as $$
declare v_team teams; v_comp uuid;
begin
  select * into v_team from teams where public_slug = p_slug and public_page;
  if v_team is null then return null; end if;
  select id into v_comp from competitions where team_id = v_team.id order by created_at desc limit 1;
  return jsonb_build_object(
    'equipe', v_team.name,
    'prochain', (select jsonb_build_object('opponent', opponent, 'is_home', is_home, 'starts_at', starts_at, 'location', location, 'competition', competition)
                 from events where team_id = v_team.id and kind = 'match' and starts_at > now() - interval '3 hours'
                 order by starts_at limit 1),
    'a_venir', coalesce((select jsonb_agg(x order by x.starts_at) from (
                 select opponent, is_home, starts_at, location, competition from events
                 where team_id = v_team.id and kind = 'match' and starts_at > now() - interval '3 hours'
                 order by starts_at limit 40) x), '[]'::jsonb),
    'videos', coalesce((select jsonb_agg(v) from (
                 select vi.titre, vi.url, e.opponent, e.starts_at from videos vi join events e on e.id = vi.event_id
                 where e.team_id = v_team.id order by vi.created_at desc limit 6) v), '[]'::jsonb),
    'livre_or', coalesce((select jsonb_agg(l) from (
                 select pseudo, message, created_at from livre_or where team_id = v_team.id and valide order by created_at desc limit 20) l), '[]'::jsonb),
    'pronos', coalesce((select jsonb_agg(p) from (select nom, points, exacts from classement_pronos(p_slug) limit 10) p), '[]'::jsonb),
    'actus', coalesce((select jsonb_agg(a) from (
                 select titre, texte, created_at from actus where team_id = v_team.id and publiee order by created_at desc limit 5) a), '[]'::jsonb),
    'sponsors', coalesce((select jsonb_agg(jsonb_build_object('nom', nom, 'url', url, 'logo_path', logo_path) order by ordre, nom)
                 from sponsors where team_id = v_team.id), '[]'::jsonb),
    'resultats', coalesce((select jsonb_agg(r order by r.starts_at desc) from (
                 select cm.starts_at, h.name as home, a.name as away, cm.home_score, cm.away_score
                 from comp_matches cm join comp_teams h on h.id = cm.home_id join comp_teams a on a.id = cm.away_id
                 where cm.competition_id = v_comp and cm.home_score is not null and (h.is_us or a.is_us)
                 order by cm.starts_at desc nulls last limit 40) r), '[]'::jsonb),
    'classement', coalesce((select jsonb_agg(jsonb_build_object('rang', c.rang, 'name', c.name, 'is_us', c.is_us, 'pts', c.pts, 'j', c.j, 'diff', c.diff) order by c.rang)
                 from classement(v_comp) c), '[]'::jsonb),
    'poule', (select name || coalesce(' · Poule ' || poule, '') from competitions where id = v_comp),
    'direct', (select jsonb_build_object(
                 'opponent', e.opponent, 'is_home', e.is_home, 'statut', s.status, 'period_started_at', s.period_started_at, 'duree', s.duree,
                 'nous', (select count(*) from match_actions a where a.event_id = e.id and a.kind = 'but' and a.side = 'nous'),
                 'adverse', (select count(*) from match_actions a where a.event_id = e.id and a.kind = 'but' and a.side = 'adverse'),
                 'buts', coalesce((select jsonb_agg(jsonb_build_object('minute', a.minute, 'nous', a.side = 'nous',
                                    'nom', case when a.side = 'nous' then split_part(m.display_name, ' ', 1) end) order by a.minute, a.created_at)
                                   from match_actions a left join members m on m.id = a.member_id
                                   where a.event_id = e.id and a.kind = 'but'), '[]'::jsonb))
               from match_sheets s join events e on e.id = s.event_id
               where e.team_id = v_team.id
                 and (s.status in ('premiere', 'mi_temps', 'seconde') or (s.status = 'termine' and s.updated_at > now() - interval '3 hours'))
               order by e.starts_at desc limit 1)
  );
end $$;

-- ===== Lettre aux supporters =====
create table abonnes (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references teams(id) on delete cascade,
  email text not null check (length(email) <= 120),
  jeton uuid not null default gen_random_uuid() unique,
  created_at timestamptz not null default now(),
  unique (team_id, email)
);
alter table abonnes enable row level security;
revoke all on abonnes from anon, authenticated;

create or replace function s_abonner(p_slug text, p_email text, p_consentement boolean) returns void
language plpgsql security definer set search_path = public, private as $$
declare v_team uuid; v_email text := lower(trim(coalesce(p_email, '')));
begin
  if p_consentement is not true then raise exception 'consentement_requis'; end if;
  select id into v_team from teams where public_slug = p_slug and public_page;
  if v_team is null then raise exception 'page_introuvable'; end if;
  if length(v_email) > 120 or v_email !~ '^[^@\s]+@[^@\s]+\.[a-z]{2,}$' then raise exception 'email_invalide'; end if;
  if (select count(*) from abonnes where team_id = v_team and created_at > now() - interval '1 hour') >= 30 then raise exception 'trop_de_demandes'; end if;
  insert into abonnes(team_id, email) values (v_team, v_email) on conflict (team_id, email) do nothing;
end $$;

create or replace function se_desabonner(p_jeton uuid) returns void
language sql security definer set search_path = public as $$ delete from abonnes where jeton = p_jeton $$;

create or replace function nb_abonnes(p_team uuid) returns int
language sql stable security definer set search_path = public, private as $$
  select case when private.my_role(p_team) = 'coach' then (select count(*)::int from abonnes where team_id = p_team) end
$$;

create table lettres (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references teams(id) on delete cascade,
  sujet text not null check (length(trim(sujet)) between 1 and 120),
  contenu text not null check (length(trim(contenu)) between 1 and 10000),
  envoyee_le timestamptz,
  nb_envois int,
  created_at timestamptz not null default now()
);
alter table lettres enable row level security;
create policy lettres_coach on lettres for all using (private.my_role(team_id) = 'coach') with check (private.my_role(team_id) = 'coach' and envoyee_le is null);
revoke all on lettres from anon, authenticated;
grant select, insert, update, delete on lettres to authenticated;

-- Réservé à la fonction serveur d'envoi (clé de service) : vérifie que l'expéditeur est coach.
create or replace function lettre_a_envoyer(p_lettre uuid, p_user uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare l lettres;
begin
  select * into l from lettres where id = p_lettre for update;
  if l.id is null then raise exception 'lettre_introuvable'; end if;
  if not exists (select 1 from members where team_id = l.team_id and user_id = p_user and role = 'coach') then raise exception 'reserve_au_coach'; end if;
  if l.envoyee_le is not null then raise exception 'deja_envoyee'; end if;
  return jsonb_build_object('sujet', l.sujet, 'contenu', l.contenu, 'club', (select name from teams where id = l.team_id),
    'abonnes', coalesce((select jsonb_agg(jsonb_build_object('email', email, 'jeton', jeton)) from abonnes where team_id = l.team_id), '[]'::jsonb));
end $$;
create or replace function lettre_envoyee(p_lettre uuid, p_nb int) returns void
language sql security definer set search_path = public as $$ update lettres set envoyee_le = now(), nb_envois = p_nb where id = p_lettre $$;

revoke execute on function s_abonner(text, text, boolean), se_desabonner(uuid), nb_abonnes(uuid), lettre_a_envoyer(uuid, uuid), lettre_envoyee(uuid, int) from public;
grant execute on function s_abonner(text, text, boolean), se_desabonner(uuid) to anon, authenticated;
grant execute on function nb_abonnes(uuid) to authenticated;
revoke execute on function nb_abonnes(uuid), lettre_a_envoyer(uuid, uuid), lettre_envoyee(uuid, int) from anon;
revoke execute on function lettre_a_envoyer(uuid, uuid), lettre_envoyee(uuid, int) from authenticated;
grant execute on function lettre_a_envoyer(uuid, uuid), lettre_envoyee(uuid, int) to service_role;
