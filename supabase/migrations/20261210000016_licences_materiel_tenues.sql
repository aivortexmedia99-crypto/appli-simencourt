-- Lot 6 : licences et certificats médicaux, matériel prêté, commandes groupées de tenues.

-- ===== Licences : visibles par la joueuse et les coachs seulement =====
create table licences (
  member_id uuid primary key references members(id) on delete cascade,
  numero text check (numero ~ '^[0-9A-Za-z -]{1,20}$'),
  validee boolean not null default false,
  certificat_jusquau date,
  updated_at timestamptz not null default now()
);
alter table licences enable row level security;
create policy licences_rw on licences for all
  using (private.is_my_member(member_id) or private.my_role(private.member_team(member_id)) = 'coach')
  with check (private.is_my_member(member_id) or private.my_role(private.member_team(member_id)) = 'coach');
revoke all on licences from anon, authenticated;
grant select, insert, update, delete on licences to authenticated;

-- Rappel à J-30, J-7 et le jour de fin du certificat (joueuse + coachs). Lancé chaque matin.
create or replace function private.rappeler_certificats() returns void
language plpgsql security definer set search_path = public, private as $$
declare r record; v_jours int;
begin
  for r in select l.certificat_jusquau, m.user_id, m.display_name, m.team_id
           from licences l join members m on m.id = l.member_id
           where l.certificat_jusquau - current_date in (30, 7, 0) loop
    v_jours := r.certificat_jusquau - current_date;
    perform private.enqueue(array[r.user_id], '🩺 Ton certificat médical',
      case when v_jours = 0 then 'Il expire aujourd''hui : pense à le renouveler.' else 'Il expire dans ' || v_jours || ' jours : pense à le renouveler.' end, '/reglages');
    perform private.enqueue(array(select user_id from members where team_id = r.team_id and role = 'coach'),
      '🩺 Certificat médical de ' || r.display_name,
      case when v_jours = 0 then 'Expire aujourd''hui.' else 'Expire dans ' || v_jours || ' jours.' end, '/licences');
  end loop;
end $$;
revoke execute on function private.rappeler_certificats() from public, anon, authenticated;

-- ===== Matériel prêté =====
create table materiel (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references teams(id) on delete cascade,
  nom text not null check (length(trim(nom)) between 1 and 60),
  categorie text not null check (categorie in ('maillots', 'chasubles', 'ballons', 'soins', 'autre')),
  detenteur uuid references members(id) on delete set null,
  depuis date not null default current_date,
  note text check (length(note) <= 120),
  created_at timestamptz not null default now()
);
create index materiel_team on materiel(team_id);
create or replace function private.materiel_depuis() returns trigger language plpgsql set search_path = public as $$
begin
  if tg_op = 'UPDATE' and new.detenteur is distinct from old.detenteur then new.depuis := current_date; end if;
  return new;
end $$;
create trigger materiel_depuis before update on materiel for each row execute function private.materiel_depuis();
alter table materiel enable row level security;
create policy materiel_read on materiel for select using (private.my_role(team_id) is not null);
create policy materiel_coach on materiel for all using (private.my_role(team_id) = 'coach') with check (private.my_role(team_id) = 'coach');
revoke all on materiel from anon, authenticated;
grant select, insert, update, delete on materiel to authenticated;

-- ===== Commandes groupées de tenues =====
create table tenue_campagnes (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references teams(id) on delete cascade,
  titre text not null check (length(trim(titre)) between 1 and 60),
  date_limite date not null,
  created_at timestamptz not null default now()
);
create table tenue_articles (
  id uuid primary key default gen_random_uuid(),
  campagne_id uuid not null references tenue_campagnes(id) on delete cascade,
  nom text not null check (length(trim(nom)) between 1 and 40),
  prix_cents int not null check (prix_cents between 0 and 100000)
);
create table tenue_commandes (
  id uuid primary key default gen_random_uuid(),
  article_id uuid not null references tenue_articles(id) on delete cascade,
  member_id uuid not null references members(id) on delete cascade,
  taille text not null check (taille in ('4 ans', '6 ans', '8 ans', '10 ans', '12 ans', '14 ans', 'XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL')),
  quantite int not null default 1 check (quantite between 1 and 10),
  flocage text check (length(flocage) <= 20),
  created_at timestamptz not null default now()
);
create index tenue_commandes_article on tenue_commandes(article_id);
create index tenue_articles_campagne on tenue_articles(campagne_id);

create or replace function private.campagne_team(p_campagne uuid) returns uuid
language sql stable security definer set search_path = public as $$ select team_id from tenue_campagnes where id = p_campagne $$;
create or replace function private.article_ouvert(p_article uuid) returns uuid
language sql stable security definer set search_path = public as $$
  select c.team_id from tenue_articles a join tenue_campagnes c on c.id = a.campagne_id
  where a.id = p_article and c.date_limite >= current_date $$;
create or replace function private.article_team(p_article uuid) returns uuid
language sql stable security definer set search_path = public as $$
  select c.team_id from tenue_articles a join tenue_campagnes c on c.id = a.campagne_id where a.id = p_article $$;
revoke execute on function private.campagne_team(uuid), private.article_ouvert(uuid), private.article_team(uuid) from public, anon;
grant execute on function private.campagne_team(uuid), private.article_ouvert(uuid), private.article_team(uuid) to authenticated;

alter table tenue_campagnes enable row level security;
alter table tenue_articles enable row level security;
alter table tenue_commandes enable row level security;
create policy campagnes_read on tenue_campagnes for select using (private.my_role(team_id) is not null);
create policy campagnes_coach on tenue_campagnes for all using (private.my_role(team_id) = 'coach') with check (private.my_role(team_id) = 'coach');
create policy articles_read on tenue_articles for select using (private.my_role(private.campagne_team(campagne_id)) is not null);
create policy articles_coach on tenue_articles for all
  using (private.my_role(private.campagne_team(campagne_id)) = 'coach') with check (private.my_role(private.campagne_team(campagne_id)) = 'coach');
-- Chacune gère ses commandes tant que la campagne est ouverte ; le coach voit et gère tout.
create policy commandes_read on tenue_commandes for select
  using (private.is_my_member(member_id) or private.my_role(private.article_team(article_id)) = 'coach');
create policy commandes_own on tenue_commandes for all
  using (private.is_my_member(member_id) and private.article_ouvert(article_id) is not null)
  with check (private.is_my_member(member_id) and private.article_ouvert(article_id) = private.member_team(member_id));
create policy commandes_coach on tenue_commandes for all
  using (private.my_role(private.article_team(article_id)) = 'coach')
  with check (private.my_role(private.article_team(article_id)) = 'coach' and private.article_team(article_id) = private.member_team(member_id));
revoke all on tenue_campagnes, tenue_articles, tenue_commandes from anon, authenticated;
grant select, insert, update, delete on tenue_campagnes, tenue_articles, tenue_commandes to authenticated;
