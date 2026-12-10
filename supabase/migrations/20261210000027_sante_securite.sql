-- Club 1 : contact d'urgence, blessures et reprise, signalement confidentiel à une référente.

-- ===== Contact d'urgence (joueuse + staff) =====
-- La table emergency_contacts existe déjà (Ma fiche) : on y ajoute le lien et les infos utiles.
alter table emergency_contacts
  add column lien text check (length(lien) <= 30),
  add column infos text check (length(infos) <= 300);

-- ===== Blessures et reprise =====
create table blessures (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references members(id) on delete cascade,
  zone text not null check (zone in ('cheville', 'genou', 'ischios', 'quadriceps', 'adducteurs', 'mollet', 'dos', 'epaule', 'tete', 'autre')),
  description text check (length(description) <= 300),
  debut date not null default current_date,
  etape text not null default 'repos' check (etape in ('repos', 'soins', 'reprise_individuelle', 'reprise_collective', 'apte')),
  retour_prevu date,
  updated_at timestamptz not null default now()
);
create index blessures_member on blessures(member_id);
alter table blessures enable row level security;
create policy blessures_rw on blessures for all
  using (private.is_my_member(member_id) or private.my_role(private.member_team(member_id)) = 'coach')
  with check (private.is_my_member(member_id) or private.my_role(private.member_team(member_id)) = 'coach');
revoke all on blessures from anon, authenticated;
grant select, insert, update, delete on blessures to authenticated;

-- Staff : qui est blessée en ce moment (pour la compo et les convocations).
create or replace function blessees_actives(p_team uuid) returns table (member_id uuid, zone text, etape text, retour_prevu date)
language sql stable security definer set search_path = public, private as $$
  select distinct on (b.member_id) b.member_id, b.zone, b.etape, b.retour_prevu
  from blessures b join members m on m.id = b.member_id
  where m.team_id = p_team and b.etape <> 'apte' and private.my_role(p_team) = 'coach'
  order by b.member_id, b.debut desc
$$;
revoke execute on function blessees_actives(uuid) from public, anon;
grant execute on function blessees_actives(uuid) to authenticated;

-- ===== Signalement confidentiel =====
alter table teams add column referente_id uuid references members(id) on delete set null;

create or replace function choisir_referente(p_team uuid, p_member uuid) returns void
language plpgsql security definer set search_path = public, private as $$
begin
  if private.my_role(p_team) is distinct from 'coach' then raise exception 'reserve_au_coach'; end if;
  if p_member is not null and private.member_team(p_member) is distinct from p_team then raise exception 'membre_hors_equipe'; end if;
  update teams set referente_id = p_member where id = p_team;
end $$;

-- Tout changement de référente prévient l'ancienne : personne ne peut lire en douce.
create or replace function private.referente_changee() returns trigger
language plpgsql security definer set search_path = public, private as $$
begin
  if old.referente_id is not null and new.referente_id is distinct from old.referente_id then
    perform private.enqueue(array(select user_id from members where id = old.referente_id),
      'Tu n''es plus la référente', 'Le club a désigné une autre personne pour les signalements.', '/equipe');
  end if;
  return new;
end $$;
create trigger teams_referente_changee after update of referente_id on teams
  for each row execute function private.referente_changee();

create table signalements (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references teams(id) on delete cascade,
  categorie text not null check (categorie in ('propos', 'comportement', 'harcelement', 'violence', 'discrimination', 'autre')),
  message text not null check (length(trim(message)) between 3 and 3000),
  auteur_id uuid references members(id) on delete set null,
  traite boolean not null default false,
  created_at timestamptz not null default now()
);
create index signalements_team on signalements(team_id, created_at);
alter table signalements enable row level security;
revoke all on signalements from anon, authenticated;

create or replace function signaler(p_team uuid, p_categorie text, p_message text, p_anonyme boolean) returns void
language plpgsql security definer set search_path = public, private as $$
declare v_me uuid := private.my_member_id(p_team); v_ref uuid;
begin
  if v_me is null then raise exception 'non_autorise'; end if;
  insert into signalements(team_id, categorie, message, auteur_id) values (p_team, p_categorie, trim(p_message), case when p_anonyme then null else v_me end);
  select referente_id into v_ref from teams where id = p_team;
  perform private.enqueue(array(select user_id from members where id = v_ref), '🔒 Nouveau signalement', 'Un message confidentiel t''attend dans l''appli.', '/signalements');
end $$;

create or replace function mes_signalements_recus(p_team uuid) returns table (id uuid, categorie text, message text, auteur text, traite boolean, created_at timestamptz)
language plpgsql stable security definer set search_path = public, private as $$
begin
  if (select t.referente_id from teams t where t.id = p_team) is distinct from private.my_member_id(p_team) or private.my_member_id(p_team) is null then raise exception 'reserve_referente'; end if;
  return query select s.id, s.categorie, s.message, m.display_name, s.traite, s.created_at
    from signalements s left join members m on m.id = s.auteur_id where s.team_id = p_team order by s.created_at desc;
end $$;

create or replace function marquer_signalement(p_id uuid, p_traite boolean) returns void
language plpgsql security definer set search_path = public, private as $$
declare v_team uuid;
begin
  select team_id into v_team from signalements where id = p_id;
  if v_team is null or (select referente_id from teams where id = v_team) is distinct from private.my_member_id(v_team) then raise exception 'reserve_referente'; end if;
  update signalements set traite = p_traite where id = p_id;
end $$;

revoke execute on function choisir_referente(uuid, uuid), signaler(uuid, text, text, boolean), mes_signalements_recus(uuid), marquer_signalement(uuid, boolean) from public, anon;
grant execute on function choisir_referente(uuid, uuid), signaler(uuid, text, text, boolean), mes_signalements_recus(uuid), marquer_signalement(uuid, boolean) to authenticated;
