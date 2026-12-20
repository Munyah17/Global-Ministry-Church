-- ============================================================
-- Global Ministry Church — member portal schema
-- Run this once in the Supabase SQL editor (or `supabase db query`).
-- ============================================================

create schema if not exists private;

-- ---------- profiles ----------
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text not null default '',
  email       text not null default '',
  phone       text not null default '',
  is_admin    boolean not null default false,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- Admin check without RLS recursion on profiles (created after profiles exists).
create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select p.is_admin from public.profiles p where p.id = auth.uid()),
    false
  );
$$;

revoke execute on function private.is_admin() from public, anon;
grant execute on function private.is_admin() to authenticated;

alter table public.profiles enable row level security;

create policy "profiles: read own or admin"
  on public.profiles for select to authenticated
  using ((select auth.uid()) = id or private.is_admin());

create policy "profiles: update own"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id and is_admin = false);

create policy "profiles: admin update"
  on public.profiles for update to authenticated
  using (private.is_admin())
  with check (private.is_admin());

-- auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, coalesce(new.email, ''), coalesce(new.raw_user_meta_data ->> 'full_name', ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- announcements (members read, admins write) ----------
create table if not exists public.announcements (
  id          bigint generated always as identity primary key,
  title       text not null,
  body        text not null default '',
  created_at  timestamptz not null default now()
);

alter table public.announcements enable row level security;

create policy "announcements: members read"
  on public.announcements for select to authenticated
  using (true);

create policy "announcements: admins write"
  on public.announcements for insert to authenticated
  with check (private.is_admin());

create policy "announcements: admins delete"
  on public.announcements for delete to authenticated
  using (private.is_admin());

-- ---------- sermons ----------
create table if not exists public.sermons (
  id          bigint generated always as identity primary key,
  title       text not null,
  preacher    text not null default '',
  sermon_date date not null default current_date,
  media_url   text not null default '',
  notes       text not null default '',
  created_at  timestamptz not null default now()
);

alter table public.sermons enable row level security;

create policy "sermons: members read"
  on public.sermons for select to authenticated
  using (true);

create policy "sermons: admins write"
  on public.sermons for insert to authenticated
  with check (private.is_admin());

create policy "sermons: admins delete"
  on public.sermons for delete to authenticated
  using (private.is_admin());

-- ---------- giving records (admin records, member reads own) ----------
create table if not exists public.giving (
  id         bigint generated always as identity primary key,
  member_id  uuid not null references public.profiles (id) on delete cascade,
  amount     numeric(12,2) not null check (amount > 0),
  method     text not null default 'cash',
  note       text not null default '',
  given_at   date not null default current_date,
  created_at timestamptz not null default now()
);

alter table public.giving enable row level security;

create policy "giving: member reads own, admin reads all"
  on public.giving for select to authenticated
  using ((select auth.uid()) = member_id or private.is_admin());

create policy "giving: admins insert"
  on public.giving for insert to authenticated
  with check (private.is_admin());

create policy "giving: admins delete"
  on public.giving for delete to authenticated
  using (private.is_admin());

-- ---------- pledges ----------
create table if not exists public.pledges (
  id         bigint generated always as identity primary key,
  member_id  uuid not null references public.profiles (id) on delete cascade,
  amount     numeric(12,2) not null check (amount > 0),
  note       text not null default '',
  status     text not null default 'open' check (status in ('open','fulfilled','cancelled')),
  created_at timestamptz not null default now()
);

alter table public.pledges enable row level security;

create policy "pledges: member reads own, admin reads all"
  on public.pledges for select to authenticated
  using ((select auth.uid()) = member_id or private.is_admin());

create policy "pledges: member creates own"
  on public.pledges for insert to authenticated
  with check ((select auth.uid()) = member_id);

create policy "pledges: member cancels own open pledge"
  on public.pledges for update to authenticated
  using ((select auth.uid()) = member_id and status = 'open')
  with check ((select auth.uid()) = member_id);

-- ---------- ministry sign-ups ----------
create table if not exists public.ministry_signups (
  id         bigint generated always as identity primary key,
  member_id  uuid not null references public.profiles (id) on delete cascade,
  ministry   text not null,
  created_at timestamptz not null default now(),
  unique (member_id, ministry)
);

alter table public.ministry_signups enable row level security;

create policy "signups: member reads own, admin reads all"
  on public.ministry_signups for select to authenticated
  using ((select auth.uid()) = member_id or private.is_admin());

create policy "signups: member joins"
  on public.ministry_signups for insert to authenticated
  with check ((select auth.uid()) = member_id);

create policy "signups: member or admin removes"
  on public.ministry_signups for delete to authenticated
  using ((select auth.uid()) = member_id or private.is_admin());
