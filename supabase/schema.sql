-- =====================================================================
-- Présences taekwondo – schéma Supabase (Postgres)
-- À exécuter une fois dans Supabase > SQL Editor.
-- =====================================================================

-- ---------- Tables ----------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  role text not null default 'coach' check (role in ('coach','admin')),
  approved boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  position int not null default 0
);

create table public.athletes (
  id uuid primary key default gen_random_uuid(),
  first_name text not null check (length(trim(first_name)) > 0),
  group_id uuid not null references public.groups(id),
  active boolean not null default true,      -- désactivation plutôt que suppression
  created_at timestamptz not null default now()
);

create table public.sessions (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id),
  weekday smallint not null check (weekday between 0 and 6),  -- 0 = dimanche
  start_time time not null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Une occurrence = une séance à une date donnée
create table public.session_occurrences (
  session_id uuid not null references public.sessions(id),
  date date not null,
  note text,
  updated_at timestamptz not null default now(),
  updated_by uuid default auth.uid(),
  primary key (session_id, date)
);

create table public.attendance (
  session_id uuid not null,
  date date not null,
  athlete_id uuid not null references public.athletes(id),
  status text not null check (status in ('present','late','absent')),
  late_minutes smallint check (late_minutes > 0),
  justified boolean,
  note text,
  updated_at timestamptz not null default now(),
  updated_by uuid default auth.uid(),
  primary key (session_id, date, athlete_id),
  foreign key (session_id, date) references public.session_occurrences(session_id, date),
  check (status <> 'late' or late_minutes is not null),
  check (status = 'late' or late_minutes is null),
  check (status = 'absent' or justified is null)
);
create index on public.attendance (athlete_id);

-- ---------- Fonctions utilitaires ----------
create function public.is_coach() returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from public.profiles where id = auth.uid() and approved) $$;

create function public.is_admin() returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from public.profiles where id = auth.uid() and approved and role = 'admin') $$;

-- Création automatique du profil (non approuvé) à chaque nouvel utilisateur
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name) values (new.id, new.raw_user_meta_data->>'full_name');
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Horodatage / auteur de la dernière modification
create function public.touch() returns trigger language plpgsql as $$
begin new.updated_at := now(); new.updated_by := auth.uid(); return new; end $$;
create trigger touch_att before insert or update on public.attendance for each row execute function public.touch();
create trigger touch_occ before insert or update on public.session_occurrences for each row execute function public.touch();

-- Règle métier : seule la séance du jour (fuseau Europe/Paris) est modifiable.
-- Pour tolérer une synchro tardive après un pointage hors ligne, passer grace à 1.
create function public.enforce_today() returns trigger language plpgsql as $$
declare
  d date;
  today date := (now() at time zone 'Europe/Paris')::date;
  grace int := 0;
begin
  if current_setting('app.purge', true) = 'on' then
    if TG_OP = 'DELETE' then return old; end if;
    return new;
  end if;
  if TG_OP = 'DELETE' then d := old.date; else d := new.date; end if;
  if d > today or d < today - grace then
    raise exception 'Modification refusée : seule la séance du jour est modifiable (séance du %).', d;
  end if;
  if TG_OP = 'DELETE' then return old; end if;
  return new;
end $$;
create trigger only_today_att before insert or update or delete on public.attendance
  for each row execute function public.enforce_today();
create trigger only_today_occ before insert or update or delete on public.session_occurrences
  for each row execute function public.enforce_today();

-- ---------- Sécurité (RLS) ----------
alter table public.profiles            enable row level security;
alter table public.groups              enable row level security;
alter table public.athletes            enable row level security;
alter table public.sessions            enable row level security;
alter table public.session_occurrences enable row level security;
alter table public.attendance          enable row level security;

create policy profiles_select on public.profiles for select to authenticated using (id = auth.uid() or public.is_admin());
create policy profiles_update on public.profiles for update to authenticated using (public.is_admin()) with check (public.is_admin());

create policy groups_select on public.groups for select to authenticated using (public.is_coach());

create policy athletes_select on public.athletes for select to authenticated using (public.is_coach());
create policy athletes_insert on public.athletes for insert to authenticated with check (public.is_coach());
create policy athletes_update on public.athletes for update to authenticated using (public.is_coach()) with check (public.is_coach());

create policy sessions_select on public.sessions for select to authenticated using (public.is_coach());
create policy sessions_insert on public.sessions for insert to authenticated with check (public.is_coach());
create policy sessions_update on public.sessions for update to authenticated using (public.is_coach()) with check (public.is_coach());

create policy occ_select on public.session_occurrences for select to authenticated using (public.is_coach());
create policy occ_insert on public.session_occurrences for insert to authenticated with check (public.is_coach());
create policy occ_update on public.session_occurrences for update to authenticated using (public.is_coach()) with check (public.is_coach());

create policy att_select on public.attendance for select to authenticated using (public.is_coach());
create policy att_insert on public.attendance for insert to authenticated with check (public.is_coach());
create policy att_update on public.attendance for update to authenticated using (public.is_coach()) with check (public.is_coach());
create policy att_delete on public.attendance for delete to authenticated using (public.is_coach());

-- ---------- Fin de saison : suppression définitive ----------
-- Supprime athlètes, présences et remarques. Les groupes et séances sont conservés.
-- À lancer manuellement (SQL Editor) : select public.purge_season();
create function public.purge_season() returns void
language plpgsql security definer set search_path = public as $$
begin
  perform set_config('app.purge', 'on', true);
  delete from public.attendance where true;
  delete from public.session_occurrences where true;
  delete from public.athletes where true;
  perform set_config('app.purge', 'off', true);
end $$;
revoke all on function public.purge_season() from public, anon, authenticated;
-- Optionnel (extension pg_cron) : purge automatique le 15 juillet à 03:00
-- select cron.schedule('purge-saison', '0 3 15 7 *', 'select public.purge_season()');

-- ---------- Données initiales ----------
insert into public.groups (name, position) values
  ('Benjamins/Minimes', 1), ('Cadets', 2), ('Juniors/Seniors', 3);

insert into public.athletes (first_name, group_id)
select n, (select id from public.groups where name = 'Benjamins/Minimes')
from unnest(array['Elio','Yahya','Helios','Emna M.','Hamza','Youva','Iyad','Emna S.','Myla','Zita','Maryam']) n;

insert into public.athletes (first_name, group_id)
select n, (select id from public.groups where name = 'Cadets')
from unnest(array['Abderrahim','Mohamed D','Milann','Ethan','Micipssa','Yassine','Elsa','Maissa','Djennah','Fatima Zahra']) n;

insert into public.athletes (first_name, group_id)
select n, (select id from public.groups where name = 'Juniors/Seniors')
from unnest(array['Dalil','Mohamed','Ahmed Z.','Alia','Marie A','Lilia','Maeva','Marie M']) n;

insert into public.sessions (group_id, weekday, start_time)
select g.id, v.wd, v.t::time
from (values
  ('Benjamins/Minimes', 2, '19:15'), ('Benjamins/Minimes', 0, '14:30'),
  ('Cadets', 6, '18:15'),            ('Cadets', 0, '14:30'),
  ('Juniors/Seniors', 6, '18:15'),   ('Juniors/Seniors', 0, '14:30')
) as v(gname, wd, t)
join public.groups g on g.name = v.gname;

-- ---------- Après avoir créé votre compte (Authentication > Users) ----------
-- update public.profiles set approved = true, role = 'admin' where id = '<votre-uuid>';
