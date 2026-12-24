-- ============================================================
-- Talitha Cumi Global Ministries — member portal schema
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

drop policy if exists "profiles: read own or admin" on public.profiles;
create policy "profiles: read own or admin"
  on public.profiles for select to authenticated
  using ((select auth.uid()) = id or private.is_admin());

drop policy if exists "profiles: update own" on public.profiles;
create policy "profiles: update own"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id and is_admin = false);

drop policy if exists "profiles: admin update" on public.profiles;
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

drop policy if exists "announcements: members read" on public.announcements;
create policy "announcements: members read"
  on public.announcements for select to authenticated
  using (true);

drop policy if exists "announcements: admins write" on public.announcements;
create policy "announcements: admins write"
  on public.announcements for insert to authenticated
  with check (private.is_admin());

drop policy if exists "announcements: admins delete" on public.announcements;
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

drop policy if exists "sermons: members read" on public.sermons;
create policy "sermons: members read"
  on public.sermons for select to authenticated
  using (true);

drop policy if exists "sermons: admins write" on public.sermons;
create policy "sermons: admins write"
  on public.sermons for insert to authenticated
  with check (private.is_admin());

drop policy if exists "sermons: admins delete" on public.sermons;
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

drop policy if exists "giving: member reads own, admin reads all" on public.giving;
create policy "giving: member reads own, admin reads all"
  on public.giving for select to authenticated
  using ((select auth.uid()) = member_id or private.is_admin());

drop policy if exists "giving: admins insert" on public.giving;
create policy "giving: admins insert"
  on public.giving for insert to authenticated
  with check (private.is_admin());

drop policy if exists "giving: admins delete" on public.giving;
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

drop policy if exists "pledges: member reads own, admin reads all" on public.pledges;
create policy "pledges: member reads own, admin reads all"
  on public.pledges for select to authenticated
  using ((select auth.uid()) = member_id or private.is_admin());

drop policy if exists "pledges: member creates own" on public.pledges;
create policy "pledges: member creates own"
  on public.pledges for insert to authenticated
  with check ((select auth.uid()) = member_id);

drop policy if exists "pledges: member cancels own open pledge" on public.pledges;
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

drop policy if exists "signups: member reads own, admin reads all" on public.ministry_signups;
create policy "signups: member reads own, admin reads all"
  on public.ministry_signups for select to authenticated
  using ((select auth.uid()) = member_id or private.is_admin());

drop policy if exists "signups: member joins" on public.ministry_signups;
create policy "signups: member joins"
  on public.ministry_signups for insert to authenticated
  with check ((select auth.uid()) = member_id);

drop policy if exists "signups: member or admin removes" on public.ministry_signups;
create policy "signups: member or admin removes"
  on public.ministry_signups for delete to authenticated
  using ((select auth.uid()) = member_id or private.is_admin());

-- ============================================================
-- v2 — roles + admin-managed content (events, programmes,
-- media, donations, payment methods, site settings).
-- Safe to run on an existing v1 database.
-- ============================================================

-- ---------- member roles ----------
alter table public.profiles
  add column if not exists role text not null default 'member'
  check (role in ('member','editor','admin'));

update public.profiles set role = 'admin' where is_admin and role = 'member';

-- Staff = editor or admin. Same no-recursion pattern as is_admin().
create or replace function private.is_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select (p.is_admin or p.role in ('editor','admin'))
       from public.profiles p where p.id = auth.uid()),
    false
  );
$$;

revoke execute on function private.is_staff() from public, anon;
grant execute on function private.is_staff() to authenticated;

-- is_admin() now honours the role column too (is_admin kept in sync by admin actions).
create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select (p.is_admin or p.role = 'admin')
       from public.profiles p where p.id = auth.uid()),
    false
  );
$$;

revoke execute on function private.is_admin() from public, anon;
grant execute on function private.is_admin() to authenticated;

-- Members may edit their own profile but may never grant themselves a role/flag.
drop policy if exists "profiles: update own" on public.profiles;
create policy "profiles: update own"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id and is_admin = false and role = 'member');

-- ---------- events ----------
create table if not exists public.events (
  id          bigint generated always as identity primary key,
  title       text not null,
  event_date  date not null,
  start_time  text not null default '',
  end_time    text not null default '',
  location    text not null default '',
  description text not null default '',
  image_url   text not null default '',
  published   boolean not null default false,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

alter table public.events enable row level security;

drop policy if exists "events: public reads published, staff reads all" on public.events;
create policy "events: public reads published, staff reads all"
  on public.events for select to anon, authenticated
  using (published or private.is_staff());

drop policy if exists "events: staff write" on public.events;
create policy "events: staff write"
  on public.events for insert to authenticated
  with check (private.is_staff());

drop policy if exists "events: staff update" on public.events;
create policy "events: staff update"
  on public.events for update to authenticated
  using (private.is_staff())
  with check (private.is_staff());

drop policy if exists "events: staff delete" on public.events;
create policy "events: staff delete"
  on public.events for delete to authenticated
  using (private.is_staff());

-- ---------- programmes (recurring schedule) ----------
create table if not exists public.programmes (
  id          bigint generated always as identity primary key,
  title       text not null,
  day_label   text not null default '',
  time_label  text not null default '',
  description text not null default '',
  sort_order  integer not null default 0,
  published   boolean not null default true,
  created_at  timestamptz not null default now()
);

alter table public.programmes enable row level security;

drop policy if exists "programmes: public reads published, staff reads all" on public.programmes;
create policy "programmes: public reads published, staff reads all"
  on public.programmes for select to anon, authenticated
  using (published or private.is_staff());

drop policy if exists "programmes: staff write" on public.programmes;
create policy "programmes: staff write"
  on public.programmes for insert to authenticated
  with check (private.is_staff());

drop policy if exists "programmes: staff update" on public.programmes;
create policy "programmes: staff update"
  on public.programmes for update to authenticated
  using (private.is_staff())
  with check (private.is_staff());

drop policy if exists "programmes: staff delete" on public.programmes;
create policy "programmes: staff delete"
  on public.programmes for delete to authenticated
  using (private.is_staff());

-- ---------- media (images + videos) ----------
create table if not exists public.media (
  id          bigint generated always as identity primary key,
  kind        text not null default 'image' check (kind in ('image','video')),
  title       text not null,
  url         text not null,
  caption     text not null default '',
  published   boolean not null default true,
  created_at  timestamptz not null default now()
);

alter table public.media enable row level security;

drop policy if exists "media: public reads published, staff reads all" on public.media;
create policy "media: public reads published, staff reads all"
  on public.media for select to anon, authenticated
  using (published or private.is_staff());

drop policy if exists "media: staff write" on public.media;
create policy "media: staff write"
  on public.media for insert to authenticated
  with check (private.is_staff());

drop policy if exists "media: staff update" on public.media;
create policy "media: staff update"
  on public.media for update to authenticated
  using (private.is_staff())
  with check (private.is_staff());

drop policy if exists "media: staff delete" on public.media;
create policy "media: staff delete"
  on public.media for delete to authenticated
  using (private.is_staff());

-- ---------- donations (all gifts incl. online checkouts; admin only) ----------
create table if not exists public.donations (
  id          bigint generated always as identity primary key,
  donor_name  text not null default '',
  donor_email text not null default '',
  amount      numeric(12,2) not null check (amount > 0),
  currency    text not null default 'USD',
  method      text not null default 'other',
  reference   text not null default '',
  status      text not null default 'received' check (status in ('pending','received','refunded')),
  note        text not null default '',
  received_at date not null default current_date,
  created_at  timestamptz not null default now()
);

alter table public.donations enable row level security;

drop policy if exists "donations: admin reads" on public.donations;
create policy "donations: admin reads"
  on public.donations for select to authenticated
  using (private.is_admin());

drop policy if exists "donations: admin write" on public.donations;
create policy "donations: admin write"
  on public.donations for insert to authenticated
  with check (private.is_admin());

drop policy if exists "donations: admin update" on public.donations;
create policy "donations: admin update"
  on public.donations for update to authenticated
  using (private.is_admin())
  with check (private.is_admin());

drop policy if exists "donations: admin delete" on public.donations;
create policy "donations: admin delete"
  on public.donations for delete to authenticated
  using (private.is_admin());

-- ---------- payment methods (shown on /donate) ----------
create table if not exists public.payment_methods (
  id          bigint generated always as identity primary key,
  label       text not null,
  kind        text not null default 'other' check (kind in ('bank','card','mobile','other')),
  details     text not null default '',
  enabled     boolean not null default true,
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now()
);

alter table public.payment_methods enable row level security;

drop policy if exists "payment_methods: public reads enabled, admin reads all" on public.payment_methods;
create policy "payment_methods: public reads enabled, admin reads all"
  on public.payment_methods for select to anon, authenticated
  using (enabled or private.is_admin());

drop policy if exists "payment_methods: admin write" on public.payment_methods;
create policy "payment_methods: admin write"
  on public.payment_methods for insert to authenticated
  with check (private.is_admin());

drop policy if exists "payment_methods: admin update" on public.payment_methods;
create policy "payment_methods: admin update"
  on public.payment_methods for update to authenticated
  using (private.is_admin())
  with check (private.is_admin());

drop policy if exists "payment_methods: admin delete" on public.payment_methods;
create policy "payment_methods: admin delete"
  on public.payment_methods for delete to authenticated
  using (private.is_admin());

-- ---------- site settings (key/value; admin only) ----------
create table if not exists public.site_settings (
  key         text primary key,
  value       text not null default '',
  description text not null default '',
  updated_at  timestamptz not null default now()
);

alter table public.site_settings enable row level security;

drop policy if exists "site_settings: admin reads" on public.site_settings;
create policy "site_settings: admin reads"
  on public.site_settings for select to authenticated
  using (private.is_admin());

drop policy if exists "site_settings: admin write" on public.site_settings;
create policy "site_settings: admin write"
  on public.site_settings for insert to authenticated
  with check (private.is_admin());

drop policy if exists "site_settings: admin update" on public.site_settings;
create policy "site_settings: admin update"
  on public.site_settings for update to authenticated
  using (private.is_admin())
  with check (private.is_admin());

drop policy if exists "site_settings: admin delete" on public.site_settings;
create policy "site_settings: admin delete"
  on public.site_settings for delete to authenticated
  using (private.is_admin());

-- ---------- widen content writes to staff (was admin-only in v1) ----------
drop policy if exists "announcements: admins write" on public.announcements;
drop policy if exists "announcements: staff write" on public.announcements;
create policy "announcements: staff write"
  on public.announcements for insert to authenticated
  with check (private.is_staff());

drop policy if exists "sermons: admins write" on public.sermons;
drop policy if exists "sermons: staff write" on public.sermons;
create policy "sermons: staff write"
  on public.sermons for insert to authenticated
  with check (private.is_staff());

-- ============================================================
-- v3 — leadership, devotions, Power Hour, prayer/healing,
-- and the Global School of Ministry (GSOM).
-- Safe to run on an existing v2 database.
-- ============================================================

-- ---------- leaders (public "Our leadership" cards) ----------
create table if not exists public.leaders (
  id          bigint generated always as identity primary key,
  name        text not null,
  role        text not null default '',
  photo_url   text not null default '',
  contact     text not null default '',
  bio         text not null default '',
  sort_order  integer not null default 0,
  published   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

alter table public.leaders enable row level security;

drop policy if exists "leaders: public reads published, staff reads all" on public.leaders;
create policy "leaders: public reads published, staff reads all"
  on public.leaders for select to anon, authenticated
  using (published or private.is_staff());

drop policy if exists "leaders: staff write" on public.leaders;
create policy "leaders: staff write"
  on public.leaders for insert to authenticated
  with check (private.is_staff());

drop policy if exists "leaders: staff update" on public.leaders;
create policy "leaders: staff update"
  on public.leaders for update to authenticated
  using (private.is_staff())
  with check (private.is_staff());

drop policy if exists "leaders: staff delete" on public.leaders;
create policy "leaders: staff delete"
  on public.leaders for delete to authenticated
  using (private.is_staff());

-- ---------- devotions (daily intercession reading) ----------
create table if not exists public.devotions (
  id            bigint generated always as identity primary key,
  devotion_date date not null unique,
  title         text not null,
  scripture     text not null default '',
  body          text not null default '',
  prayer_points text not null default '',
  published     boolean not null default true,
  created_at    timestamptz not null default now()
);

alter table public.devotions enable row level security;

drop policy if exists "devotions: public reads published, staff reads all" on public.devotions;
create policy "devotions: public reads published, staff reads all"
  on public.devotions for select to anon, authenticated
  using (published or private.is_staff());

drop policy if exists "devotions: staff write" on public.devotions;
create policy "devotions: staff write"
  on public.devotions for insert to authenticated
  with check (private.is_staff());

drop policy if exists "devotions: staff update" on public.devotions;
create policy "devotions: staff update"
  on public.devotions for update to authenticated
  using (private.is_staff())
  with check (private.is_staff());

drop policy if exists "devotions: staff delete" on public.devotions;
create policy "devotions: staff delete"
  on public.devotions for delete to authenticated
  using (private.is_staff());

-- ---------- power hour (Mondays 20:00–21:00 sessions) ----------
create table if not exists public.power_hours (
  id           bigint generated always as identity primary key,
  title        text not null,
  session_date date not null,
  speaker      text not null default '',
  description  text not null default '',
  poster_url   text not null default '',
  audio_url    text not null default '',
  video_url    text not null default '',
  published    boolean not null default true,
  created_at   timestamptz not null default now()
);

alter table public.power_hours enable row level security;

drop policy if exists "power_hours: public reads published, staff reads all" on public.power_hours;
create policy "power_hours: public reads published, staff reads all"
  on public.power_hours for select to anon, authenticated
  using (published or private.is_staff());

drop policy if exists "power_hours: staff write" on public.power_hours;
create policy "power_hours: staff write"
  on public.power_hours for insert to authenticated
  with check (private.is_staff());

drop policy if exists "power_hours: staff update" on public.power_hours;
create policy "power_hours: staff update"
  on public.power_hours for update to authenticated
  using (private.is_staff())
  with check (private.is_staff());

drop policy if exists "power_hours: staff delete" on public.power_hours;
create policy "power_hours: staff delete"
  on public.power_hours for delete to authenticated
  using (private.is_staff());

-- ---------- prayer points (intercession agendas) ----------
create table if not exists public.prayer_points (
  id         bigint generated always as identity primary key,
  title      text not null,
  points     text not null default '',
  sort_order integer not null default 0,
  published  boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.prayer_points enable row level security;

drop policy if exists "prayer_points: public reads published, staff reads all" on public.prayer_points;
create policy "prayer_points: public reads published, staff reads all"
  on public.prayer_points for select to anon, authenticated
  using (published or private.is_staff());

drop policy if exists "prayer_points: staff write" on public.prayer_points;
create policy "prayer_points: staff write"
  on public.prayer_points for insert to authenticated
  with check (private.is_staff());

drop policy if exists "prayer_points: staff update" on public.prayer_points;
create policy "prayer_points: staff update"
  on public.prayer_points for update to authenticated
  using (private.is_staff())
  with check (private.is_staff());

drop policy if exists "prayer_points: staff delete" on public.prayer_points;
create policy "prayer_points: staff delete"
  on public.prayer_points for delete to authenticated
  using (private.is_staff());

-- ---------- prayer requests (anyone submits, admins pastor them) ----------
create table if not exists public.prayer_requests (
  id         bigint generated always as identity primary key,
  name       text not null,
  email      text not null default '',
  phone      text not null default '',
  request    text not null,
  private    boolean not null default false,
  status     text not null default 'new' check (status in ('new','praying','answered')),
  created_at timestamptz not null default now()
);

alter table public.prayer_requests enable row level security;

drop policy if exists "prayer_requests: anyone submits" on public.prayer_requests;
create policy "prayer_requests: anyone submits"
  on public.prayer_requests for insert to anon, authenticated
  with check (status = 'new');

drop policy if exists "prayer_requests: admin reads" on public.prayer_requests;
create policy "prayer_requests: admin reads"
  on public.prayer_requests for select to authenticated
  using (private.is_admin());

drop policy if exists "prayer_requests: admin update" on public.prayer_requests;
create policy "prayer_requests: admin update"
  on public.prayer_requests for update to authenticated
  using (private.is_admin())
  with check (private.is_admin());

drop policy if exists "prayer_requests: admin delete" on public.prayer_requests;
create policy "prayer_requests: admin delete"
  on public.prayer_requests for delete to authenticated
  using (private.is_admin());

-- ============================================================
-- Global School of Ministry (GSOM)
-- ============================================================

-- ---------- programmes (Year 1 certificate, Year 2 diploma, …) ----------
create table if not exists public.school_programmes (
  id             bigint generated always as identity primary key,
  title          text not null,
  year_label     text not null default '',
  duration_label text not null default '',
  description    text not null default '',
  tuition_note   text not null default '',
  sort_order     integer not null default 0,
  published      boolean not null default true,
  created_at     timestamptz not null default now()
);

alter table public.school_programmes enable row level security;

drop policy if exists "school_programmes: public reads published, staff reads all" on public.school_programmes;
create policy "school_programmes: public reads published, staff reads all"
  on public.school_programmes for select to anon, authenticated
  using (published or private.is_staff());

drop policy if exists "school_programmes: staff write" on public.school_programmes;
create policy "school_programmes: staff write"
  on public.school_programmes for insert to authenticated
  with check (private.is_staff());

drop policy if exists "school_programmes: staff update" on public.school_programmes;
create policy "school_programmes: staff update"
  on public.school_programmes for update to authenticated
  using (private.is_staff())
  with check (private.is_staff());

drop policy if exists "school_programmes: staff delete" on public.school_programmes;
create policy "school_programmes: staff delete"
  on public.school_programmes for delete to authenticated
  using (private.is_staff());

-- ---------- modules (syllabus per programme) ----------
create table if not exists public.school_modules (
  id           bigint generated always as identity primary key,
  programme_id bigint not null references public.school_programmes (id) on delete cascade,
  title        text not null,
  summary      text not null default '',
  sort_order   integer not null default 0,
  created_at   timestamptz not null default now()
);

alter table public.school_modules enable row level security;

drop policy if exists "school_modules: public reads via published programme, staff reads all" on public.school_modules;
create policy "school_modules: public reads via published programme, staff reads all"
  on public.school_modules for select to anon, authenticated
  using (
    private.is_staff() or exists (
      select 1 from public.school_programmes p
      where p.id = programme_id and p.published
    )
  );

drop policy if exists "school_modules: staff write" on public.school_modules;
create policy "school_modules: staff write"
  on public.school_modules for insert to authenticated
  with check (private.is_staff());

drop policy if exists "school_modules: staff update" on public.school_modules;
create policy "school_modules: staff update"
  on public.school_modules for update to authenticated
  using (private.is_staff())
  with check (private.is_staff());

drop policy if exists "school_modules: staff delete" on public.school_modules;
create policy "school_modules: staff delete"
  on public.school_modules for delete to authenticated
  using (private.is_staff());

-- ---------- intakes ----------
create table if not exists public.school_intakes (
  id        bigint generated always as identity primary key,
  label     text not null,
  opens_on  date,
  closes_on date,
  venue     text not null default '',
  status    text not null default 'upcoming' check (status in ('upcoming','open','closed')),
  notes     text not null default '',
  created_at timestamptz not null default now()
);

alter table public.school_intakes enable row level security;

drop policy if exists "school_intakes: public reads" on public.school_intakes;
create policy "school_intakes: public reads"
  on public.school_intakes for select to anon, authenticated
  using (true);

drop policy if exists "school_intakes: staff write" on public.school_intakes;
create policy "school_intakes: staff write"
  on public.school_intakes for insert to authenticated
  with check (private.is_staff());

drop policy if exists "school_intakes: staff update" on public.school_intakes;
create policy "school_intakes: staff update"
  on public.school_intakes for update to authenticated
  using (private.is_staff())
  with check (private.is_staff());

drop policy if exists "school_intakes: staff delete" on public.school_intakes;
create policy "school_intakes: staff delete"
  on public.school_intakes for delete to authenticated
  using (private.is_staff());

-- ---------- updates (graduations, announcements, venue notices) ----------
create table if not exists public.school_updates (
  id         bigint generated always as identity primary key,
  kind       text not null default 'announcement' check (kind in ('announcement','graduation','intake','venue')),
  title      text not null,
  body       text not null default '',
  event_date date,
  published  boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.school_updates enable row level security;

drop policy if exists "school_updates: public reads published, staff reads all" on public.school_updates;
create policy "school_updates: public reads published, staff reads all"
  on public.school_updates for select to anon, authenticated
  using (published or private.is_staff());

drop policy if exists "school_updates: staff write" on public.school_updates;
create policy "school_updates: staff write"
  on public.school_updates for insert to authenticated
  with check (private.is_staff());

drop policy if exists "school_updates: staff update" on public.school_updates;
create policy "school_updates: staff update"
  on public.school_updates for update to authenticated
  using (private.is_staff())
  with check (private.is_staff());

drop policy if exists "school_updates: staff delete" on public.school_updates;
create policy "school_updates: staff delete"
  on public.school_updates for delete to authenticated
  using (private.is_staff());

-- ---------- applications ----------
create table if not exists public.school_applications (
  id            bigint generated always as identity primary key,
  reference     text not null unique,
  full_name     text not null,
  email         text not null,
  phone         text not null default '',
  church        text not null default '',
  programme_id  bigint references public.school_programmes (id) on delete set null,
  intake_id     bigint references public.school_intakes (id) on delete set null,
  statement     text not null default '',
  status        text not null default 'submitted'
                check (status in ('submitted','reviewing','accepted','waitlisted','rejected')),
  decision_note text not null default '',
  decided_at    timestamptz,
  applicant_id  uuid references public.profiles (id) on delete set null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

alter table public.school_applications enable row level security;

drop policy if exists "school_applications: anyone applies" on public.school_applications;
create policy "school_applications: anyone applies"
  on public.school_applications for insert to anon, authenticated
  with check (
    status = 'submitted'
    and decision_note = ''
    and decided_at is null
    and (applicant_id is null or applicant_id = (select auth.uid()))
  );

drop policy if exists "school_applications: applicant reads own, admin reads all" on public.school_applications;
create policy "school_applications: applicant reads own, admin reads all"
  on public.school_applications for select to authenticated
  using ((select auth.uid()) = applicant_id or private.is_admin());

drop policy if exists "school_applications: admin update" on public.school_applications;
create policy "school_applications: admin update"
  on public.school_applications for update to authenticated
  using (private.is_admin())
  with check (private.is_admin());

drop policy if exists "school_applications: admin delete" on public.school_applications;
create policy "school_applications: admin delete"
  on public.school_applications for delete to authenticated
  using (private.is_admin());

-- ---------- students (enrolled — linked to a portal account) ----------
create table if not exists public.school_students (
  id             bigint generated always as identity primary key,
  user_id        uuid not null unique references public.profiles (id) on delete cascade,
  application_id bigint references public.school_applications (id) on delete set null,
  programme_id   bigint references public.school_programmes (id) on delete set null,
  intake_id      bigint references public.school_intakes (id) on delete set null,
  student_number text not null default '',
  status         text not null default 'active'
                 check (status in ('active','deferred','graduated','withdrawn')),
  enrolled_on    date not null default current_date,
  created_at     timestamptz not null default now()
);

alter table public.school_students enable row level security;

drop policy if exists "school_students: student reads own, admin reads all" on public.school_students;
create policy "school_students: student reads own, admin reads all"
  on public.school_students for select to authenticated
  using ((select auth.uid()) = user_id or private.is_admin());

drop policy if exists "school_students: admin write" on public.school_students;
create policy "school_students: admin write"
  on public.school_students for insert to authenticated
  with check (private.is_admin());

drop policy if exists "school_students: admin update" on public.school_students;
create policy "school_students: admin update"
  on public.school_students for update to authenticated
  using (private.is_admin())
  with check (private.is_admin());

drop policy if exists "school_students: admin delete" on public.school_students;
create policy "school_students: admin delete"
  on public.school_students for delete to authenticated
  using (private.is_admin());

-- ---------- materials (notes & reading for enrolled students) ----------
create table if not exists public.school_materials (
  id           bigint generated always as identity primary key,
  programme_id bigint references public.school_programmes (id) on delete cascade,
  module_id    bigint references public.school_modules (id) on delete set null,
  kind         text not null default 'note' check (kind in ('note','link','document')),
  title        text not null,
  body         text not null default '',
  url          text not null default '',
  published    boolean not null default true,
  created_at   timestamptz not null default now()
);

alter table public.school_materials enable row level security;

drop policy if exists "school_materials: members read published, staff reads all" on public.school_materials;
create policy "school_materials: members read published, staff reads all"
  on public.school_materials for select to authenticated
  using (published or private.is_staff());

drop policy if exists "school_materials: staff write" on public.school_materials;
create policy "school_materials: staff write"
  on public.school_materials for insert to authenticated
  with check (private.is_staff());

drop policy if exists "school_materials: staff update" on public.school_materials;
create policy "school_materials: staff update"
  on public.school_materials for update to authenticated
  using (private.is_staff())
  with check (private.is_staff());

drop policy if exists "school_materials: staff delete" on public.school_materials;
create policy "school_materials: staff delete"
  on public.school_materials for delete to authenticated
  using (private.is_staff());

-- ---------- results & assessments ----------
create table if not exists public.school_results (
  id         bigint generated always as identity primary key,
  student_id bigint not null references public.school_students (id) on delete cascade,
  module_id  bigint references public.school_modules (id) on delete set null,
  label      text not null,
  grade      text not null default '',
  note       text not null default '',
  released   boolean not null default false,
  awarded_on date not null default current_date,
  created_at timestamptz not null default now()
);

alter table public.school_results enable row level security;

drop policy if exists "school_results: student reads own released, admin reads all" on public.school_results;
create policy "school_results: student reads own released, admin reads all"
  on public.school_results for select to authenticated
  using (
    private.is_admin() or (
      released and exists (
        select 1 from public.school_students s
        where s.id = student_id and s.user_id = (select auth.uid())
      )
    )
  );

drop policy if exists "school_results: admin write" on public.school_results;
create policy "school_results: admin write"
  on public.school_results for insert to authenticated
  with check (private.is_admin());

drop policy if exists "school_results: admin update" on public.school_results;
create policy "school_results: admin update"
  on public.school_results for update to authenticated
  using (private.is_admin())
  with check (private.is_admin());

drop policy if exists "school_results: admin delete" on public.school_results;
create policy "school_results: admin delete"
  on public.school_results for delete to authenticated
  using (private.is_admin());

-- ---------- awards (certificates, distinctions) ----------
create table if not exists public.school_awards (
  id         bigint generated always as identity primary key,
  student_id bigint not null references public.school_students (id) on delete cascade,
  title      text not null,
  note       text not null default '',
  awarded_on date not null default current_date,
  created_at timestamptz not null default now()
);

alter table public.school_awards enable row level security;

drop policy if exists "school_awards: student reads own, admin reads all" on public.school_awards;
create policy "school_awards: student reads own, admin reads all"
  on public.school_awards for select to authenticated
  using (
    private.is_admin() or exists (
      select 1 from public.school_students s
      where s.id = student_id and s.user_id = (select auth.uid())
    )
  );

drop policy if exists "school_awards: admin write" on public.school_awards;
create policy "school_awards: admin write"
  on public.school_awards for insert to authenticated
  with check (private.is_admin());

drop policy if exists "school_awards: admin delete" on public.school_awards;
create policy "school_awards: admin delete"
  on public.school_awards for delete to authenticated
  using (private.is_admin());

-- ---------- fees (tuition records; online checkout logged as pending) ----------
create table if not exists public.school_fees (
  id         bigint generated always as identity primary key,
  student_id bigint not null references public.school_students (id) on delete cascade,
  amount     numeric(12,2) not null check (amount > 0),
  currency   text not null default 'USD',
  method     text not null default 'other',
  reference  text not null default '',
  status     text not null default 'pending' check (status in ('pending','received','waived')),
  note       text not null default '',
  paid_on    date not null default current_date,
  created_at timestamptz not null default now()
);

alter table public.school_fees enable row level security;

drop policy if exists "school_fees: student reads own, admin reads all" on public.school_fees;
create policy "school_fees: student reads own, admin reads all"
  on public.school_fees for select to authenticated
  using (
    private.is_admin() or exists (
      select 1 from public.school_students s
      where s.id = student_id and s.user_id = (select auth.uid())
    )
  );

drop policy if exists "school_fees: student logs own pending payment" on public.school_fees;
create policy "school_fees: student logs own pending payment"
  on public.school_fees for insert to authenticated
  with check (
    status = 'pending'
    and method in ('stripe','paynow')
    and note = 'Online checkout'
    and paid_on = current_date
    and exists (
      select 1 from public.school_students s
      where s.id = student_id and s.user_id = (select auth.uid())
    )
  );

drop policy if exists "school_fees: student deletes own pending" on public.school_fees;
create policy "school_fees: student deletes own pending"
  on public.school_fees for delete to authenticated
  using (
    status = 'pending' and exists (
      select 1 from public.school_students s
      where s.id = student_id and s.user_id = (select auth.uid())
    )
  );

drop policy if exists "school_fees: admin write" on public.school_fees;
create policy "school_fees: admin write"
  on public.school_fees for insert to authenticated
  with check (private.is_admin());

drop policy if exists "school_fees: admin update" on public.school_fees;
create policy "school_fees: admin update"
  on public.school_fees for update to authenticated
  using (private.is_admin())
  with check (private.is_admin());

drop policy if exists "school_fees: admin delete" on public.school_fees;
create policy "school_fees: admin delete"
  on public.school_fees for delete to authenticated
  using (private.is_admin());

-- ============================================================
-- v4 — super admin: rank above admin, reserved seats, undeletable.
-- ============================================================

alter table public.profiles
  drop constraint if exists profiles_role_check;
alter table public.profiles
  add constraint profiles_role_check
  check (role in ('member','editor','admin','super_admin'));

alter table public.profiles
  add column if not exists username text;
create unique index if not exists profiles_username_key
  on public.profiles (username) where username is not null;

alter table public.profiles
  add column if not exists super_admin_eligible boolean not null default false;

-- Staff/admin checks honour the new top rank.
create or replace function private.is_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select (p.is_admin or p.role in ('editor','admin','super_admin'))
       from public.profiles p where p.id = auth.uid()),
    false
  );
$$;

revoke execute on function private.is_staff() from public, anon;
grant execute on function private.is_staff() to authenticated;

create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select (p.is_admin or p.role in ('admin','super_admin'))
       from public.profiles p where p.id = auth.uid()),
    false
  );
$$;

revoke execute on function private.is_admin() from public, anon;
grant execute on function private.is_admin() to authenticated;

-- Super admin profiles can never be deleted or demoted. Granting the
-- role requires super_admin_eligible = true on the row, and that flag
-- cannot be set while this trigger exists — so seats can only ever be
-- assigned by deliberately dropping the trigger via SQL first.
create or replace function private.protect_super_admin()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    if old.role = 'super_admin' then
      raise exception 'The super admin profile cannot be deleted';
    end if;
    return old;
  end if;
  if old.role = 'super_admin' and new.role <> 'super_admin' then
    raise exception 'The super admin role cannot be changed';
  end if;
  if new.super_admin_eligible
     and (old.super_admin_eligible is null or not old.super_admin_eligible) then
    raise exception 'Super admin eligibility cannot be granted through the application';
  end if;
  if new.role = 'super_admin'
     and (old.role is null or old.role <> 'super_admin')
     and not new.super_admin_eligible then
    raise exception 'This profile is not eligible for the super admin role';
  end if;
  return new;
end;
$$;

drop trigger if exists protect_super_admin on public.profiles;
create trigger protect_super_admin
  before delete or update on public.profiles
  for each row execute function private.protect_super_admin();

-- ============================================================
-- v5 — GSOM learning management: class scheduling, books,
-- assignments/exams & submissions, numeric grading,
-- verifiable certificates, intake capacity & programme fees.
-- Safe to run on an existing v4 database.
-- ============================================================

-- ---------- programme extensions (prerequisite + fee) ----------
alter table public.school_programmes
  add column if not exists requires_programme_id bigint references public.school_programmes (id) on delete set null;
alter table public.school_programmes
  add column if not exists fee_amount numeric(12,2);

alter table public.school_programmes
  drop constraint if exists school_programmes_fee_amount_check;
alter table public.school_programmes
  add constraint school_programmes_fee_amount_check
  check (fee_amount is null or fee_amount >= 0);

-- ---------- intake extensions (programme link + capacity) ----------
alter table public.school_intakes
  add column if not exists programme_id bigint references public.school_programmes (id) on delete set null;
alter table public.school_intakes
  add column if not exists capacity integer;

alter table public.school_intakes
  drop constraint if exists school_intakes_capacity_check;
alter table public.school_intakes
  add constraint school_intakes_capacity_check
  check (capacity is null or capacity >= 0);

-- ---------- materials: books + required flag ----------
alter table public.school_materials
  drop constraint if exists school_materials_kind_check;
alter table public.school_materials
  add constraint school_materials_kind_check
  check (kind in ('note','link','document','book'));

alter table public.school_materials
  add column if not exists required boolean not null default false;

-- Tightened read access: enrolled students read published materials for
-- their own programme (plus school-wide ones); staff read everything.
drop policy if exists "school_materials: members read published, staff reads all" on public.school_materials;
drop policy if exists "school_materials: students read own programme, staff reads all" on public.school_materials;
create policy "school_materials: students read own programme, staff reads all"
  on public.school_materials for select to authenticated
  using (
    private.is_staff() or (
      published and exists (
        select 1 from public.school_students s
        where s.user_id = (select auth.uid())
          and s.status in ('active','deferred','graduated')
          and (school_materials.programme_id is null or school_materials.programme_id = s.programme_id)
      )
    )
  );

-- ---------- sessions (class timetable / scheduling) ----------
create table if not exists public.school_sessions (
  id           bigint generated always as identity primary key,
  programme_id bigint references public.school_programmes (id) on delete cascade,
  module_id    bigint references public.school_modules (id) on delete set null,
  title        text not null,
  starts_at    timestamptz not null,
  ends_at      timestamptz,
  venue        text not null default '',
  meeting_url  text not null default '',
  description  text not null default '',
  published    boolean not null default true,
  created_at   timestamptz not null default now()
);

create index if not exists school_sessions_programme_starts
  on public.school_sessions (programme_id, starts_at);
create index if not exists school_sessions_starts
  on public.school_sessions (starts_at);

alter table public.school_sessions enable row level security;

drop policy if exists "school_sessions: students read own programme, staff reads all" on public.school_sessions;
create policy "school_sessions: students read own programme, staff reads all"
  on public.school_sessions for select to authenticated
  using (
    private.is_staff() or (
      published and exists (
        select 1 from public.school_students s
        where s.user_id = (select auth.uid())
          and s.status in ('active','deferred','graduated')
          and (school_sessions.programme_id is null or school_sessions.programme_id = s.programme_id)
      )
    )
  );

drop policy if exists "school_sessions: staff write" on public.school_sessions;
create policy "school_sessions: staff write"
  on public.school_sessions for insert to authenticated
  with check (private.is_staff());

drop policy if exists "school_sessions: staff update" on public.school_sessions;
create policy "school_sessions: staff update"
  on public.school_sessions for update to authenticated
  using (private.is_staff())
  with check (private.is_staff());

drop policy if exists "school_sessions: staff delete" on public.school_sessions;
create policy "school_sessions: staff delete"
  on public.school_sessions for delete to authenticated
  using (private.is_staff());

-- ---------- assignments & exams ----------
create table if not exists public.school_assignments (
  id           bigint generated always as identity primary key,
  programme_id bigint references public.school_programmes (id) on delete cascade,
  module_id    bigint references public.school_modules (id) on delete set null,
  kind         text not null default 'assignment' check (kind in ('assignment','exam','test','project')),
  title        text not null,
  brief        text not null default '',
  due_at       timestamptz,
  max_score    numeric(8,2) check (max_score is null or max_score > 0),
  published    boolean not null default true,
  created_at   timestamptz not null default now()
);

create index if not exists school_assignments_programme_due
  on public.school_assignments (programme_id, due_at);

alter table public.school_assignments enable row level security;

drop policy if exists "school_assignments: students read own programme, staff reads all" on public.school_assignments;
create policy "school_assignments: students read own programme, staff reads all"
  on public.school_assignments for select to authenticated
  using (
    private.is_staff() or (
      published and exists (
        select 1 from public.school_students s
        where s.user_id = (select auth.uid())
          and s.status in ('active','deferred','graduated')
          and (school_assignments.programme_id is null or school_assignments.programme_id = s.programme_id)
      )
    )
  );

drop policy if exists "school_assignments: staff write" on public.school_assignments;
create policy "school_assignments: staff write"
  on public.school_assignments for insert to authenticated
  with check (private.is_staff());

drop policy if exists "school_assignments: staff update" on public.school_assignments;
create policy "school_assignments: staff update"
  on public.school_assignments for update to authenticated
  using (private.is_staff())
  with check (private.is_staff());

drop policy if exists "school_assignments: staff delete" on public.school_assignments;
create policy "school_assignments: staff delete"
  on public.school_assignments for delete to authenticated
  using (private.is_staff());

-- ---------- submissions (student work; graded by staff) ----------
-- Students can insert, edit or withdraw their own work while ungraded.
-- A trigger prevents them from changing ownership or grading columns.
create table if not exists public.school_submissions (
  id            bigint generated always as identity primary key,
  assignment_id bigint not null references public.school_assignments (id) on delete cascade,
  student_id    bigint not null references public.school_students (id) on delete cascade,
  body          text not null default '',
  url           text not null default '',
  submitted_at  timestamptz not null default now(),
  score         numeric(8,2) check (score is null or score >= 0),
  feedback      text not null default '',
  graded_at     timestamptz,
  created_at    timestamptz not null default now(),
  unique (assignment_id, student_id)
);

create index if not exists school_submissions_assignment
  on public.school_submissions (assignment_id);
create index if not exists school_submissions_student
  on public.school_submissions (student_id);

alter table public.school_submissions enable row level security;

-- Staff (including the service role used by server actions) may grade;
-- students may only edit their answer fields while the row is ungraded.
create or replace function private.protect_school_submission_student_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.role()) = 'service_role' or private.is_admin() then
    return new;
  end if;
  if old.score is not null then
    raise exception 'Graded submissions cannot be changed';
  end if;
  if new.id is distinct from old.id
     or new.assignment_id <> old.assignment_id
     or new.student_id <> old.student_id
     or new.score is distinct from old.score
     or new.feedback is distinct from old.feedback
     or new.graded_at is distinct from old.graded_at
     or new.created_at is distinct from old.created_at then
    raise exception 'Only submission answers can be changed';
  end if;
  new.submitted_at := now();
  return new;
end;
$$;

create or replace function private.protect_school_submission_student_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.role()) = 'service_role' or private.is_admin() then
    return new;
  end if;
  if new.score is not null or new.feedback <> '' or new.graded_at is not null then
    raise exception 'Students cannot grade submissions';
  end if;
  new.submitted_at := now();
  return new;
end;
$$;

drop trigger if exists protect_school_submission_student_insert on public.school_submissions;
create trigger protect_school_submission_student_insert
  before insert on public.school_submissions
  for each row execute function private.protect_school_submission_student_insert();

drop trigger if exists protect_school_submission_student_update on public.school_submissions;
create trigger protect_school_submission_student_update
  before update on public.school_submissions
  for each row execute function private.protect_school_submission_student_update();

drop policy if exists "school_submissions: student reads own, admin reads all" on public.school_submissions;
create policy "school_submissions: student reads own, admin reads all"
  on public.school_submissions for select to authenticated
  using (
    private.is_admin() or exists (
      select 1 from public.school_students s
      where s.id = student_id and s.user_id = (select auth.uid())
    )
  );

drop policy if exists "school_submissions: student submits own work" on public.school_submissions;
create policy "school_submissions: student submits own work"
  on public.school_submissions for insert to authenticated
  with check (
    score is null
    and feedback = ''
    and graded_at is null
    and exists (
      select 1 from public.school_students s
      where s.id = student_id and s.user_id = (select auth.uid())
    )
    and exists (
      select 1
      from public.school_students s
      join public.school_assignments a on a.id = assignment_id
      where s.id = student_id
        and s.user_id = (select auth.uid())
        and s.status = 'active'
        and a.published
        and (a.programme_id is null or a.programme_id = s.programme_id)
    )
  );

drop policy if exists "school_submissions: student updates own ungraded" on public.school_submissions;
create policy "school_submissions: student updates own ungraded"
  on public.school_submissions for update to authenticated
  using (
    score is null and exists (
      select 1 from public.school_students s
      where s.id = student_id and s.user_id = (select auth.uid())
    )
  )
  with check (
    score is null
    and feedback = ''
    and graded_at is null
    and exists (
      select 1 from public.school_students s
      where s.id = student_id and s.user_id = (select auth.uid())
    )
  );

drop policy if exists "school_submissions: student deletes own ungraded" on public.school_submissions;
create policy "school_submissions: student deletes own ungraded"
  on public.school_submissions for delete to authenticated
  using (
    score is null and exists (
      select 1 from public.school_students s
      where s.id = student_id and s.user_id = (select auth.uid())
    )
  );

drop policy if exists "school_submissions: admin write" on public.school_submissions;
create policy "school_submissions: admin write"
  on public.school_submissions for insert to authenticated
  with check (private.is_admin());

drop policy if exists "school_submissions: admin update" on public.school_submissions;
create policy "school_submissions: admin update"
  on public.school_submissions for update to authenticated
  using (private.is_admin())
  with check (private.is_admin());

drop policy if exists "school_submissions: admin delete" on public.school_submissions;
create policy "school_submissions: admin delete"
  on public.school_submissions for delete to authenticated
  using (private.is_admin());

-- ---------- results: numeric grading + assessment kind ----------
alter table public.school_results
  add column if not exists kind text not null default 'assessment';
alter table public.school_results
  add column if not exists score numeric(8,2);
alter table public.school_results
  add column if not exists max_score numeric(8,2);

alter table public.school_results
  drop constraint if exists school_results_kind_check;
alter table public.school_results
  add constraint school_results_kind_check
  check (kind in ('assignment','exam','test','project','module','assessment','overall','other'));

alter table public.school_results
  drop constraint if exists school_results_score_check;
alter table public.school_results
  add constraint school_results_score_check
  check (
    (score is null or score >= 0)
    and (max_score is null or max_score > 0)
    and (score is null or max_score is null or score <= max_score)
  );

create index if not exists school_results_student
  on public.school_results (student_id);

-- ---------- awards: verifiable certificates ----------
alter table public.school_awards
  add column if not exists certificate_no text not null default '';
alter table public.school_awards
  add column if not exists verify_code text not null default '';
alter table public.school_awards
  add column if not exists file_url text not null default '';

create unique index if not exists school_awards_verify_code_key
  on public.school_awards (verify_code) where verify_code <> '';
create unique index if not exists school_awards_certificate_no_key
  on public.school_awards (certificate_no) where certificate_no <> '';

-- ============================================================
-- Schema v6: administration audit, durable enquiries, login throttling
-- ============================================================

-- ---------- admin audit log (service-role writes only) ----------
create table if not exists public.admin_audit_log (
  id             bigint generated always as identity primary key,
  actor_subject  text not null,
  actor_role     text not null check (actor_role in ('editor','admin','super_admin')),
  action         text not null,
  entity         text not null,
  entity_id      text not null default '',
  summary        text not null default '',
  metadata       jsonb not null default '{}'::jsonb,
  created_at     timestamptz not null default now()
);

create index if not exists admin_audit_log_created_at
  on public.admin_audit_log (created_at desc);
create index if not exists admin_audit_log_entity
  on public.admin_audit_log (entity, entity_id);
create index if not exists admin_audit_log_actor
  on public.admin_audit_log (actor_subject, created_at desc);

alter table public.admin_audit_log enable row level security;
-- No client policies: only the server-side service role writes or reads this table.

-- ---------- enquiries (durable contact-form queue) ----------
create table if not exists public.enquiries (
  id               uuid primary key default gen_random_uuid(),
  name             text not null,
  email            text not null,
  phone            text not null default '',
  subject          text not null default 'General enquiry',
  message          text not null,
  emailed          boolean not null default false,
  status           text not null default 'new',
  assigned_to      uuid references public.profiles (id) on delete set null,
  resolution_notes text not null default '',
  read_at          timestamptz,
  resolved_at      timestamptz,
  received_at      timestamptz not null default now(),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'enquiries_status_check'
      and conrelid = 'public.enquiries'::regclass
  ) then
    alter table public.enquiries
      add constraint enquiries_status_check
      check (status in ('new','read','assigned','resolved','archived'));
  end if;
end $$;

create index if not exists enquiries_received_at
  on public.enquiries (received_at desc);
create index if not exists enquiries_status_received
  on public.enquiries (status, received_at desc);
create index if not exists enquiries_assigned_to
  on public.enquiries (assigned_to) where assigned_to is not null;

alter table public.enquiries enable row level security;

drop policy if exists "enquiries: admins read" on public.enquiries;
create policy "enquiries: admins read"
  on public.enquiries for select to authenticated
  using (private.is_admin());

drop policy if exists "enquiries: admins update" on public.enquiries;
create policy "enquiries: admins update"
  on public.enquiries for update to authenticated
  using (private.is_admin())
  with check (private.is_admin());

drop policy if exists "enquiries: admins delete" on public.enquiries;
create policy "enquiries: admins delete"
  on public.enquiries for delete to authenticated
  using (private.is_admin());

-- ---------- persistent admin login throttling ----------
create table if not exists public.rate_limit_attempts (
  key        text primary key,
  count      integer not null check (count >= 0),
  reset_at   timestamptz not null,
  updated_at timestamptz not null default now()
);

create index if not exists rate_limit_attempts_reset_at
  on public.rate_limit_attempts (reset_at);

alter table public.rate_limit_attempts enable row level security;
-- No client policies: only the server-side service role uses this table.

create or replace function public.consume_rate_limit(
  p_key text,
  p_max_attempts integer,
  p_window interval
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer;
  v_reset_at timestamptz;
begin
  delete from public.rate_limit_attempts
  where reset_at < now() - interval '1 day';

  insert into public.rate_limit_attempts (key, count, reset_at)
  values (p_key, 1, now() + p_window)
  on conflict (key) do update
    set count = case
      when rate_limit_attempts.reset_at <= now() then 1
      else rate_limit_attempts.count + 1
    end,
    reset_at = case
      when rate_limit_attempts.reset_at <= now() then now() + p_window
      else rate_limit_attempts.reset_at
    end,
    updated_at = now()
  returning count, reset_at into v_count, v_reset_at;

  if v_count > p_max_attempts then
    return greatest(1, ceil(extract(epoch from (v_reset_at - now())))::integer);
  end if;
  return 0;
end;
$$;

create or replace function public.clear_rate_limit(p_key text)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.rate_limit_attempts where key = p_key;
$$;

revoke execute on function public.consume_rate_limit(text, integer, interval) from public, anon, authenticated;
revoke execute on function public.clear_rate_limit(text) from public, anon, authenticated;
grant execute on function public.consume_rate_limit(text, integer, interval) to service_role;
grant execute on function public.clear_rate_limit(text) to service_role;

-- ---------- member-facing content update policies ----------
-- These complete the write policies for tables whose admin screens now support editing.
drop policy if exists "announcements: admins update" on public.announcements;
drop policy if exists "announcements: staff update" on public.announcements;
create policy "announcements: staff update"
  on public.announcements for update to authenticated
  using (private.is_staff())
  with check (private.is_staff());

drop policy if exists "announcements: admins delete" on public.announcements;
drop policy if exists "announcements: staff delete" on public.announcements;
create policy "announcements: staff delete"
  on public.announcements for delete to authenticated
  using (private.is_staff());

drop policy if exists "sermons: admins update" on public.sermons;
drop policy if exists "sermons: staff update" on public.sermons;
create policy "sermons: staff update"
  on public.sermons for update to authenticated
  using (private.is_staff())
  with check (private.is_staff());

drop policy if exists "sermons: admins delete" on public.sermons;
drop policy if exists "sermons: staff delete" on public.sermons;
create policy "sermons: staff delete"
  on public.sermons for delete to authenticated
  using (private.is_staff());

-- Ask PostgREST to pick up the new tables and RPCs immediately.
notify pgrst, 'reload schema';
