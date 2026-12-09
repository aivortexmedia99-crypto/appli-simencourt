-- Lot 1 : heure de fin des événements, absences longues (blessure, vacances), relance des non-réponses, agenda du téléphone.

-- ===== Heure de fin =====
alter table events add column ends_at timestamptz;
alter table events add constraint events_fin_apres_debut check (ends_at is null or ends_at > starts_at);

-- ===== Absences longues =====
create table absences (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references teams(id) on delete cascade,
  member_id uuid not null references members(id) on delete cascade,
  starts_on date not null,
  ends_on date not null,
  motif text not null check (motif in ('blessure', 'vacances', 'autre')),
  note text check (length(note) <= 200),
  created_at timestamptz not null default now(),
  check (ends_on >= starts_on),
  check (ends_on - starts_on <= 366)
);
create index absences_member on absences(member_id, starts_on);

alter table absences enable row level security;
create policy absences_read on absences for select
  using (private.my_role(team_id) = 'coach' or private.is_my_member(member_id));
create policy absences_write on absences for all
  using (private.my_role(team_id) = 'coach' or private.is_my_member(member_id))
  with check ((private.my_role(team_id) = 'coach' or private.is_my_member(member_id)) and team_id = private.member_team(member_id));
revoke all on absences from anon, authenticated;
grant select, insert, update, delete on absences to authenticated;

-- Pendant l'absence, les convocations à venir passent en « absente », et le staff est prévenu.
create or replace function private.appliquer_absence() returns trigger
language plpgsql security definer set search_path = public, private as $$
declare v_nom text;
begin
  update convocations c set status = 'absente', responded_at = now()
  from events e
  where c.event_id = e.id and c.member_id = new.member_id and c.status <> 'absente' and e.starts_at > now()
    and (e.starts_at at time zone 'Europe/Paris')::date between new.starts_on and new.ends_on;
  if tg_op = 'INSERT' then
    select display_name into v_nom from members where id = new.member_id;
    perform private.enqueue(array(select user_id from members where team_id = new.team_id and role = 'coach' and id <> new.member_id),
      case new.motif when 'blessure' then '🩹 Blessure' when 'vacances' then '🏖️ Vacances' else '📅 Absence' end || ' · ' || coalesce(v_nom, ''),
      'Absente du ' || to_char(new.starts_on, 'DD/MM') || ' au ' || to_char(new.ends_on, 'DD/MM'), '/membres');
  end if;
  return null;
end $$;
create trigger absences_appliquer after insert or update on absences for each row execute function private.appliquer_absence();

create or replace function private.convocation_si_absente() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from absences a join events e on e.id = new.event_id
             where a.member_id = new.member_id
               and (e.starts_at at time zone 'Europe/Paris')::date between a.starts_on and a.ends_on) then
    new.status := 'absente';
    new.responded_at := now();
  end if;
  return new;
end $$;
create trigger convocations_si_absente before insert on convocations for each row execute function private.convocation_si_absente();

-- ===== Relance des non-réponses (coach) =====
create or replace function relancer_non_reponses(p_event uuid) returns int
language plpgsql security definer set search_path = public, private as $$
declare v_users uuid[]; v_ev events;
begin
  select * into v_ev from events where id = p_event;
  if v_ev is null or private.my_role(v_ev.team_id) is distinct from 'coach' then raise exception 'reserve_au_coach'; end if;
  select array_agg(m.user_id) into v_users from convocations c join members m on m.id = c.member_id
  where c.event_id = p_event and c.status = 'en_attente';
  perform private.enqueue(coalesce(v_users, '{}'), '⏰ Tu n''as pas encore répondu',
    case when v_ev.kind = 'match' then 'Match vs ' || coalesce(v_ev.opponent, '?') else 'Entraînement' end || ' · ' || private.fmt_date(v_ev.starts_at),
    '/evenement/' || p_event);
  return coalesce(array_length(v_users, 1), 0);
end $$;
revoke execute on function relancer_non_reponses(uuid) from public, anon;
grant execute on function relancer_non_reponses(uuid) to authenticated;

-- ===== Agenda du téléphone (abonnement iCal par lien secret) =====
create table ical_tokens (
  member_id uuid primary key references members(id) on delete cascade,
  token uuid not null unique default gen_random_uuid()
);
alter table ical_tokens enable row level security;
revoke all on ical_tokens from anon, authenticated;

create or replace function mon_jeton_agenda() returns uuid
language plpgsql security definer set search_path = public as $$
declare v_member uuid; v_token uuid;
begin
  select id into v_member from members where user_id = auth.uid() order by created_at limit 1;
  if v_member is null then raise exception 'pas_membre'; end if;
  insert into ical_tokens(member_id) values (v_member) on conflict (member_id) do nothing;
  select token into v_token from ical_tokens where member_id = v_member;
  return v_token;
end $$;
revoke execute on function mon_jeton_agenda() from public, anon;
grant execute on function mon_jeton_agenda() to authenticated;

create or replace function private.agenda_ical(p_token uuid)
returns table (id uuid, kind event_kind, opponent text, is_home boolean, competition text,
               starts_at timestamptz, ends_at timestamptz, meet_at timestamptz, location text)
language sql stable security definer set search_path = public as $$
  select e.id, e.kind, e.opponent, e.is_home, e.competition, e.starts_at, e.ends_at, e.meet_at, e.location
  from ical_tokens t join members m on m.id = t.member_id join events e on e.team_id = m.team_id
  where t.token = p_token and e.starts_at > now() - interval '60 days'
  order by e.starts_at
$$;
revoke execute on function private.agenda_ical(uuid) from public, anon, authenticated;

-- Point d'entrée pour la fonction serveur « agenda » (clé de service uniquement).
create or replace function agenda_ical(p_token uuid)
returns table (id uuid, kind event_kind, opponent text, is_home boolean, competition text,
               starts_at timestamptz, ends_at timestamptz, meet_at timestamptz, location text)
language sql stable security definer set search_path = public, private as $$
  select * from private.agenda_ical(p_token)
$$;
revoke execute on function agenda_ical(uuid) from public, anon, authenticated;
grant execute on function agenda_ical(uuid) to service_role;
