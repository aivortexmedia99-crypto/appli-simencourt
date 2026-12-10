-- Design 1 : photos de profil, logos des clubs adverses, photo d'équipe (espace d'images public, noms de fichiers aléatoires).
insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
values ('visuels', 'visuels', true, 2097152, '{image/png,image/jpeg,image/webp}')
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- Chemins : avatars/<équipe>/<membre>/…, logos/<équipe>/…, equipe/<équipe>/…
create or replace function private.visuel_team(p_name text) returns uuid
language sql immutable set search_path = public, storage as $$
  select case when (storage.foldername(p_name))[2] ~ '^[0-9a-f-]{36}$' then (storage.foldername(p_name))[2]::uuid end
$$;
create or replace function private.visuel_membre(p_name text) returns uuid
language sql immutable set search_path = public, storage as $$
  select case when (storage.foldername(p_name))[3] ~ '^[0-9a-f-]{36}$' then (storage.foldername(p_name))[3]::uuid end
$$;
create policy visuels_insert on storage.objects for insert with check (
  bucket_id = 'visuels' and (
    ((storage.foldername(name))[1] = 'avatars' and private.visuel_membre(name) = private.my_member_id(private.visuel_team(name)))
    or ((storage.foldername(name))[1] in ('logos', 'equipe') and private.my_role(private.visuel_team(name)) = 'coach')));
create policy visuels_delete on storage.objects for delete using (
  bucket_id = 'visuels' and (
    ((storage.foldername(name))[1] = 'avatars' and private.visuel_membre(name) = private.my_member_id(private.visuel_team(name)))
    or private.my_role(private.visuel_team(name)) = 'coach'));

-- Photo de profil
alter table members add column avatar_path text check (length(avatar_path) <= 200);
grant select (avatar_path) on members to authenticated;
create or replace view members_public with (security_invoker = true) as
  select id, team_id, user_id, role, display_name, created_at, bureau, avatar_path
  from members
  where private.my_role(team_id) is not null;
revoke all on members_public from anon;
grant select on members_public to authenticated;

create or replace function ma_photo(p_team uuid, p_path text) returns void
language plpgsql security definer set search_path = public, private as $$
declare v_me uuid := private.my_member_id(p_team);
begin
  if v_me is null then raise exception 'non_autorise'; end if;
  if p_path is not null and p_path not like 'avatars/' || p_team || '/' || v_me || '/%' then raise exception 'chemin_invalide'; end if;
  update members set avatar_path = p_path where id = v_me;
end $$;
revoke execute on function ma_photo(uuid, text) from public, anon;
grant execute on function ma_photo(uuid, text) to authenticated;

-- Logos des clubs adverses (clé = nom normalisé, comme la fiche adversaire)
create table logos_adversaires (
  team_id uuid not null references teams(id) on delete cascade,
  adversaire text not null check (length(adversaire) between 1 and 80),
  path text not null check (length(path) <= 200),
  primary key (team_id, adversaire)
);
alter table logos_adversaires enable row level security;
create policy logos_read on logos_adversaires for select using (private.my_role(team_id) is not null);
create policy logos_coach on logos_adversaires for all using (private.my_role(team_id) = 'coach') with check (private.my_role(team_id) = 'coach');
revoke all on logos_adversaires from anon, authenticated;
grant select, insert, update, delete on logos_adversaires to authenticated;

-- Photo d'équipe (fond de l'accueil)
alter table teams add column photo_path text check (length(photo_path) <= 200);
