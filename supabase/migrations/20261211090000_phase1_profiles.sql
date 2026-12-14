-- Phase 1: profiles, roles, and row-level security
--
-- Apply this migration with the Supabase CLI (`supabase db push`) or by
-- pasting it into the Supabase SQL editor for the project.
--
-- The application never creates auth users and never manages roles from the
-- browser. The owner provisions accounts and profile rows manually.

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null,
  role text not null default 'operator',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_full_name_length
    check (char_length(btrim(full_name)) between 2 and 120),
  constraint profiles_role_allowed
    check (role in ('admin', 'operator'))
);

comment on table public.profiles is
  'Application profile and role for each Supabase Auth user.';
comment on column public.profiles.role is
  'Exactly one of admin or operator. Never supplied by the browser.';
comment on column public.profiles.is_active is
  'Inactive accounts are denied access even with valid credentials.';

create index if not exists profiles_active_role_idx
  on public.profiles (role)
  where is_active;

-- Keep updated_at trustworthy without relying on application code.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row
  execute function public.set_updated_at();

-- Admin check used by RLS policies. SECURITY DEFINER avoids a recursive
-- policy on public.profiles. The empty search_path forces qualified names.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role = 'admin'
      and is_active
  );
$$;

revoke all on function public.set_updated_at() from public;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

alter table public.profiles enable row level security;

-- Supabase grants broad privileges to anon/authenticated by default. Replace
-- them with the minimum this phase needs: read-only access through RLS.
revoke all on table public.profiles from anon;
revoke all on table public.profiles from authenticated;
grant select on table public.profiles to authenticated;

drop policy if exists profiles_select_own on public.profiles;
create policy profiles_select_own
  on public.profiles
  for select
  to authenticated
  using (id = (select auth.uid()));

drop policy if exists profiles_select_admin on public.profiles;
create policy profiles_select_admin
  on public.profiles
  for select
  to authenticated
  using (public.is_admin());

-- Deliberately no INSERT, UPDATE, or DELETE policy or grant.
-- Profiles are created and changed only by the owner in Supabase (SQL editor
-- or dashboard), never from the application or the browser.
