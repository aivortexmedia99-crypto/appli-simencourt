-- Étape 4 : messagerie de groupe, annonces, réactions, non-lus, notifications push et relances.

create type channel_kind as enum ('annonces', 'equipe', 'joueuses', 'staff');

-- Qui lit / écrit dans quel salon.
create or replace function private.can_read_channel(p_team uuid, p_channel channel_kind) returns boolean
language sql stable security definer set search_path = public, private as $$
  select case p_channel
    when 'annonces' then private.my_role(p_team) is not null
    when 'equipe'   then private.my_role(p_team) is not null
    when 'joueuses' then coalesce(private.my_role(p_team) in ('coach', 'arbitre', 'joueuse'), false)
    when 'staff'    then coalesce(private.my_role(p_team) in ('coach', 'arbitre'), false)
  end
$$;
create or replace function private.can_write_channel(p_team uuid, p_channel channel_kind) returns boolean
language sql stable security definer set search_path = public, private as $$
  select case when p_channel = 'annonces' then coalesce(private.my_role(p_team) = 'coach', false)
              else private.can_read_channel(p_team, p_channel) end
$$;
create or replace function private.role_reads(p_role member_role, p_channel channel_kind) returns boolean
language sql immutable as $$
  select case p_channel when 'joueuses' then p_role in ('coach', 'arbitre', 'joueuse')
                        when 'staff' then p_role in ('coach', 'arbitre') else true end
$$;
create or replace function private.my_member_id(p_team uuid) returns uuid
language sql stable security definer set search_path = public as
$$ select id from members where team_id = p_team and user_id = auth.uid() $$;

create table messages (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references teams(id) on delete cascade,
  channel channel_kind not null,
  author_member_id uuid references members(id) on delete set null,
  body text not null check (length(trim(body)) between 1 and 2000),
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index messages_team_channel on messages(team_id, channel, created_at);
create index messages_author on messages(author_member_id);

create table message_reactions (
  message_id uuid not null references messages(id) on delete cascade,
  member_id uuid not null references members(id) on delete cascade,
  emoji text not null check (emoji in ('👍', '❤️', '😂', '⚽', '🔥', '👏')),
  primary key (message_id, member_id, emoji)
);
create index message_reactions_member on message_reactions(member_id);

create table channel_reads (
  member_id uuid not null references members(id) on delete cascade,
  channel channel_kind not null,
  last_read_at timestamptz not null default now(),
  primary key (member_id, channel)
);

create table member_prefs (
  member_id uuid primary key references members(id) on delete cascade,
  muted_channels channel_kind[] not null default '{}',
  notif_buts boolean not null default true
);

create table push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  endpoint text not null unique check (endpoint like 'https://%' and length(endpoint) <= 1000),
  p256dh text not null check (length(p256dh) <= 200),
  auth text not null check (length(auth) <= 100),
  created_at timestamptz not null default now()
);
create index push_subscriptions_user on push_subscriptions(user_id);

-- File d'envoi : remplie par la base, vidée par la fonction serveur « push-flush ». Invisible depuis l'appli.
create table notif_outbox (
  id bigint generated always as identity primary key,
  user_id uuid not null,
  title text not null,
  body text not null,
  url text not null default '/',
  created_at timestamptz not null default now()
);

alter table convocations add column relance_veille_at timestamptz, add column relance_jour_at timestamptz;

-- Auteur et membre remplis par la base (on ne peut pas écrire au nom d'une autre).
create or replace function private.set_author() returns trigger
language plpgsql security definer set search_path = public, private as $$
begin new.author_member_id := private.my_member_id(new.team_id); new.created_at := now(); new.deleted_at := null; return new; end $$;
create trigger messages_set_author before insert on messages for each row execute function private.set_author();

create or replace function private.set_reaction_member() returns trigger
language plpgsql security definer set search_path = public, private as $$
begin new.member_id := private.my_member_id((select team_id from messages where id = new.message_id)); return new; end $$;
create trigger reactions_set_member before insert on message_reactions for each row execute function private.set_reaction_member();

alter table messages enable row level security;
alter table message_reactions enable row level security;
alter table channel_reads enable row level security;
alter table member_prefs enable row level security;
alter table push_subscriptions enable row level security;
alter table notif_outbox enable row level security;

create policy messages_read on messages for select using (private.can_read_channel(team_id, channel));
create policy messages_write on messages for insert with check (private.can_write_channel(team_id, channel));
create policy messages_delete on messages for update
  using (author_member_id = private.my_member_id(team_id) or private.my_role(team_id) = 'coach');
create policy reactions_read on message_reactions for select
  using (exists (select 1 from messages m where m.id = message_id));
create policy reactions_write on message_reactions for insert
  with check (private.is_my_member(member_id) and exists (select 1 from messages m where m.id = message_id));
create policy reactions_delete on message_reactions for delete using (private.is_my_member(member_id));
create policy prefs_own on member_prefs for all using (private.is_my_member(member_id)) with check (private.is_my_member(member_id));
create policy subs_own on push_subscriptions for all using (user_id = auth.uid()) with check (user_id = auth.uid());

revoke all on messages, message_reactions, channel_reads, member_prefs, push_subscriptions, notif_outbox from anon, authenticated;
grant select on messages to authenticated;
grant insert (team_id, channel, body) on messages to authenticated;
grant update (deleted_at) on messages to authenticated;
grant select, delete on message_reactions to authenticated;
grant insert (message_id, emoji) on message_reactions to authenticated;
grant select, insert, update on member_prefs to authenticated;
grant select, insert, delete on push_subscriptions to authenticated;

-- Non-lus et marquage comme lu.
create or replace function unread_counts(p_team uuid) returns table (channel channel_kind, n int)
language sql stable security definer set search_path = public, private as $$
  select m.channel, count(*)::int from messages m
  left join channel_reads r on r.member_id = private.my_member_id(p_team) and r.channel = m.channel
  where m.team_id = p_team and m.deleted_at is null and private.can_read_channel(p_team, m.channel)
    and m.author_member_id is distinct from private.my_member_id(p_team)
    and m.created_at > coalesce(r.last_read_at, '-infinity')
  group by m.channel
$$;
create or replace function mark_read(p_team uuid, p_channel channel_kind) returns void
language sql security definer set search_path = public, private as $$
  insert into channel_reads(member_id, channel, last_read_at)
  select private.my_member_id(p_team), p_channel, now() where private.my_member_id(p_team) is not null
  on conflict (member_id, channel) do update set last_read_at = now()
$$;

-- Ajout dans la file de notifications.
create or replace function private.enqueue(p_users uuid[], p_title text, p_body text, p_url text) returns void
language sql security definer set search_path = public as $$
  insert into notif_outbox(user_id, title, body, url)
  select distinct u, left(p_title, 80), left(p_body, 180), p_url from unnest(p_users) u where u is not null
$$;

create or replace function private.notify_message() returns trigger
language plpgsql security definer set search_path = public, private as $$
declare v_author text; v_label text;
begin
  select display_name into v_author from members where id = new.author_member_id;
  v_label := case new.channel when 'annonces' then '📢 Annonce' when 'equipe' then '💬 Équipe'
                              when 'joueuses' then '💬 Joueuses' else '💬 Staff' end;
  perform private.enqueue(array(
    select m.user_id from members m left join member_prefs p on p.member_id = m.id
    where m.team_id = new.team_id and m.id is distinct from new.author_member_id
      and private.role_reads(m.role, new.channel) and not (new.channel = any(coalesce(p.muted_channels, '{}')))
  ), v_label || ' · ' || coalesce(v_author, ''), new.body, '/messages/' || new.channel);
  return null;
end $$;
create trigger messages_notify after insert on messages for each row execute function private.notify_message();

create or replace function private.fmt_date(t timestamptz) returns text language sql immutable as
$$ select to_char(t at time zone 'Europe/Paris', 'DD/MM à HH24"h"MI') $$;

create or replace function private.notify_convocation() returns trigger
language plpgsql security definer set search_path = public, private as $$
declare e events;
begin
  select * into e from events where id = new.event_id;
  perform private.enqueue(array(select user_id from members where id = new.member_id),
    '📋 Convocation', case when e.kind = 'match' then 'Match vs ' || coalesce(e.opponent, '?') else 'Entraînement' end
      || ' le ' || private.fmt_date(e.starts_at) || '. Réponds dans l''appli.', '/evenement/' || e.id);
  return null;
end $$;
create trigger convocations_notify after insert on convocations for each row execute function private.notify_convocation();

create or replace function private.notify_horaire() returns trigger
language plpgsql security definer set search_path = public, private as $$
begin
  if new.starts_at is distinct from old.starts_at or new.meet_at is distinct from old.meet_at then
    perform private.enqueue(array(select m.user_id from convocations c join members m on m.id = c.member_id where c.event_id = new.id),
      '⏰ Changement d''horaire', coalesce('Match vs ' || new.opponent, 'Entraînement') || ' : désormais le ' || private.fmt_date(new.starts_at) || '.',
      '/evenement/' || new.id);
  end if;
  return null;
end $$;
create trigger events_notify_horaire after update on events for each row execute function private.notify_horaire();

create or replace function private.notify_but() returns trigger
language plpgsql security definer set search_path = public, private as $$
declare e events; v_nous int; v_adv int;
begin
  if new.kind <> 'but' then return null; end if;
  select * into e from events where id = new.event_id;
  select count(*) filter (where side = 'nous'), count(*) filter (where side = 'adverse') into v_nous, v_adv
    from match_actions where event_id = new.event_id and kind = 'but';
  perform private.enqueue(array(
    select m.user_id from members m left join member_prefs p on p.member_id = m.id
    where m.team_id = e.team_id and coalesce(p.notif_buts, true)
  ), case when new.side = 'nous' then '⚽ But de Simencourt !' else '⚽ But de ' || coalesce(e.opponent, 'l''adversaire') end,
     'Simencourt ' || v_nous || ' - ' || v_adv || ' ' || coalesce(e.opponent, '') || ' (' || new.minute || ''')', '/match/' || e.id);
  return null;
end $$;
create trigger match_actions_notify after insert on match_actions for each row execute function private.notify_but();

create or replace function private.notify_coup_envoi() returns trigger
language plpgsql security definer set search_path = public, private as $$
declare e events;
begin
  if new.status = 'premiere' and old.status = 'avant' then
    select * into e from events where id = new.event_id;
    perform private.enqueue(array(select user_id from members where team_id = e.team_id),
      '🟢 Coup d''envoi', 'Simencourt vs ' || coalesce(e.opponent, '?') || ' : suis le match en direct.', '/match/' || e.id);
  end if;
  return null;
end $$;
create trigger match_sheets_notify after update on match_sheets for each row execute function private.notify_coup_envoi();

-- Relances automatiques (appelée chaque heure) : la veille à 19h et le jour J à 8h, sans réponse uniquement.
-- Le lien de la notification est personnel (/r/<jeton>) : elle n'est envoyée qu'à la joueuse concernée.
create or replace function planifier_relances(p_now timestamptz default now()) returns int
language plpgsql security definer set search_path = public, private as $$
declare v_local timestamp := p_now at time zone 'Europe/Paris'; v_n int := 0; r record;
begin
  for r in
    select c.id, c.response_token, m.user_id, e.kind, e.opponent, e.starts_at,
           case when extract(hour from v_local) = 19 then 'veille' else 'jour' end as slot
    from convocations c join members m on m.id = c.member_id join events e on e.id = c.event_id
    where c.status = 'en_attente' and m.user_id is not null and e.starts_at > p_now and (
      (extract(hour from v_local) = 19 and (e.starts_at at time zone 'Europe/Paris')::date = v_local::date + 1 and c.relance_veille_at is null)
      or (extract(hour from v_local) = 8 and (e.starts_at at time zone 'Europe/Paris')::date = v_local::date and c.relance_jour_at is null))
  loop
    perform private.enqueue(array[r.user_id], 'Rappel : tu n''as pas répondu',
      case when r.kind = 'match' then 'Match vs ' || coalesce(r.opponent, '?') else 'Entraînement' end || ' le ' || private.fmt_date(r.starts_at) || '. Présente ?',
      '/r/' || r.response_token);
    if r.slot = 'veille' then update convocations set relance_veille_at = p_now where id = r.id;
    else update convocations set relance_jour_at = p_now where id = r.id; end if;
    v_n := v_n + 1;
  end loop;
  return v_n;
end $$;

revoke execute on function unread_counts(uuid), mark_read(uuid, channel_kind), planifier_relances(timestamptz) from public, anon, authenticated;
grant execute on function unread_counts(uuid), mark_read(uuid, channel_kind) to authenticated;
revoke execute on all functions in schema private from public, anon;
grant execute on all functions in schema private to authenticated;
