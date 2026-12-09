-- Étape 6 : cotisations, covoiturage, sondages, fiches joueuses, photos.

-- ===== Cotisations =====
create type payment_method as enum ('especes', 'cheque', 'virement', 'helloasso', 'autre');

create table cotisation_settings (
  team_id uuid primary key references teams(id) on delete cascade,
  saison text not null check (length(saison) <= 20),
  montant_cents int not null check (montant_cents between 0 and 100000),
  -- Paiement en ligne : uniquement une page HelloAsso (pas de lien vers un site inconnu).
  helloasso_url text check (helloasso_url ~ '^https://(www\.)?helloasso\.com/' and length(helloasso_url) <= 500)
);
create table payments (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references teams(id) on delete cascade,
  member_id uuid not null references members(id) on delete cascade,
  montant_cents int not null check (montant_cents between 1 and 100000),
  methode payment_method not null,
  paid_on date not null default current_date,
  note text check (length(note) <= 200),
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now()
);
create index payments_member on payments(member_id);
create index payments_team on payments(team_id);

alter table cotisation_settings enable row level security;
alter table payments enable row level security;
create policy cotis_read on cotisation_settings for select using (private.my_role(team_id) is not null);
create policy cotis_coach on cotisation_settings for all using (private.my_role(team_id) = 'coach') with check (private.my_role(team_id) = 'coach');
create policy payments_read on payments for select using (private.my_role(team_id) = 'coach' or private.is_my_member(member_id));
create policy payments_coach on payments for all using (private.my_role(team_id) = 'coach') with check (private.my_role(team_id) = 'coach');
revoke all on cotisation_settings, payments from anon, authenticated;
grant select, insert, update, delete on cotisation_settings, payments to authenticated;

-- Bilan par joueuse (coach/dirigeant uniquement).
create or replace function cotisations_bilan(p_team uuid) returns table (member_id uuid, display_name text, paye_cents int, reste_cents int)
language sql stable security definer set search_path = public, private as $$
  select m.id, m.display_name, coalesce(sum(p.montant_cents), 0)::int,
         greatest(0, coalesce((select montant_cents from cotisation_settings where team_id = p_team), 0) - coalesce(sum(p.montant_cents), 0))::int
  from members m left join payments p on p.member_id = m.id
  where m.team_id = p_team and m.role = 'joueuse' and private.my_role(p_team) = 'coach'
  group by m.id, m.display_name order by 2
$$;

create or replace function relancer_cotisation(p_member uuid) returns void
language plpgsql security definer set search_path = public, private as $$
declare v_team uuid;
begin
  select team_id into v_team from members where id = p_member;
  if private.my_role(v_team) is distinct from 'coach' then raise exception 'non_autorise'; end if;
  perform private.enqueue(array(select user_id from members where id = p_member), '💶 Cotisation',
    'Petit rappel : ta cotisation n''est pas encore réglée. Tu peux payer en ligne depuis l''appli.', '/cotisations');
end $$;

-- ===== Covoiturage =====
create table rides (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events(id) on delete cascade,
  driver_member_id uuid references members(id) on delete cascade,
  seats int not null check (seats between 1 and 8),
  depart text check (length(depart) <= 80),
  created_at timestamptz not null default now()
);
create index rides_event on rides(event_id);
create index rides_driver on rides(driver_member_id);
create table ride_passengers (
  ride_id uuid not null references rides(id) on delete cascade,
  member_id uuid not null references members(id) on delete cascade,
  primary key (ride_id, member_id)
);
create index ride_passengers_member on ride_passengers(member_id);

create or replace function private.set_driver() returns trigger
language plpgsql security definer set search_path = public, private as $$
begin new.driver_member_id := private.my_member_id(private.event_team(new.event_id)); return new; end $$;
create trigger rides_set_driver before insert on rides for each row execute function private.set_driver();

alter table rides enable row level security;
alter table ride_passengers enable row level security;
create policy rides_read on rides for select using (private.my_role(private.event_team(event_id)) is not null);
create policy rides_insert on rides for insert with check (private.my_role(private.event_team(event_id)) is not null);
create policy rides_own on rides for delete using (private.is_my_member(driver_member_id) or private.my_role(private.event_team(event_id)) = 'coach');
create policy rides_update on rides for update using (private.is_my_member(driver_member_id));
create policy passengers_read on ride_passengers for select
  using (exists (select 1 from rides r where r.id = ride_id));
revoke all on rides, ride_passengers from anon, authenticated;
grant select, delete on rides to authenticated;
grant insert (event_id, seats, depart) on rides to authenticated;
grant update (seats, depart) on rides to authenticated;
grant select on ride_passengers to authenticated;

-- Monter / descendre d'une voiture (places vérifiées par la base).
create or replace function join_ride(p_ride uuid) returns void
language plpgsql security definer set search_path = public, private as $$
declare r rides; v_me uuid;
begin
  select * into r from rides where id = p_ride for update;
  if not found then raise exception 'introuvable'; end if;
  v_me := private.my_member_id(private.event_team(r.event_id));
  if v_me is null then raise exception 'non_autorise'; end if;
  if exists (select 1 from ride_passengers where ride_id = p_ride and member_id = v_me) then
    delete from ride_passengers where ride_id = p_ride and member_id = v_me; return;
  end if;
  if (select count(*) from ride_passengers where ride_id = p_ride) >= r.seats then raise exception 'complet'; end if;
  delete from ride_passengers where member_id = v_me and ride_id in (select id from rides where event_id = r.event_id);
  insert into ride_passengers(ride_id, member_id) values (p_ride, v_me);
end $$;

-- ===== Sondages =====
create table polls (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references teams(id) on delete cascade,
  question text not null check (length(trim(question)) between 1 and 200),
  options text[] not null check (array_length(options, 1) between 2 and 8),
  multiple boolean not null default false,
  closes_at timestamptz,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now()
);
create index polls_team on polls(team_id, created_at);
create table poll_votes (
  poll_id uuid not null references polls(id) on delete cascade,
  member_id uuid not null references members(id) on delete cascade,
  option_idx int not null,
  primary key (poll_id, member_id, option_idx)
);
create index poll_votes_member on poll_votes(member_id);
alter table polls enable row level security;
alter table poll_votes enable row level security;
create policy polls_read on polls for select using (private.my_role(team_id) is not null);
create policy polls_coach on polls for all using (private.my_role(team_id) = 'coach') with check (private.my_role(team_id) = 'coach');
create policy poll_votes_own on poll_votes for select using (private.is_my_member(member_id));
revoke all on polls, poll_votes from anon, authenticated;
grant select, insert, update, delete on polls to authenticated;
grant select on poll_votes to authenticated;

create or replace function vote_poll(p_poll uuid, p_choices int[]) returns void
language plpgsql security definer set search_path = public, private as $$
declare p polls; v_me uuid; i int;
begin
  select * into p from polls where id = p_poll;
  if not found then raise exception 'introuvable'; end if;
  v_me := private.my_member_id(p.team_id);
  if v_me is null then raise exception 'non_autorise'; end if;
  if p.closes_at is not null and now() > p.closes_at then raise exception 'sondage_clos'; end if;
  if not p.multiple and coalesce(array_length(p_choices, 1), 0) > 1 then raise exception 'choix_unique'; end if;
  foreach i in array coalesce(p_choices, '{}') loop
    if i < 0 or i >= array_length(p.options, 1) then raise exception 'choix_invalide'; end if;
  end loop;
  delete from poll_votes where poll_id = p_poll and member_id = v_me;
  insert into poll_votes(poll_id, member_id, option_idx) select p_poll, v_me, unnest(p_choices);
end $$;

create or replace function poll_results(p_poll uuid) returns table (idx int, label text, n int)
language sql stable security definer set search_path = public, private as $$
  select (o.i - 1)::int, o.label, (select count(*)::int from poll_votes v where v.poll_id = p.id and v.option_idx = o.i - 1)
  from polls p, unnest(p.options) with ordinality as o(label, i)
  where p.id = p_poll and private.my_role(p.team_id) is not null order by o.i
$$;

create or replace function private.notify_poll() returns trigger
language plpgsql security definer set search_path = public, private as $$
begin
  perform private.enqueue(array(select user_id from members where team_id = new.team_id and user_id is distinct from auth.uid()),
    '📊 Nouveau sondage', new.question, '/sondages');
  return null;
end $$;
create trigger polls_notify after insert on polls for each row execute function private.notify_poll();

-- ===== Fiches joueuses =====
create table player_profiles (
  member_id uuid primary key references members(id) on delete cascade,
  poste text check (length(poste) <= 40),
  numero int check (numero between 1 and 99),
  updated_at timestamptz not null default now()
);
create table emergency_contacts (
  member_id uuid primary key references members(id) on delete cascade,
  nom text not null check (length(trim(nom)) between 1 and 60),
  tel text not null check (tel ~ '^[0-9 +().-]{6,20}$')
);
create or replace function private.member_team(p_member uuid) returns uuid
language sql stable security definer set search_path = public as $$ select team_id from members where id = p_member $$;
alter table player_profiles enable row level security;
alter table emergency_contacts enable row level security;
create policy profiles_read on player_profiles for select using (private.my_role(private.member_team(member_id)) is not null);
create policy profiles_own on player_profiles for all
  using (private.is_my_member(member_id) or private.my_role(private.member_team(member_id)) = 'coach')
  with check (private.is_my_member(member_id) or private.my_role(private.member_team(member_id)) = 'coach');
create policy emergency_own on emergency_contacts for all
  using (private.is_my_member(member_id) or private.my_role(private.member_team(member_id)) = 'coach')
  with check (private.is_my_member(member_id));
revoke all on player_profiles, emergency_contacts from anon, authenticated;
grant select, insert, update, delete on player_profiles, emergency_contacts to authenticated;

-- ===== Photos (stockage privé, un dossier par équipe : <équipe>/<événement>/<fichier>) =====
insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', false, 5242880, '{image/jpeg,image/png,image/webp}')
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create or replace function private.path_team(p_name text) returns uuid
language sql immutable as $$
  select case when (storage.foldername(p_name))[1] ~ '^[0-9a-f-]{36}$' then (storage.foldername(p_name))[1]::uuid end
$$;
alter function private.path_team(text) set search_path = public, storage;

create policy photos_read on storage.objects for select
  using (bucket_id = 'photos' and private.my_role(private.path_team(name)) is not null);
create policy photos_insert on storage.objects for insert
  with check (bucket_id = 'photos' and coalesce(private.my_role(private.path_team(name)) in ('coach', 'joueuse', 'arbitre'), false)
              and name ~* '\.(jpe?g|png|webp)$');
create policy photos_delete on storage.objects for delete
  using (bucket_id = 'photos' and (owner = auth.uid() or private.my_role(private.path_team(name)) = 'coach'));

revoke execute on function cotisations_bilan(uuid), relancer_cotisation(uuid), join_ride(uuid), vote_poll(uuid, int[]), poll_results(uuid) from public, anon;
grant execute on function cotisations_bilan(uuid), relancer_cotisation(uuid), join_ride(uuid), vote_poll(uuid, int[]), poll_results(uuid) to authenticated;
revoke execute on function private.set_driver(), private.notify_poll() from public, anon, authenticated;
grant execute on function private.member_team(uuid), private.path_team(text) to authenticated;
