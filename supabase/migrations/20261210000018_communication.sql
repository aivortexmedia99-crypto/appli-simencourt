-- Lot 8 : notifications réglables, rappel la veille du match, messages programmés, parents rattachés à une joueuse.

-- ===== Notifications réglables =====
-- Les convocations, changements d'horaire, relances et certificats arrivent toujours ; le reste se coupe.
alter table member_prefs add column muted_kinds text[] not null default '{}'
  check (muted_kinds <@ array['sondages', 'anniversaires', 'ressenti', 'coup_envoi', 'rappel_veille', 'taches']);

create or replace function private.enqueue(p_users uuid[], p_title text, p_body text, p_url text, p_kind text) returns void
language sql security definer set search_path = public as $$
  select private.enqueue(array(
    select u from unnest(p_users) u
    where not exists (select 1 from member_prefs p join members m on m.id = p.member_id where m.user_id = u and p_kind = any(p.muted_kinds))
  ), p_title, p_body, p_url)
$$;

create or replace function private.notify_poll() returns trigger
language plpgsql security definer set search_path = public, private as $$
begin
  perform private.enqueue(array(select user_id from members where team_id = new.team_id and user_id is distinct from auth.uid()),
    '📊 Nouveau sondage', new.question, '/sondages', 'sondages');
  return null;
end $$;

create or replace function private.notifier_anniversaires() returns void
language plpgsql security definer set search_path = public, private as $$
declare r record; v_today date := (now() at time zone 'Europe/Paris')::date;
begin
  for r in
    select m.id, m.team_id, m.display_name from player_profiles p join members m on m.id = p.member_id
    where p.birth_day = extract(day from v_today) and p.birth_month = extract(month from v_today)
      and not exists (select 1 from anniversaires_envoyes e where e.member_id = m.id and e.jour = v_today)
  loop
    insert into anniversaires_envoyes(member_id, jour) values (r.id, v_today);
    perform private.enqueue(array(select user_id from members where team_id = r.team_id and id <> r.id),
      '🎂 Anniversaire', 'C''est l''anniversaire de ' || r.display_name || ' aujourd''hui ! Souhaite-lui dans le groupe 🎉', '/messages/equipe', 'anniversaires');
  end loop;
end $$;

create or replace function private.demander_ressenti() returns trigger
language plpgsql security definer set search_path = public, private as $$
begin
  if new.status = 'termine' and old.status is distinct from 'termine' then
    perform private.enqueue(array(select m.user_id from match_lineup l join members m on m.id = l.member_id where l.event_id = new.event_id),
      '💬 Comment tu te sens ?', 'Donne ta forme et ta fatigue après le match, en 2 clics.', '/match/' || new.event_id, 'ressenti');
  end if;
  return null;
end $$;

create or replace function private.notify_coup_envoi() returns trigger
language plpgsql security definer set search_path = public, private as $$
declare e events;
begin
  if new.status = 'premiere' and old.status = 'avant' then
    select * into e from events where id = new.event_id;
    perform private.enqueue(array(select user_id from members where team_id = e.team_id),
      '🟢 Coup d''envoi', 'Simencourt vs ' || coalesce(e.opponent, '?') || ' : suis le match en direct.', '/match/' || e.id, 'coup_envoi');
  end if;
  return null;
end $$;

create or replace function private.notify_task() returns trigger
language plpgsql security definer set search_path = public, private as $$
declare e events;
begin
  if new.member_id is not null and new.member_id is distinct from (case when tg_op = 'UPDATE' then old.member_id end)
     and new.member_id is distinct from private.my_member_id(private.event_team(new.event_id)) then
    select * into e from events where id = new.event_id;
    perform private.enqueue(array(select user_id from members where id = new.member_id), '🧺 Tâche : ' || new.label,
      'Pour ' || coalesce('le match vs ' || e.opponent, 'l''entraînement') || ' du ' || private.fmt_date(e.starts_at) || '.', '/evenement/' || e.id, 'taches');
  end if;
  return null;
end $$;

-- ===== Parents rattachés à une joueuse (par le coach) =====
create table parent_links (
  parent_id uuid not null references members(id) on delete cascade,
  joueuse_id uuid not null references members(id) on delete cascade,
  primary key (parent_id, joueuse_id)
);
create index parent_links_joueuse on parent_links(joueuse_id);
create or replace function private.check_parent_link() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from members p join members j on j.team_id = p.team_id
                 where p.id = new.parent_id and p.role = 'parent' and j.id = new.joueuse_id and j.role = 'joueuse') then
    raise exception 'lien_parent_invalide';
  end if;
  return new;
end $$;
create trigger parent_links_check before insert or update on parent_links for each row execute function private.check_parent_link();
alter table parent_links enable row level security;
create policy parent_links_read on parent_links for select using (private.my_role(private.member_team(parent_id)) is not null);
create policy parent_links_coach on parent_links for all
  using (private.my_role(private.member_team(parent_id)) = 'coach') with check (private.my_role(private.member_team(parent_id)) = 'coach');
revoke all on parent_links from anon, authenticated;
grant select, insert, delete on parent_links to authenticated;

create or replace function private.parents_de(p_member uuid) returns uuid[]
language sql stable security definer set search_path = public as $$
  select coalesce(array_agg(m.user_id), '{}') from parent_links l join members m on m.id = l.parent_id where l.joueuse_id = p_member and m.user_id is not null
$$;

create or replace function private.notify_convocation() returns trigger
language plpgsql security definer set search_path = public, private as $$
declare e events; v_nom text; v_txt text;
begin
  select * into e from events where id = new.event_id;
  select display_name into v_nom from members where id = new.member_id;
  v_txt := case when e.kind = 'match' then 'Match vs ' || coalesce(e.opponent, '?') else 'Entraînement' end || ' le ' || private.fmt_date(e.starts_at);
  perform private.enqueue(array(select user_id from members where id = new.member_id), '📋 Convocation', v_txt || '. Réponds dans l''appli.', '/evenement/' || e.id);
  perform private.enqueue(private.parents_de(new.member_id), '📋 Convocation de ' || v_nom, v_txt || '.', '/evenement/' || e.id);
  return null;
end $$;

create or replace function private.notify_horaire() returns trigger
language plpgsql security definer set search_path = public, private as $$
begin
  if new.starts_at is distinct from old.starts_at or new.meet_at is distinct from old.meet_at then
    perform private.enqueue(array(
        select m.user_id from convocations c join members m on m.id = c.member_id where c.event_id = new.id
        union select unnest(private.parents_de(c.member_id)) from convocations c where c.event_id = new.id),
      '⏰ Changement d''horaire', coalesce('Match vs ' || new.opponent, 'Entraînement') || ' : désormais le ' || private.fmt_date(new.starts_at) || '.',
      '/evenement/' || new.id);
  end if;
  return null;
end $$;

-- ===== Rappel la veille du match, à 19h (heure de Paris) =====
alter table events add column rappel_veille_at timestamptz;
create or replace function private.rappel_veille(p_now timestamptz default now()) returns int
language plpgsql security definer set search_path = public, private as $$
declare v_local timestamp := p_now at time zone 'Europe/Paris'; v_n int := 0; e events; v_txt text;
begin
  if extract(hour from v_local) <> 19 then return 0; end if;
  for e in select * from events where kind = 'match' and rappel_veille_at is null
           and (starts_at at time zone 'Europe/Paris')::date = v_local::date + 1 loop
    v_txt := 'vs ' || coalesce(e.opponent, '?') || ' à ' || to_char(e.starts_at at time zone 'Europe/Paris', 'HH24"h"MI')
      || coalesce(' · RDV ' || to_char(e.meet_at at time zone 'Europe/Paris', 'HH24"h"MI'), '') || coalesce(' · ' || e.location, '');
    perform private.enqueue(array(
        select m.user_id from convocations c join members m on m.id = c.member_id where c.event_id = e.id and c.status in ('presente', 'incertaine')
        union select unnest(private.parents_de(c.member_id)) from convocations c where c.event_id = e.id and c.status in ('presente', 'incertaine')),
      '⚽ Demain, match !', v_txt, '/evenement/' || e.id, 'rappel_veille');
    update events set rappel_veille_at = p_now where id = e.id;
    v_n := v_n + 1;
  end loop;
  return v_n;
end $$;

-- ===== Messages programmés =====
create table messages_programmes (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references teams(id) on delete cascade,
  channel channel_kind not null,
  author_member_id uuid references members(id) on delete cascade,
  body text not null check (length(trim(body)) between 1 and 2000),
  envoyer_a timestamptz not null,
  envoye_at timestamptz,
  created_at timestamptz not null default now()
);
create index messages_programmes_due on messages_programmes(envoyer_a) where envoye_at is null;
create index messages_programmes_team on messages_programmes(team_id);
create index messages_programmes_author on messages_programmes(author_member_id);
create or replace function private.programme_author() returns trigger
language plpgsql security definer set search_path = public, private as $$
begin
  new.author_member_id := private.my_member_id(new.team_id); new.envoye_at := null; new.created_at := now();
  if new.envoyer_a <= now() then raise exception using errcode = '23514', message = 'envoi_dans_le_passe'; end if;
  return new;
end $$;
create trigger messages_programmes_author before insert on messages_programmes for each row execute function private.programme_author();
alter table messages_programmes enable row level security;
create policy programmes_own_read on messages_programmes for select using (author_member_id = private.my_member_id(team_id));
create policy programmes_own_insert on messages_programmes for insert with check (private.can_write_channel(team_id, channel));
create policy programmes_own_delete on messages_programmes for delete using (author_member_id = private.my_member_id(team_id) and envoye_at is null);
revoke all on messages_programmes from anon, authenticated;
grant select, delete on messages_programmes to authenticated;
grant insert (team_id, channel, body, envoyer_a) on messages_programmes to authenticated;

-- L'auteur d'un message est toujours la personne connectée ; un envoi programmé (sans session) garde son auteur.
create or replace function private.set_author() returns trigger
language plpgsql security definer set search_path = public, private as $$
begin
  new.author_member_id := case when auth.uid() is null then nullif(current_setting('app.auteur_programme', true), '')::uuid
                               else private.my_member_id(new.team_id) end;
  new.created_at := now(); new.deleted_at := null; return new;
end $$;

create or replace function private.envoyer_programmes() returns int
language plpgsql security definer set search_path = public, private as $$
declare r messages_programmes; v_n int := 0;
begin
  for r in select * from messages_programmes where envoye_at is null and envoyer_a <= now() order by envoyer_a for update skip locked loop
    perform set_config('app.auteur_programme', r.author_member_id::text, true);
    insert into messages(team_id, channel, body) values (r.team_id, r.channel, r.body);
    update messages_programmes set envoye_at = now() where id = r.id;
    v_n := v_n + 1;
  end loop;
  perform set_config('app.auteur_programme', '', true);
  return v_n;
end $$;
revoke execute on function private.rappel_veille(timestamptz), private.envoyer_programmes(), private.enqueue(uuid[], text, text, text, text) from public, anon, authenticated;
