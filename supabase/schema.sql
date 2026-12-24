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

-- ============================================================
-- Schema v7: user administration, lifecycle, KYC, granular access
-- Safe to run on an existing v6 database.
-- ============================================================

-- ---------- expanded role catalog and profile lifecycle ----------
alter table public.profiles
  drop constraint if exists profiles_role_check;
alter table public.profiles
  add constraint profiles_role_check
  check (role in ('member','viewer','editor','media_manager','events_coordinator','communications_officer','care_coordinator','school_officer','school_facilitator','finance_officer','department_leader','auditor','admin','super_admin'));

alter table public.profiles
  add column if not exists job_title text not null default '',
  add column if not exists department text not null default '',
  add column if not exists date_of_birth date,
  add column if not exists gender text not null default '',
  add column if not exists marital_status text not null default '',
  add column if not exists occupation text not null default '',
  add column if not exists address_line1 text not null default '',
  add column if not exists address_line2 text not null default '',
  add column if not exists city text not null default '',
  add column if not exists province text not null default '',
  add column if not exists country text not null default '',
  add column if not exists emergency_contact_name text not null default '',
  add column if not exists emergency_contact_phone text not null default '',
  add column if not exists membership_status text not null default 'member',
  add column if not exists account_status text not null default 'active',
  add column if not exists admin_notes text not null default '',
  add column if not exists delegated_to uuid references public.profiles (id) on delete set null,
  add column if not exists delegation_note text not null default '',
  add column if not exists access_expires_at timestamptz,
  add column if not exists kyc_status text not null default 'unsubmitted',
  add column if not exists kyc_id_type text not null default '',
  add column if not exists kyc_reference text not null default '',
  add column if not exists kyc_submitted_at timestamptz,
  add column if not exists kyc_verified_at timestamptz,
  add column if not exists kyc_verified_by uuid references public.profiles (id) on delete set null,
  add column if not exists kyc_notes text not null default '',
  add column if not exists access_reviewed_at timestamptz,
  add column if not exists access_review_notes text not null default '';

alter table public.profiles
  drop constraint if exists profiles_membership_status_check;
alter table public.profiles
  add constraint profiles_membership_status_check
  check (membership_status in ('visitor','member','partner','volunteer','staff','inactive'));

alter table public.profiles
  drop constraint if exists profiles_account_status_check;
alter table public.profiles
  add constraint profiles_account_status_check
  check (account_status in ('active','suspended','deactivated'));

alter table public.profiles
  drop constraint if exists profiles_kyc_status_check;
alter table public.profiles
  add constraint profiles_kyc_status_check
  check (kyc_status in ('unsubmitted','pending','verified','rejected'));

create index if not exists profiles_role_idx on public.profiles (role);
create index if not exists profiles_account_status_idx on public.profiles (account_status);
create index if not exists profiles_kyc_status_idx on public.profiles (kyc_status);
create index if not exists profiles_delegated_to_idx on public.profiles (delegated_to) where delegated_to is not null;

-- The audit actor role is deliberately unconstrained so new staff roles do not
-- require a migration before their actions can be audited.
alter table public.admin_audit_log
  drop constraint if exists admin_audit_log_actor_role_check;

-- Members may keep ordinary profile details current, but administrative,
-- lifecycle, access-control and KYC fields are service-role only. The service
-- role has no auth.uid(), so server-side administration can still update them.
create or replace function private.protect_profile_admin_fields()
returns trigger
language plpgsql
as $$
begin
  if auth.uid() = new.id and (
    new.email is distinct from old.email or
    new.username is distinct from old.username or
    new.role is distinct from old.role or
    new.is_admin is distinct from old.is_admin or
    new.super_admin_eligible is distinct from old.super_admin_eligible or
    new.membership_status is distinct from old.membership_status or
    new.account_status is distinct from old.account_status or
    new.admin_notes is distinct from old.admin_notes or
    new.delegated_to is distinct from old.delegated_to or
    new.delegation_note is distinct from old.delegation_note or
    new.access_expires_at is distinct from old.access_expires_at or
    new.kyc_status is distinct from old.kyc_status or
    new.kyc_id_type is distinct from old.kyc_id_type or
    new.kyc_reference is distinct from old.kyc_reference or
    new.kyc_submitted_at is distinct from old.kyc_submitted_at or
    new.kyc_verified_at is distinct from old.kyc_verified_at or
    new.kyc_verified_by is distinct from old.kyc_verified_by or
    new.kyc_notes is distinct from old.kyc_notes or
    new.access_reviewed_at is distinct from old.access_reviewed_at or
    new.access_review_notes is distinct from old.access_review_notes
  ) then
    raise exception 'Administrative profile fields can only be changed by authorised server-side administration';
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_protect_admin_fields on public.profiles;
create trigger profiles_protect_admin_fields
  before update on public.profiles
  for each row execute function private.protect_profile_admin_fields();

-- ---------- permission catalog ----------
create table if not exists public.access_permissions (
  key         text primary key,
  label       text not null,
  group_key   text not null,
  group_label text not null,
  description text not null default '',
  sort_order  integer not null default 0
);

create table if not exists public.access_roles (
  role        text primary key,
  label       text not null,
  description text not null default '',
  is_staff    boolean not null default true,
  sort_order  integer not null default 0
);

create table if not exists public.access_role_permissions (
  role       text not null references public.access_roles (role) on delete cascade,
  permission text not null references public.access_permissions (key) on delete cascade,
  primary key (role, permission)
);

create table if not exists public.user_permission_overrides (
  user_id     uuid not null references public.profiles (id) on delete cascade,
  permission  text not null references public.access_permissions (key) on delete cascade,
  effect      text not null check (effect in ('grant','revoke')),
  reason      text not null default '',
  granted_by  uuid references public.profiles (id) on delete set null,
  expires_at  timestamptz,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  primary key (user_id, permission)
);

create index if not exists user_permission_overrides_user
  on public.user_permission_overrides (user_id);
create index if not exists user_permission_overrides_expiry
  on public.user_permission_overrides (expires_at) where expires_at is not null;

alter table public.access_permissions enable row level security;
alter table public.access_roles enable row level security;
alter table public.access_role_permissions enable row level security;
alter table public.user_permission_overrides enable row level security;
-- No client policies: these tables are read and written only through the server-side service role.

insert into public.access_roles (role, label, description, is_staff, sort_order) values
  ('member', 'Member', 'Portal member with no staff access.', false, 1),
  ('viewer', 'Viewer', 'Read-only observer for selected administration areas.', true, 2),
  ('editor', 'Editor', 'Publishes public content and learning content.', true, 3),
  ('media_manager', 'Media manager', 'Manages media, sermons, devotions and Power Hour content.', true, 4),
  ('events_coordinator', 'Events coordinator', 'Manages events, programmes and related public communication.', true, 5),
  ('communications_officer', 'Communications officer', 'Handles enquiries, mail, notices and member communication.', true, 6),
  ('care_coordinator', 'Care coordinator', 'Coordinates prayer requests, follow-up and pastoral care records.', true, 7),
  ('school_officer', 'School officer', 'Runs GSOM admissions, students, operations, awards and fees.', true, 8),
  ('school_facilitator', 'School facilitator', 'Prepares learning content, marks work and supports students.', true, 9),
  ('finance_officer', 'Finance officer', 'Manages giving, donations, payment methods and finance exports.', true, 10),
  ('department_leader', 'Department leader', 'Oversees members and ministry coordination for a department.', true, 11),
  ('auditor', 'Auditor', 'Read-only governance access across operational records and audit history.', true, 12),
  ('admin', 'Admin', 'Senior operations access across content, people, school, finance and communication.', true, 13),
  ('super_admin', 'Super admin', 'Protected security owner with full access, including users and access control.', true, 14)
on conflict (role) do update set
  label = excluded.label,
  description = excluded.description,
  is_staff = excluded.is_staff,
  sort_order = excluded.sort_order;

insert into public.access_permissions (key, label, group_key, group_label, description, sort_order) values
  ('system.dashboard.view', 'View admin dashboard', 'system', 'System and access control', 'Open the staff dashboard and operational summary.', 1),
  ('users.view', 'View users', 'system', 'System and access control', 'See user profiles, status, roles and access summaries.', 2),
  ('users.create', 'Create users', 'system', 'System and access control', 'Create portal and staff accounts.', 3),
  ('users.edit', 'Edit user details', 'system', 'System and access control', 'Change profile, contact, address and administrative details.', 4),
  ('users.activate', 'Activate users', 'system', 'System and access control', 'Reactivate suspended or deactivated accounts.', 5),
  ('users.suspend', 'Suspend users', 'system', 'System and access control', 'Temporarily block account access.', 6),
  ('users.delete', 'Delete users', 'system', 'System and access control', 'Permanently remove unprotected accounts.', 7),
  ('users.roles.assign', 'Assign user roles', 'system', 'System and access control', 'Change member and staff role assignments.', 8),
  ('users.delegate', 'Delegate users', 'system', 'System and access control', 'Assign oversight responsibility and time-bound delegated access.', 9),
  ('users.password.reset', 'Reset user passwords', 'system', 'System and access control', 'Set temporary passwords and require a password change.', 10),
  ('users.permissions.manage', 'Manage permission overrides', 'system', 'System and access control', 'Grant or remove individual permissions for a user.', 11),
  ('users.status.manage', 'Manage account status', 'system', 'System and access control', 'Change lifecycle, membership and account status fields.', 12),
  ('users.kyc.manage', 'Manage KYC', 'system', 'System and access control', 'Review and update identity-verification status and notes.', 13),
  ('users.audit.view', 'View audit log', 'system', 'System and access control', 'Inspect sensitive administration history.', 14),
  ('security.settings.manage', 'Manage security settings', 'system', 'System and access control', 'Control security policy and privileged configuration.', 15),
  ('access.review.manage', 'Run access reviews', 'system', 'System and access control', 'Record periodic access reviews and remediation notes.', 16),
  ('hero.view', 'View hero slides', 'content', 'Public content', 'See homepage hero slide configuration.', 17),
  ('hero.manage', 'Manage hero slides', 'content', 'Public content', 'Create, edit and delete homepage hero slides.', 18),
  ('posts.view', 'View posts', 'content', 'Public content', 'See news and article drafts.', 19),
  ('posts.create', 'Create posts', 'content', 'Public content', 'Create news and article drafts.', 20),
  ('posts.edit', 'Edit posts', 'content', 'Public content', 'Edit news and article content.', 21),
  ('posts.publish', 'Publish posts', 'content', 'Public content', 'Publish or unpublish posts.', 22),
  ('posts.delete', 'Delete posts', 'content', 'Public content', 'Remove posts permanently.', 23),
  ('events.view', 'View events', 'content', 'Public content', 'See events and schedules.', 24),
  ('events.create', 'Create events', 'content', 'Public content', 'Create events.', 25),
  ('events.edit', 'Edit events', 'content', 'Public content', 'Edit event details and visibility.', 26),
  ('events.delete', 'Delete events', 'content', 'Public content', 'Remove events.', 27),
  ('programmes.view', 'View programmes', 'content', 'Public content', 'See recurring ministry programmes.', 28),
  ('programmes.manage', 'Manage programmes', 'content', 'Public content', 'Create, edit and remove ministry programmes.', 29),
  ('media.view', 'View media', 'content', 'Public content', 'See the media library.', 30),
  ('media.upload', 'Upload media', 'content', 'Public content', 'Add images and videos to the media library.', 31),
  ('media.edit', 'Edit media', 'content', 'Public content', 'Edit media details and visibility.', 32),
  ('media.delete', 'Delete media', 'content', 'Public content', 'Remove media records.', 33),
  ('sermons.view', 'View sermons', 'content', 'Public content', 'See sermon entries.', 34),
  ('sermons.manage', 'Manage sermons', 'content', 'Public content', 'Create, edit and remove sermon entries.', 35),
  ('announcements.view', 'View notices', 'content', 'Public content', 'See member announcements.', 36),
  ('announcements.manage', 'Manage notices', 'content', 'Public content', 'Create, edit and remove member announcements.', 37),
  ('devotions.view', 'View devotions', 'content', 'Public content', 'See daily devotion entries.', 38),
  ('devotions.manage', 'Manage devotions', 'content', 'Public content', 'Create, edit and remove devotions.', 39),
  ('power_hours.view', 'View Power Hour', 'content', 'Public content', 'See Power Hour sessions.', 40),
  ('power_hours.manage', 'Manage Power Hour', 'content', 'Public content', 'Create, edit and remove Power Hour sessions.', 41),
  ('leaders.view', 'View leaders', 'content', 'Public content', 'See public leadership profiles.', 42),
  ('leaders.manage', 'Manage leaders', 'content', 'Public content', 'Create, edit and remove public leadership profiles.', 43),
  ('site.view', 'View site settings', 'website', 'Website configuration', 'See website configuration.', 44),
  ('site.identity.manage', 'Manage identity', 'website', 'Website configuration', 'Edit ministry name, contact details and identity settings.', 45),
  ('site.appearance.manage', 'Manage appearance', 'website', 'Website configuration', 'Edit logo, theme and visual settings.', 46),
  ('site.navigation.manage', 'Manage navigation', 'website', 'Website configuration', 'Edit menus and navigation structure.', 47),
  ('site.pages.manage', 'Manage page content', 'website', 'Website configuration', 'Edit structured page content and site copy.', 48),
  ('members.view', 'View members', 'people', 'People and care', 'See member profiles and directory information.', 49),
  ('members.edit', 'Edit members', 'people', 'People and care', 'Update member records and ministry details.', 50),
  ('members.notes.manage', 'Manage member notes', 'people', 'People and care', 'Create and update pastoral or administrative notes.', 51),
  ('healing.view', 'View prayer requests', 'people', 'People and care', 'See healing and deliverance requests.', 52),
  ('healing.manage', 'Manage prayer requests', 'people', 'People and care', 'Update, follow up and close prayer requests.', 53),
  ('prayer_points.manage', 'Manage prayer points', 'people', 'People and care', 'Create and edit public prayer points.', 54),
  ('enquiries.view', 'View enquiries', 'people', 'People and care', 'See contact-form enquiries.', 55),
  ('enquiries.assign', 'Assign enquiries', 'people', 'People and care', 'Assign enquiry ownership and follow-up.', 56),
  ('enquiries.resolve', 'Resolve enquiries', 'people', 'People and care', 'Update resolution status and notes.', 57),
  ('enquiries.delete', 'Delete enquiries', 'people', 'People and care', 'Remove enquiry records where permitted.', 58),
  ('mail.view', 'View mailbox', 'communication', 'Communication', 'Read the shared ministry mailbox.', 59),
  ('mail.send', 'Send mail', 'communication', 'Communication', 'Send email from the ministry mailbox.', 60),
  ('mail.manage', 'Manage mailbox', 'communication', 'Communication', 'Manage mailbox state and message organization.', 61),
  ('giving.view', 'View giving', 'finance', 'Finance', 'See member giving records.', 62),
  ('giving.record', 'Record giving', 'finance', 'Finance', 'Create member giving records.', 63),
  ('giving.manage', 'Manage giving', 'finance', 'Finance', 'Edit or remove giving records.', 64),
  ('donations.view', 'View donations', 'finance', 'Finance', 'See donation and checkout records.', 65),
  ('donations.manage', 'Manage donations', 'finance', 'Finance', 'Create, verify, edit and remove donation records.', 66),
  ('payments.view', 'View payment methods', 'finance', 'Finance', 'See payment methods and instructions.', 67),
  ('payments.manage', 'Manage payment methods', 'finance', 'Finance', 'Edit banks, mobile money and checkout instructions.', 68),
  ('finance.export', 'Export finance data', 'finance', 'Finance', 'Download finance reports and reconciliation data.', 69),
  ('school.view', 'View school overview', 'school', 'School of ministry', 'Open GSOM operational dashboards.', 70),
  ('school.curriculum.manage', 'Manage curriculum', 'school', 'School of ministry', 'Manage programmes, modules and course structure.', 71),
  ('school.intakes.manage', 'Manage intakes', 'school', 'School of ministry', 'Create and update intakes and intake communication.', 72),
  ('school.schedule.manage', 'Manage class schedule', 'school', 'School of ministry', 'Create and update class sessions.', 73),
  ('school.materials.manage', 'Manage learning materials', 'school', 'School of ministry', 'Publish notes, books and learning links.', 74),
  ('school.assignments.manage', 'Manage assignments', 'school', 'School of ministry', 'Create and update assignments and exams.', 75),
  ('school.applications.view', 'View applications', 'school', 'School of ministry', 'See GSOM applications.', 76),
  ('school.applications.decide', 'Decide applications', 'school', 'School of ministry', 'Accept, reject and enrol applicants.', 77),
  ('school.students.view', 'View students', 'school', 'School of ministry', 'See student records and progress.', 78),
  ('school.students.manage', 'Manage students', 'school', 'School of ministry', 'Edit enrolment and student administration records.', 79),
  ('school.grading.manage', 'Grade submissions', 'school', 'School of ministry', 'Mark assignments, tests and exams.', 80),
  ('school.results.manage', 'Manage results', 'school', 'School of ministry', 'Release and correct academic results.', 81),
  ('school.awards.manage', 'Manage awards', 'school', 'School of ministry', 'Issue and revoke certificates and awards.', 82),
  ('school.fees.manage', 'Manage school fees', 'school', 'School of ministry', 'Record, verify and reconcile tuition fees.', 83)
on conflict (key) do update set
  label = excluded.label,
  group_key = excluded.group_key,
  group_label = excluded.group_label,
  description = excluded.description,
  sort_order = excluded.sort_order;

insert into public.access_role_permissions (role, permission) values
  ('viewer', 'system.dashboard.view'),
  ('viewer', 'hero.view'),
  ('viewer', 'posts.view'),
  ('viewer', 'events.view'),
  ('viewer', 'programmes.view'),
  ('viewer', 'media.view'),
  ('viewer', 'sermons.view'),
  ('viewer', 'announcements.view'),
  ('viewer', 'devotions.view'),
  ('viewer', 'power_hours.view'),
  ('viewer', 'school.view'),
  ('editor', 'system.dashboard.view'),
  ('editor', 'hero.view'),
  ('editor', 'posts.view'),
  ('editor', 'events.view'),
  ('editor', 'programmes.view'),
  ('editor', 'media.view'),
  ('editor', 'sermons.view'),
  ('editor', 'announcements.view'),
  ('editor', 'devotions.view'),
  ('editor', 'power_hours.view'),
  ('editor', 'leaders.view'),
  ('editor', 'hero.manage'),
  ('editor', 'posts.create'),
  ('editor', 'posts.edit'),
  ('editor', 'posts.publish'),
  ('editor', 'posts.delete'),
  ('editor', 'events.create'),
  ('editor', 'events.edit'),
  ('editor', 'events.delete'),
  ('editor', 'programmes.manage'),
  ('editor', 'media.upload'),
  ('editor', 'media.edit'),
  ('editor', 'media.delete'),
  ('editor', 'sermons.manage'),
  ('editor', 'announcements.manage'),
  ('editor', 'devotions.manage'),
  ('editor', 'power_hours.manage'),
  ('editor', 'school.view'),
  ('editor', 'school.curriculum.manage'),
  ('editor', 'school.intakes.manage'),
  ('editor', 'school.schedule.manage'),
  ('editor', 'school.materials.manage'),
  ('editor', 'school.assignments.manage'),
  ('media_manager', 'system.dashboard.view'),
  ('media_manager', 'media.view'),
  ('media_manager', 'media.upload'),
  ('media_manager', 'media.edit'),
  ('media_manager', 'media.delete'),
  ('media_manager', 'sermons.view'),
  ('media_manager', 'sermons.manage'),
  ('media_manager', 'devotions.view'),
  ('media_manager', 'devotions.manage'),
  ('media_manager', 'power_hours.view'),
  ('media_manager', 'power_hours.manage'),
  ('media_manager', 'posts.view'),
  ('media_manager', 'events.view'),
  ('media_manager', 'announcements.view'),
  ('events_coordinator', 'system.dashboard.view'),
  ('events_coordinator', 'events.view'),
  ('events_coordinator', 'events.create'),
  ('events_coordinator', 'events.edit'),
  ('events_coordinator', 'events.delete'),
  ('events_coordinator', 'programmes.view'),
  ('events_coordinator', 'programmes.manage'),
  ('events_coordinator', 'announcements.view'),
  ('events_coordinator', 'announcements.manage'),
  ('events_coordinator', 'media.view'),
  ('events_coordinator', 'media.upload'),
  ('events_coordinator', 'hero.view'),
  ('communications_officer', 'system.dashboard.view'),
  ('communications_officer', 'members.view'),
  ('communications_officer', 'announcements.view'),
  ('communications_officer', 'announcements.manage'),
  ('communications_officer', 'enquiries.view'),
  ('communications_officer', 'enquiries.assign'),
  ('communications_officer', 'enquiries.resolve'),
  ('communications_officer', 'enquiries.delete'),
  ('communications_officer', 'mail.view'),
  ('communications_officer', 'mail.send'),
  ('communications_officer', 'mail.manage'),
  ('communications_officer', 'posts.view'),
  ('communications_officer', 'events.view'),
  ('care_coordinator', 'system.dashboard.view'),
  ('care_coordinator', 'members.view'),
  ('care_coordinator', 'members.edit'),
  ('care_coordinator', 'members.notes.manage'),
  ('care_coordinator', 'healing.view'),
  ('care_coordinator', 'healing.manage'),
  ('care_coordinator', 'prayer_points.manage'),
  ('care_coordinator', 'enquiries.view'),
  ('care_coordinator', 'enquiries.assign'),
  ('care_coordinator', 'enquiries.resolve'),
  ('school_officer', 'system.dashboard.view'),
  ('school_officer', 'members.view'),
  ('school_officer', 'school.view'),
  ('school_officer', 'school.curriculum.manage'),
  ('school_officer', 'school.intakes.manage'),
  ('school_officer', 'school.schedule.manage'),
  ('school_officer', 'school.materials.manage'),
  ('school_officer', 'school.assignments.manage'),
  ('school_officer', 'school.applications.view'),
  ('school_officer', 'school.applications.decide'),
  ('school_officer', 'school.students.view'),
  ('school_officer', 'school.students.manage'),
  ('school_officer', 'school.grading.manage'),
  ('school_officer', 'school.results.manage'),
  ('school_officer', 'school.awards.manage'),
  ('school_officer', 'school.fees.manage'),
  ('school_facilitator', 'system.dashboard.view'),
  ('school_facilitator', 'school.view'),
  ('school_facilitator', 'school.curriculum.manage'),
  ('school_facilitator', 'school.intakes.manage'),
  ('school_facilitator', 'school.schedule.manage'),
  ('school_facilitator', 'school.materials.manage'),
  ('school_facilitator', 'school.assignments.manage'),
  ('school_facilitator', 'school.applications.view'),
  ('school_facilitator', 'school.students.view'),
  ('school_facilitator', 'school.grading.manage'),
  ('school_facilitator', 'school.results.manage'),
  ('finance_officer', 'system.dashboard.view'),
  ('finance_officer', 'members.view'),
  ('finance_officer', 'giving.view'),
  ('finance_officer', 'giving.record'),
  ('finance_officer', 'giving.manage'),
  ('finance_officer', 'donations.view'),
  ('finance_officer', 'donations.manage'),
  ('finance_officer', 'payments.view'),
  ('finance_officer', 'payments.manage'),
  ('finance_officer', 'finance.export'),
  ('department_leader', 'system.dashboard.view'),
  ('department_leader', 'members.view'),
  ('department_leader', 'members.edit'),
  ('department_leader', 'members.notes.manage'),
  ('department_leader', 'events.view'),
  ('department_leader', 'events.create'),
  ('department_leader', 'events.edit'),
  ('department_leader', 'announcements.view'),
  ('department_leader', 'healing.view'),
  ('department_leader', 'school.view'),
  ('auditor', 'system.dashboard.view'),
  ('auditor', 'hero.view'),
  ('auditor', 'posts.view'),
  ('auditor', 'events.view'),
  ('auditor', 'programmes.view'),
  ('auditor', 'media.view'),
  ('auditor', 'sermons.view'),
  ('auditor', 'announcements.view'),
  ('auditor', 'devotions.view'),
  ('auditor', 'power_hours.view'),
  ('auditor', 'leaders.view'),
  ('auditor', 'site.view'),
  ('auditor', 'members.view'),
  ('auditor', 'healing.view'),
  ('auditor', 'enquiries.view'),
  ('auditor', 'mail.view'),
  ('auditor', 'giving.view'),
  ('auditor', 'donations.view'),
  ('auditor', 'payments.view'),
  ('auditor', 'school.view'),
  ('auditor', 'school.applications.view'),
  ('auditor', 'school.students.view'),
  ('auditor', 'users.audit.view'),
  ('auditor', 'finance.export'),
  ('admin', 'system.dashboard.view'),
  ('admin', 'hero.view'),
  ('admin', 'posts.view'),
  ('admin', 'events.view'),
  ('admin', 'programmes.view'),
  ('admin', 'media.view'),
  ('admin', 'sermons.view'),
  ('admin', 'announcements.view'),
  ('admin', 'devotions.view'),
  ('admin', 'power_hours.view'),
  ('admin', 'leaders.view'),
  ('admin', 'hero.manage'),
  ('admin', 'posts.create'),
  ('admin', 'posts.edit'),
  ('admin', 'posts.publish'),
  ('admin', 'posts.delete'),
  ('admin', 'events.create'),
  ('admin', 'events.edit'),
  ('admin', 'events.delete'),
  ('admin', 'programmes.manage'),
  ('admin', 'media.upload'),
  ('admin', 'media.edit'),
  ('admin', 'media.delete'),
  ('admin', 'sermons.manage'),
  ('admin', 'announcements.manage'),
  ('admin', 'devotions.manage'),
  ('admin', 'power_hours.manage'),
  ('admin', 'site.view'),
  ('admin', 'site.identity.manage'),
  ('admin', 'site.appearance.manage'),
  ('admin', 'site.navigation.manage'),
  ('admin', 'site.pages.manage'),
  ('admin', 'members.view'),
  ('admin', 'members.edit'),
  ('admin', 'members.notes.manage'),
  ('admin', 'healing.view'),
  ('admin', 'healing.manage'),
  ('admin', 'prayer_points.manage'),
  ('admin', 'enquiries.view'),
  ('admin', 'enquiries.assign'),
  ('admin', 'enquiries.resolve'),
  ('admin', 'enquiries.delete'),
  ('admin', 'mail.view'),
  ('admin', 'mail.send'),
  ('admin', 'mail.manage'),
  ('admin', 'giving.view'),
  ('admin', 'giving.record'),
  ('admin', 'giving.manage'),
  ('admin', 'donations.view'),
  ('admin', 'donations.manage'),
  ('admin', 'payments.view'),
  ('admin', 'payments.manage'),
  ('admin', 'finance.export'),
  ('admin', 'school.view'),
  ('admin', 'school.curriculum.manage'),
  ('admin', 'school.intakes.manage'),
  ('admin', 'school.schedule.manage'),
  ('admin', 'school.materials.manage'),
  ('admin', 'school.assignments.manage'),
  ('admin', 'school.applications.view'),
  ('admin', 'school.applications.decide'),
  ('admin', 'school.students.view'),
  ('admin', 'school.students.manage'),
  ('admin', 'school.grading.manage'),
  ('admin', 'school.results.manage'),
  ('admin', 'school.awards.manage'),
  ('admin', 'school.fees.manage'),
  ('super_admin', 'system.dashboard.view'),
  ('super_admin', 'users.view'),
  ('super_admin', 'users.create'),
  ('super_admin', 'users.edit'),
  ('super_admin', 'users.activate'),
  ('super_admin', 'users.suspend'),
  ('super_admin', 'users.delete'),
  ('super_admin', 'users.roles.assign'),
  ('super_admin', 'users.delegate'),
  ('super_admin', 'users.password.reset'),
  ('super_admin', 'users.permissions.manage'),
  ('super_admin', 'users.status.manage'),
  ('super_admin', 'users.kyc.manage'),
  ('super_admin', 'users.audit.view'),
  ('super_admin', 'security.settings.manage'),
  ('super_admin', 'access.review.manage'),
  ('super_admin', 'hero.view'),
  ('super_admin', 'hero.manage'),
  ('super_admin', 'posts.view'),
  ('super_admin', 'posts.create'),
  ('super_admin', 'posts.edit'),
  ('super_admin', 'posts.publish'),
  ('super_admin', 'posts.delete'),
  ('super_admin', 'events.view'),
  ('super_admin', 'events.create'),
  ('super_admin', 'events.edit'),
  ('super_admin', 'events.delete'),
  ('super_admin', 'programmes.view'),
  ('super_admin', 'programmes.manage'),
  ('super_admin', 'media.view'),
  ('super_admin', 'media.upload'),
  ('super_admin', 'media.edit'),
  ('super_admin', 'media.delete'),
  ('super_admin', 'sermons.view'),
  ('super_admin', 'sermons.manage'),
  ('super_admin', 'announcements.view'),
  ('super_admin', 'announcements.manage'),
  ('super_admin', 'devotions.view'),
  ('super_admin', 'devotions.manage'),
  ('super_admin', 'power_hours.view'),
  ('super_admin', 'power_hours.manage'),
  ('super_admin', 'leaders.view'),
  ('super_admin', 'leaders.manage'),
  ('super_admin', 'site.view'),
  ('super_admin', 'site.identity.manage'),
  ('super_admin', 'site.appearance.manage'),
  ('super_admin', 'site.navigation.manage'),
  ('super_admin', 'site.pages.manage'),
  ('super_admin', 'members.view'),
  ('super_admin', 'members.edit'),
  ('super_admin', 'members.notes.manage'),
  ('super_admin', 'healing.view'),
  ('super_admin', 'healing.manage'),
  ('super_admin', 'prayer_points.manage'),
  ('super_admin', 'enquiries.view'),
  ('super_admin', 'enquiries.assign'),
  ('super_admin', 'enquiries.resolve'),
  ('super_admin', 'enquiries.delete'),
  ('super_admin', 'mail.view'),
  ('super_admin', 'mail.send'),
  ('super_admin', 'mail.manage'),
  ('super_admin', 'giving.view'),
  ('super_admin', 'giving.record'),
  ('super_admin', 'giving.manage'),
  ('super_admin', 'donations.view'),
  ('super_admin', 'donations.manage'),
  ('super_admin', 'payments.view'),
  ('super_admin', 'payments.manage'),
  ('super_admin', 'finance.export'),
  ('super_admin', 'school.view'),
  ('super_admin', 'school.curriculum.manage'),
  ('super_admin', 'school.intakes.manage'),
  ('super_admin', 'school.schedule.manage'),
  ('super_admin', 'school.materials.manage'),
  ('super_admin', 'school.assignments.manage'),
  ('super_admin', 'school.applications.view'),
  ('super_admin', 'school.applications.decide'),
  ('super_admin', 'school.students.view'),
  ('super_admin', 'school.students.manage'),
  ('super_admin', 'school.grading.manage'),
  ('super_admin', 'school.results.manage'),
  ('super_admin', 'school.awards.manage'),
  ('super_admin', 'school.fees.manage')
on conflict (role, permission) do nothing;

-- Remove preset rows that no longer belong to a role after an upgrade, while
-- leaving user-specific overrides untouched.
delete from public.access_role_permissions rp
using public.access_roles r
where rp.role = r.role
  and not exists (
    select 1 from (values
  ('viewer', 'system.dashboard.view'),
  ('viewer', 'hero.view'),
  ('viewer', 'posts.view'),
  ('viewer', 'events.view'),
  ('viewer', 'programmes.view'),
  ('viewer', 'media.view'),
  ('viewer', 'sermons.view'),
  ('viewer', 'announcements.view'),
  ('viewer', 'devotions.view'),
  ('viewer', 'power_hours.view'),
  ('viewer', 'school.view'),
  ('editor', 'system.dashboard.view'),
  ('editor', 'hero.view'),
  ('editor', 'posts.view'),
  ('editor', 'events.view'),
  ('editor', 'programmes.view'),
  ('editor', 'media.view'),
  ('editor', 'sermons.view'),
  ('editor', 'announcements.view'),
  ('editor', 'devotions.view'),
  ('editor', 'power_hours.view'),
  ('editor', 'leaders.view'),
  ('editor', 'hero.manage'),
  ('editor', 'posts.create'),
  ('editor', 'posts.edit'),
  ('editor', 'posts.publish'),
  ('editor', 'posts.delete'),
  ('editor', 'events.create'),
  ('editor', 'events.edit'),
  ('editor', 'events.delete'),
  ('editor', 'programmes.manage'),
  ('editor', 'media.upload'),
  ('editor', 'media.edit'),
  ('editor', 'media.delete'),
  ('editor', 'sermons.manage'),
  ('editor', 'announcements.manage'),
  ('editor', 'devotions.manage'),
  ('editor', 'power_hours.manage'),
  ('editor', 'school.view'),
  ('editor', 'school.curriculum.manage'),
  ('editor', 'school.intakes.manage'),
  ('editor', 'school.schedule.manage'),
  ('editor', 'school.materials.manage'),
  ('editor', 'school.assignments.manage'),
  ('media_manager', 'system.dashboard.view'),
  ('media_manager', 'media.view'),
  ('media_manager', 'media.upload'),
  ('media_manager', 'media.edit'),
  ('media_manager', 'media.delete'),
  ('media_manager', 'sermons.view'),
  ('media_manager', 'sermons.manage'),
  ('media_manager', 'devotions.view'),
  ('media_manager', 'devotions.manage'),
  ('media_manager', 'power_hours.view'),
  ('media_manager', 'power_hours.manage'),
  ('media_manager', 'posts.view'),
  ('media_manager', 'events.view'),
  ('media_manager', 'announcements.view'),
  ('events_coordinator', 'system.dashboard.view'),
  ('events_coordinator', 'events.view'),
  ('events_coordinator', 'events.create'),
  ('events_coordinator', 'events.edit'),
  ('events_coordinator', 'events.delete'),
  ('events_coordinator', 'programmes.view'),
  ('events_coordinator', 'programmes.manage'),
  ('events_coordinator', 'announcements.view'),
  ('events_coordinator', 'announcements.manage'),
  ('events_coordinator', 'media.view'),
  ('events_coordinator', 'media.upload'),
  ('events_coordinator', 'hero.view'),
  ('communications_officer', 'system.dashboard.view'),
  ('communications_officer', 'members.view'),
  ('communications_officer', 'announcements.view'),
  ('communications_officer', 'announcements.manage'),
  ('communications_officer', 'enquiries.view'),
  ('communications_officer', 'enquiries.assign'),
  ('communications_officer', 'enquiries.resolve'),
  ('communications_officer', 'enquiries.delete'),
  ('communications_officer', 'mail.view'),
  ('communications_officer', 'mail.send'),
  ('communications_officer', 'mail.manage'),
  ('communications_officer', 'posts.view'),
  ('communications_officer', 'events.view'),
  ('care_coordinator', 'system.dashboard.view'),
  ('care_coordinator', 'members.view'),
  ('care_coordinator', 'members.edit'),
  ('care_coordinator', 'members.notes.manage'),
  ('care_coordinator', 'healing.view'),
  ('care_coordinator', 'healing.manage'),
  ('care_coordinator', 'prayer_points.manage'),
  ('care_coordinator', 'enquiries.view'),
  ('care_coordinator', 'enquiries.assign'),
  ('care_coordinator', 'enquiries.resolve'),
  ('school_officer', 'system.dashboard.view'),
  ('school_officer', 'members.view'),
  ('school_officer', 'school.view'),
  ('school_officer', 'school.curriculum.manage'),
  ('school_officer', 'school.intakes.manage'),
  ('school_officer', 'school.schedule.manage'),
  ('school_officer', 'school.materials.manage'),
  ('school_officer', 'school.assignments.manage'),
  ('school_officer', 'school.applications.view'),
  ('school_officer', 'school.applications.decide'),
  ('school_officer', 'school.students.view'),
  ('school_officer', 'school.students.manage'),
  ('school_officer', 'school.grading.manage'),
  ('school_officer', 'school.results.manage'),
  ('school_officer', 'school.awards.manage'),
  ('school_officer', 'school.fees.manage'),
  ('school_facilitator', 'system.dashboard.view'),
  ('school_facilitator', 'school.view'),
  ('school_facilitator', 'school.curriculum.manage'),
  ('school_facilitator', 'school.intakes.manage'),
  ('school_facilitator', 'school.schedule.manage'),
  ('school_facilitator', 'school.materials.manage'),
  ('school_facilitator', 'school.assignments.manage'),
  ('school_facilitator', 'school.applications.view'),
  ('school_facilitator', 'school.students.view'),
  ('school_facilitator', 'school.grading.manage'),
  ('school_facilitator', 'school.results.manage'),
  ('finance_officer', 'system.dashboard.view'),
  ('finance_officer', 'members.view'),
  ('finance_officer', 'giving.view'),
  ('finance_officer', 'giving.record'),
  ('finance_officer', 'giving.manage'),
  ('finance_officer', 'donations.view'),
  ('finance_officer', 'donations.manage'),
  ('finance_officer', 'payments.view'),
  ('finance_officer', 'payments.manage'),
  ('finance_officer', 'finance.export'),
  ('department_leader', 'system.dashboard.view'),
  ('department_leader', 'members.view'),
  ('department_leader', 'members.edit'),
  ('department_leader', 'members.notes.manage'),
  ('department_leader', 'events.view'),
  ('department_leader', 'events.create'),
  ('department_leader', 'events.edit'),
  ('department_leader', 'announcements.view'),
  ('department_leader', 'healing.view'),
  ('department_leader', 'school.view'),
  ('auditor', 'system.dashboard.view'),
  ('auditor', 'hero.view'),
  ('auditor', 'posts.view'),
  ('auditor', 'events.view'),
  ('auditor', 'programmes.view'),
  ('auditor', 'media.view'),
  ('auditor', 'sermons.view'),
  ('auditor', 'announcements.view'),
  ('auditor', 'devotions.view'),
  ('auditor', 'power_hours.view'),
  ('auditor', 'leaders.view'),
  ('auditor', 'site.view'),
  ('auditor', 'members.view'),
  ('auditor', 'healing.view'),
  ('auditor', 'enquiries.view'),
  ('auditor', 'mail.view'),
  ('auditor', 'giving.view'),
  ('auditor', 'donations.view'),
  ('auditor', 'payments.view'),
  ('auditor', 'school.view'),
  ('auditor', 'school.applications.view'),
  ('auditor', 'school.students.view'),
  ('auditor', 'users.audit.view'),
  ('auditor', 'finance.export'),
  ('admin', 'system.dashboard.view'),
  ('admin', 'hero.view'),
  ('admin', 'posts.view'),
  ('admin', 'events.view'),
  ('admin', 'programmes.view'),
  ('admin', 'media.view'),
  ('admin', 'sermons.view'),
  ('admin', 'announcements.view'),
  ('admin', 'devotions.view'),
  ('admin', 'power_hours.view'),
  ('admin', 'leaders.view'),
  ('admin', 'hero.manage'),
  ('admin', 'posts.create'),
  ('admin', 'posts.edit'),
  ('admin', 'posts.publish'),
  ('admin', 'posts.delete'),
  ('admin', 'events.create'),
  ('admin', 'events.edit'),
  ('admin', 'events.delete'),
  ('admin', 'programmes.manage'),
  ('admin', 'media.upload'),
  ('admin', 'media.edit'),
  ('admin', 'media.delete'),
  ('admin', 'sermons.manage'),
  ('admin', 'announcements.manage'),
  ('admin', 'devotions.manage'),
  ('admin', 'power_hours.manage'),
  ('admin', 'site.view'),
  ('admin', 'site.identity.manage'),
  ('admin', 'site.appearance.manage'),
  ('admin', 'site.navigation.manage'),
  ('admin', 'site.pages.manage'),
  ('admin', 'members.view'),
  ('admin', 'members.edit'),
  ('admin', 'members.notes.manage'),
  ('admin', 'healing.view'),
  ('admin', 'healing.manage'),
  ('admin', 'prayer_points.manage'),
  ('admin', 'enquiries.view'),
  ('admin', 'enquiries.assign'),
  ('admin', 'enquiries.resolve'),
  ('admin', 'enquiries.delete'),
  ('admin', 'mail.view'),
  ('admin', 'mail.send'),
  ('admin', 'mail.manage'),
  ('admin', 'giving.view'),
  ('admin', 'giving.record'),
  ('admin', 'giving.manage'),
  ('admin', 'donations.view'),
  ('admin', 'donations.manage'),
  ('admin', 'payments.view'),
  ('admin', 'payments.manage'),
  ('admin', 'finance.export'),
  ('admin', 'school.view'),
  ('admin', 'school.curriculum.manage'),
  ('admin', 'school.intakes.manage'),
  ('admin', 'school.schedule.manage'),
  ('admin', 'school.materials.manage'),
  ('admin', 'school.assignments.manage'),
  ('admin', 'school.applications.view'),
  ('admin', 'school.applications.decide'),
  ('admin', 'school.students.view'),
  ('admin', 'school.students.manage'),
  ('admin', 'school.grading.manage'),
  ('admin', 'school.results.manage'),
  ('admin', 'school.awards.manage'),
  ('admin', 'school.fees.manage'),
  ('super_admin', 'system.dashboard.view'),
  ('super_admin', 'users.view'),
  ('super_admin', 'users.create'),
  ('super_admin', 'users.edit'),
  ('super_admin', 'users.activate'),
  ('super_admin', 'users.suspend'),
  ('super_admin', 'users.delete'),
  ('super_admin', 'users.roles.assign'),
  ('super_admin', 'users.delegate'),
  ('super_admin', 'users.password.reset'),
  ('super_admin', 'users.permissions.manage'),
  ('super_admin', 'users.status.manage'),
  ('super_admin', 'users.kyc.manage'),
  ('super_admin', 'users.audit.view'),
  ('super_admin', 'security.settings.manage'),
  ('super_admin', 'access.review.manage'),
  ('super_admin', 'hero.view'),
  ('super_admin', 'hero.manage'),
  ('super_admin', 'posts.view'),
  ('super_admin', 'posts.create'),
  ('super_admin', 'posts.edit'),
  ('super_admin', 'posts.publish'),
  ('super_admin', 'posts.delete'),
  ('super_admin', 'events.view'),
  ('super_admin', 'events.create'),
  ('super_admin', 'events.edit'),
  ('super_admin', 'events.delete'),
  ('super_admin', 'programmes.view'),
  ('super_admin', 'programmes.manage'),
  ('super_admin', 'media.view'),
  ('super_admin', 'media.upload'),
  ('super_admin', 'media.edit'),
  ('super_admin', 'media.delete'),
  ('super_admin', 'sermons.view'),
  ('super_admin', 'sermons.manage'),
  ('super_admin', 'announcements.view'),
  ('super_admin', 'announcements.manage'),
  ('super_admin', 'devotions.view'),
  ('super_admin', 'devotions.manage'),
  ('super_admin', 'power_hours.view'),
  ('super_admin', 'power_hours.manage'),
  ('super_admin', 'leaders.view'),
  ('super_admin', 'leaders.manage'),
  ('super_admin', 'site.view'),
  ('super_admin', 'site.identity.manage'),
  ('super_admin', 'site.appearance.manage'),
  ('super_admin', 'site.navigation.manage'),
  ('super_admin', 'site.pages.manage'),
  ('super_admin', 'members.view'),
  ('super_admin', 'members.edit'),
  ('super_admin', 'members.notes.manage'),
  ('super_admin', 'healing.view'),
  ('super_admin', 'healing.manage'),
  ('super_admin', 'prayer_points.manage'),
  ('super_admin', 'enquiries.view'),
  ('super_admin', 'enquiries.assign'),
  ('super_admin', 'enquiries.resolve'),
  ('super_admin', 'enquiries.delete'),
  ('super_admin', 'mail.view'),
  ('super_admin', 'mail.send'),
  ('super_admin', 'mail.manage'),
  ('super_admin', 'giving.view'),
  ('super_admin', 'giving.record'),
  ('super_admin', 'giving.manage'),
  ('super_admin', 'donations.view'),
  ('super_admin', 'donations.manage'),
  ('super_admin', 'payments.view'),
  ('super_admin', 'payments.manage'),
  ('super_admin', 'finance.export'),
  ('super_admin', 'school.view'),
  ('super_admin', 'school.curriculum.manage'),
  ('super_admin', 'school.intakes.manage'),
  ('super_admin', 'school.schedule.manage'),
  ('super_admin', 'school.materials.manage'),
  ('super_admin', 'school.assignments.manage'),
  ('super_admin', 'school.applications.view'),
  ('super_admin', 'school.applications.decide'),
  ('super_admin', 'school.students.view'),
  ('super_admin', 'school.students.manage'),
  ('super_admin', 'school.grading.manage'),
  ('super_admin', 'school.results.manage'),
  ('super_admin', 'school.awards.manage'),
  ('super_admin', 'school.fees.manage')
    ) expected(role, permission)
    where expected.role = rp.role and expected.permission = rp.permission
  );

-- Ask PostgREST to pick up the new tables and columns immediately.
notify pgrst, 'reload schema';
