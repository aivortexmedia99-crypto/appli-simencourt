-- RGPD : accord à la politique de confidentialité, quitter l'équipe, supprimer son compte.

-- Accord (par personne, avec la version du texte accepté).
create table consentements (
  user_id uuid primary key references auth.users(id) on delete cascade,
  version int not null,
  accepte_le timestamptz not null default now()
);
alter table consentements enable row level security;
revoke all on consentements from anon, authenticated;

create or replace function ma_version_confidentialite() returns int
language sql stable security definer set search_path = public as $$
  select version from consentements where user_id = auth.uid()
$$;
create or replace function accepter_confidentialite(p_version int) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'non_connecte'; end if;
  insert into consentements(user_id, version) values (auth.uid(), p_version)
  on conflict (user_id) do update set version = excluded.version, accepte_le = now();
end $$;

-- Les paiements restent en trésorerie quand une joueuse part (pièce comptable), avec son nom.
alter table payments add column payeur_nom text;
alter table payments alter column member_id drop not null;
alter table payments drop constraint payments_member_id_fkey;
alter table payments add constraint payments_member_id_fkey foreign key (member_id) references members(id) on delete set null;

create or replace function private.garder_nom_payeur() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update payments set payeur_nom = old.display_name where member_id = old.id;
  return old;
end $$;
create trigger members_garder_nom_payeur before delete on members for each row execute function private.garder_nom_payeur();

-- Quitter une équipe : supprime son appartenance et les données liées (santé, objectifs, fiche…).
create or replace function quitter_equipe(p_team uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'non_connecte'; end if;
  delete from members where team_id = p_team and user_id = auth.uid();
end $$;

-- Supprimer son compte : toutes ses équipes, son accord, puis l'utilisateur lui-même.
create or replace function supprimer_mon_compte() returns void
language plpgsql security definer set search_path = public, auth as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'non_connecte'; end if;
  delete from members where user_id = v_uid;
  delete from consentements where user_id = v_uid;
  delete from auth.users where id = v_uid;
end $$;

revoke execute on function ma_version_confidentialite(), accepter_confidentialite(int), quitter_equipe(uuid), supprimer_mon_compte() from public, anon;
grant execute on function ma_version_confidentialite(), accepter_confidentialite(int), quitter_equipe(uuid), supprimer_mon_compte() to authenticated;
