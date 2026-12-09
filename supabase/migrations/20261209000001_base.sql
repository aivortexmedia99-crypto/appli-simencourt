-- Étape 1 : équipe, membres, invitations, calendrier, convocations.
-- Toutes les règles d'accès sont ici (RLS + fonctions security definer).

create extension if not exists pgcrypto;  -- sur Supabase : schéma extensions

create type member_role as enum ('coach', 'arbitre', 'joueuse', 'parent');
create type event_kind as enum ('match', 'entrainement');
create type convocation_status as enum ('en_attente', 'presente', 'absente', 'incertaine');

create or replace function random_token() returns text language sql volatile
set search_path = public, extensions as
$$ select translate(encode(gen_random_bytes(18), 'base64'), '+/', '-_') $$;

create table teams (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  fff_club_id int
);

create table members (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references teams(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  role member_role not null,
  display_name text not null check (length(trim(display_name)) > 0),
  phone text,
  created_at timestamptz not null default now(),
  unique (team_id, user_id)
);

create table invites (
  token text primary key default random_token(),
  team_id uuid not null references teams(id) on delete cascade,
  role member_role not null,
  expires_at timestamptz not null default now() + interval '14 days',
  max_uses int not null default 50,
  uses int not null default 0
);

create table events (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references teams(id) on delete cascade,
  kind event_kind not null,
  competition text check (competition in ('championnat', 'coupe', 'amical')),
  opponent text,
  is_home boolean,
  meet_at timestamptz,
  starts_at timestamptz not null,
  location text,
  maps_url text,
  format text not null default 'a11' check (format in ('a11', 'a8')),
  fff_match_id bigint unique,
  created_at timestamptz not null default now()
);
create index events_team_starts on events(team_id, starts_at);

create table convocations (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events(id) on delete cascade,
  member_id uuid not null references members(id) on delete cascade,
  status convocation_status not null default 'en_attente',
  responded_at timestamptz,
  response_token text not null unique default random_token(),
  horaire_modifie boolean not null default false,
  unique (event_id, member_id)
);

-- Rôle de l'utilisateur connecté dans une équipe (null s'il n'en est pas membre).
create or replace function my_role(p_team uuid) returns member_role
language sql stable security definer set search_path = public as
$$ select role from members where team_id = p_team and user_id = auth.uid() $$;

create or replace function is_my_member(p_member uuid) returns boolean
language sql stable security definer set search_path = public as
$$ select exists(select 1 from members where id = p_member and user_id = auth.uid()) $$;

create or replace function event_team(p_event uuid) returns uuid
language sql stable security definer set search_path = public as
$$ select team_id from events where id = p_event $$;

-- Membres sans téléphone, lisibles par toute l'équipe.
create view members_public as
  select id, team_id, user_id, role, display_name, created_at
  from members
  where my_role(team_id) is not null;

alter table teams enable row level security;
alter table members enable row level security;
alter table invites enable row level security;
alter table events enable row level security;
alter table convocations enable row level security;

create policy teams_read on teams for select using (my_role(id) is not null);
create policy teams_coach on teams for update using (my_role(id) = 'coach');

create policy members_coach on members for all
  using (my_role(team_id) = 'coach') with check (my_role(team_id) = 'coach');

create policy invites_coach on invites for all
  using (my_role(team_id) = 'coach') with check (my_role(team_id) = 'coach');

create policy events_read on events for select using (my_role(team_id) is not null);
create policy events_insert on events for insert with check (my_role(team_id) = 'coach');
create policy events_update on events for update using (my_role(team_id) = 'coach') with check (my_role(team_id) = 'coach');
create policy events_delete on events for delete using (my_role(team_id) = 'coach');

create policy convocations_read on convocations for select using (my_role(event_team(event_id)) is not null);
create policy convocations_insert on convocations for insert with check (my_role(event_team(event_id)) = 'coach');
create policy convocations_delete on convocations for delete using (my_role(event_team(event_id)) = 'coach');
create policy convocations_update on convocations for update
  using (my_role(event_team(event_id)) = 'coach'
         or is_my_member(member_id));

-- Supabase donne tous les droits par défaut : on repart de zéro puis on accorde le strict nécessaire.
revoke all on teams, members, members_public, invites, events, convocations from anon, authenticated;
grant select on teams, members_public, events to authenticated;
-- response_token volontairement exclu : il permettrait de répondre à la place d'une autre.
grant select (id, event_id, member_id, status, responded_at, horaire_modifie) on convocations to authenticated;
grant update on teams to authenticated;
grant select, insert, update, delete on members, invites to authenticated;
grant insert, update, delete on events to authenticated;
grant insert, delete on convocations to authenticated;
grant update (status) on convocations to authenticated;

-- Seules les joueuses et arbitres sont convoqués ; réponse horodatée ; verrou au coup d'envoi.
create or replace function convocations_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_starts timestamptz; v_team uuid;
begin
  select starts_at, team_id into v_starts, v_team from events where id = new.event_id;
  if tg_op = 'INSERT' then
    if (select role from members where id = new.member_id) not in ('joueuse', 'arbitre') then
      raise exception 'convocation_role_invalide';
    end if;
    if (select team_id from members where id = new.member_id) <> v_team then
      raise exception 'convocation_autre_equipe';
    end if;
  elsif new.status is distinct from old.status then
    if now() >= v_starts and coalesce(my_role(v_team)::text, '') <> 'coach' then
      raise exception 'match_commence';
    end if;
    new.responded_at := now();
  end if;
  return new;
end $$;
create trigger convocations_guard before insert or update on convocations
  for each row execute function convocations_guard();

-- Décalage d'horaire : on garde les réponses mais on le signale.
create or replace function events_horaire_modifie() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.starts_at is distinct from old.starts_at or new.meet_at is distinct from old.meet_at then
    update convocations set horaire_modifie = true where event_id = new.id;
  end if;
  return new;
end $$;
create trigger events_horaire_modifie after update on events
  for each row execute function events_horaire_modifie();

-- Rejoindre une équipe avec un lien d'invitation.
create or replace function accept_invite(p_token text, p_display_name text) returns members
language plpgsql security definer set search_path = public as $$
declare v_inv invites; v_member members;
begin
  if auth.uid() is null then raise exception 'non_connecte'; end if;
  select * into v_inv from invites where token = p_token for update;
  if not found or v_inv.expires_at <= now() or v_inv.uses >= v_inv.max_uses then
    raise exception 'invite_invalide';
  end if;
  select * into v_member from members where team_id = v_inv.team_id and user_id = auth.uid();
  if found then return v_member; end if;  -- déjà membre : on ne consomme pas l'invitation
  insert into members(team_id, user_id, role, display_name)
    values (v_inv.team_id, auth.uid(), v_inv.role, trim(p_display_name))
    returning * into v_member;
  update invites set uses = uses + 1 where token = p_token;
  return v_member;
end $$;

-- Réponse en un clic depuis un lien personnel (sans connexion).
create or replace function respond_convocation(p_token text, p_status convocation_status) returns convocations
language plpgsql security definer set search_path = public as $$
declare v_conv convocations; v_starts timestamptz;
begin
  select * into v_conv from convocations where response_token = p_token;
  if not found then raise exception 'convocation_introuvable'; end if;
  select starts_at into v_starts from events where id = v_conv.event_id;
  if now() >= v_starts then raise exception 'match_commence'; end if;
  update convocations set status = p_status where id = v_conv.id returning * into v_conv;
  return v_conv;
end $$;

revoke execute on function accept_invite(text, text) from public, anon;
revoke execute on function my_role(uuid), is_my_member(uuid), event_team(uuid), random_token() from public, anon;
revoke execute on function respond_convocation(text, convocation_status) from public;
grant execute on function accept_invite(text, text) to authenticated;
grant execute on function respond_convocation(text, convocation_status) to anon, authenticated;
grant execute on function my_role(uuid) to authenticated;
