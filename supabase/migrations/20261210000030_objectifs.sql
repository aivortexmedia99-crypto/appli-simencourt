-- Club 4 : objectifs personnels de la joueuse, suivis avec le coach.
create table objectifs (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references members(id) on delete cascade,
  texte text not null check (length(trim(texte)) between 1 and 200),
  echeance date,
  atteint boolean not null default false,
  commentaire_coach text check (length(commentaire_coach) <= 300),
  created_at timestamptz not null default now()
);
create index objectifs_member on objectifs(member_id);
alter table objectifs enable row level security;
create policy objectifs_rw on objectifs for all
  using (private.is_my_member(member_id) or private.my_role(private.member_team(member_id)) = 'coach')
  with check (private.is_my_member(member_id) or private.my_role(private.member_team(member_id)) = 'coach');
revoke all on objectifs from anon, authenticated;
grant select, insert, update, delete on objectifs to authenticated;

-- Notifications : la joueuse quand le coach propose ou commente, le staff quand c'est atteint.
create or replace function private.notifier_objectif() returns trigger
language plpgsql security definer set search_path = public, private as $$
declare v_team uuid := private.member_team(new.member_id); v_joueuse uuid; v_nom text;
begin
  select user_id, display_name into v_joueuse, v_nom from members where id = new.member_id;
  if v_joueuse is distinct from auth.uid() and (tg_op = 'INSERT' or new.commentaire_coach is distinct from old.commentaire_coach) then
    perform private.enqueue(array[v_joueuse], '🎯 Tes objectifs', case when tg_op = 'INSERT' then 'Le coach t''a proposé un objectif : ' || new.texte else 'Le coach a commenté : ' || new.texte end, '/objectifs');
  end if;
  if tg_op = 'UPDATE' and new.atteint and not old.atteint and v_joueuse = auth.uid() then
    perform private.enqueue(array(select user_id from members where team_id = v_team and role = 'coach'), '🎯 Objectif atteint', v_nom || ' : ' || new.texte, '/objectifs');
  end if;
  return new;
end $$;
create trigger objectifs_notifier after insert or update on objectifs for each row execute function private.notifier_objectif();
