-- v4 — super admin: rank above admin, single, undeletable.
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

-- The super admin profile can never be deleted or demoted, and only
-- one may ever exist. To transfer it deliberately, drop the
-- protect_super_admin trigger first, then recreate it.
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
  if new.role = 'super_admin'
     and (old.role is null or old.role <> 'super_admin')
     and exists (select 1 from public.profiles
                 where role = 'super_admin' and id <> new.id) then
    raise exception 'Only one super admin may exist';
  end if;
  return new;
end;
$$;

drop trigger if exists protect_super_admin on public.profiles;
create trigger protect_super_admin
  before delete or update on public.profiles
  for each row execute function private.protect_super_admin();
