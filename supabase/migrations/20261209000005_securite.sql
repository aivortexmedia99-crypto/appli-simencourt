-- Durcissement sécurité (audit Supabase + liste des 20 protections).

-- 1. Fonctions internes utilisées par les règles d'accès : hors du schéma exposé par l'API.
create schema if not exists private;
grant usage on schema private to authenticated;
alter function public.my_role(uuid) set schema private;
alter function public.is_my_member(uuid) set schema private;
alter function public.event_team(uuid) set schema private;
alter function public.competition_team(uuid) set schema private;
alter function public.can_score(uuid) set schema private;
alter function private.my_role(uuid) set search_path = public, private;
alter function private.is_my_member(uuid) set search_path = public, private;
alter function private.event_team(uuid) set search_path = public, private;
alter function private.competition_team(uuid) set search_path = public, private;
alter function private.can_score(uuid) set search_path = public, private;
alter function public.convocations_guard() set search_path = public, private;
alter function public.terminer_match(uuid) set search_path = public, private;
alter function public.members_garde_dernier_coach() set search_path = public, private;

-- 2. Membres : la vue respecte les droits de l'utilisateur ; le téléphone n'est lisible par personne via l'API.
create policy members_read on members for select using (private.my_role(team_id) is not null);
revoke select on members from authenticated;
grant select (id, team_id, user_id, role, display_name, created_at) on members to authenticated;
alter view members_public set (security_invoker = true);

-- Téléphones : uniquement pour les coachs/dirigeants de l'équipe.
create or replace function team_phones(p_team uuid) returns table (id uuid, display_name text, phone text)
language sql stable security definer set search_path = public, private as $$
  select m.id, m.display_name, m.phone from members m
  where m.team_id = p_team and private.my_role(p_team) = 'coach'
$$;
revoke execute on function team_phones(uuid) from public, anon;
grant execute on function team_phones(uuid) to authenticated;

-- 3. Longueur des textes vérifiée côté serveur.
alter table members add constraint members_display_name_len check (length(display_name) <= 60);
alter table members add constraint members_phone_len check (length(phone) <= 20);
alter table events add constraint events_opponent_len check (length(opponent) <= 80);
alter table events add constraint events_location_len check (length(location) <= 200);
alter table events add constraint events_maps_url_len check (length(maps_url) <= 500 and maps_url like 'https://%');
alter table competitions add constraint competitions_len check (length(name) <= 80 and length(poule) <= 10 and length(fff_url) <= 500);
alter table comp_teams add constraint comp_teams_name_len check (length(name) <= 80);
