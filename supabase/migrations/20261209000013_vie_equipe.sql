-- Lot 3 : anniversaires (jour et mois seulement), ressenti après match.

-- ===== Anniversaires =====
alter table player_profiles add column birth_day smallint, add column birth_month smallint;
alter table player_profiles add constraint anniversaire_valide check (
  (birth_day is null) = (birth_month is null)
  and (birth_day is null or (birth_month between 1 and 12 and birth_day between 1 and 31
       and birth_day <= extract(day from (make_date(2000, birth_month, 1) + interval '1 month - 1 day'))))
);

create table anniversaires_envoyes (
  member_id uuid not null references members(id) on delete cascade,
  jour date not null,
  primary key (member_id, jour)
);
alter table anniversaires_envoyes enable row level security;
revoke all on anniversaires_envoyes from anon, authenticated;

-- Chaque matin : prévient l'équipe des anniversaires du jour (une seule fois par jour).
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
      '🎂 Anniversaire', 'C''est l''anniversaire de ' || r.display_name || ' aujourd''hui ! Souhaite-lui dans le groupe 🎉', '/messages/equipe');
  end loop;
end $$;
revoke execute on function private.notifier_anniversaires() from public, anon, authenticated;

-- ===== Ressenti après match =====
create table match_feedback (
  event_id uuid not null references events(id) on delete cascade,
  member_id uuid not null references members(id) on delete cascade,
  forme smallint not null check (forme between 1 and 5),
  fatigue smallint not null check (fatigue between 1 and 5),
  created_at timestamptz not null default now(),
  primary key (event_id, member_id)
);
alter table match_feedback enable row level security;
create policy feedback_read on match_feedback for select
  using (private.is_my_member(member_id) or private.my_role(private.event_team(event_id)) = 'coach');
create policy feedback_write on match_feedback for insert
  with check (private.is_my_member(member_id) and private.event_team(event_id) = private.member_team(member_id));
create policy feedback_update on match_feedback for update
  using (private.is_my_member(member_id)) with check (private.is_my_member(member_id));
revoke all on match_feedback from anon, authenticated;
grant select, insert, update on match_feedback to authenticated;

-- À la fin du match, les joueuses de la feuille sont invitées à donner leur ressenti.
create or replace function private.demander_ressenti() returns trigger
language plpgsql security definer set search_path = public, private as $$
begin
  if new.status = 'termine' and old.status is distinct from 'termine' then
    perform private.enqueue(array(select m.user_id from match_lineup l join members m on m.id = l.member_id where l.event_id = new.event_id),
      '💬 Comment tu te sens ?', 'Donne ta forme et ta fatigue après le match, en 2 clics.', '/match/' || new.event_id);
  end if;
  return null;
end $$;
create trigger match_sheets_ressenti after update on match_sheets for each row execute function private.demander_ressenti();
