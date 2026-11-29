create table if not exists public.profiles (
  id text primary key,
  auth_user_id uuid not null unique references auth.users(id) on update cascade on delete cascade,
  email text not null unique,
  name text not null,
  name_ar text not null default '',
  role text not null default 'employee' check (role in ('admin', 'employee')),
  phone text not null default '',
  hire_date date,
  petty_cash_limit numeric not null default 0,
  is_active boolean not null default true,
  can_edit_transactions boolean not null default false,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.projects (
  id text primary key,
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.petty_cash_allocations (
  id text primary key,
  employee_id text not null references public.profiles(id) on update cascade on delete cascade,
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.receipts (
  id text primary key,
  employee_id text not null references public.profiles(id) on update cascade on delete cascade,
  project_id text references public.projects(id) on update cascade on delete set null,
  attachment_path text,
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.account_change_requests (
  id text primary key,
  employee_id text not null references public.profiles(id) on update cascade on delete cascade,
  change_type text not null check (change_type in ('email', 'password')),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.profiles
  drop constraint if exists profiles_auth_user_id_fkey;
alter table public.profiles
  add constraint profiles_auth_user_id_fkey
  foreign key (auth_user_id) references auth.users(id) on update cascade on delete cascade;
alter table public.petty_cash_allocations
  drop constraint if exists petty_cash_allocations_employee_id_fkey;
alter table public.petty_cash_allocations
  add constraint petty_cash_allocations_employee_id_fkey
  foreign key (employee_id) references public.profiles(id) on update cascade on delete cascade;
alter table public.receipts
  drop constraint if exists receipts_employee_id_fkey;
alter table public.receipts
  add constraint receipts_employee_id_fkey
  foreign key (employee_id) references public.profiles(id) on update cascade on delete cascade;
alter table public.receipts
  drop constraint if exists receipts_project_id_fkey;
alter table public.receipts
  add constraint receipts_project_id_fkey
  foreign key (project_id) references public.projects(id) on update cascade on delete set null;
alter table public.account_change_requests
  drop constraint if exists account_change_requests_employee_id_fkey;
alter table public.account_change_requests
  add constraint account_change_requests_employee_id_fkey
  foreign key (employee_id) references public.profiles(id) on update cascade on delete cascade;

create index if not exists petty_cash_allocations_employee_id_idx
  on public.petty_cash_allocations(employee_id);
create index if not exists receipts_employee_id_idx on public.receipts(employee_id);
create index if not exists receipts_project_id_idx on public.receipts(project_id);
create index if not exists account_change_requests_employee_id_idx
  on public.account_change_requests(employee_id);

create or replace function public.is_system_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles p
    where p.auth_user_id = auth.uid()
      and p.role = 'admin'
      and p.is_active
  );
$$;

create or replace function public.can_edit_transaction_history()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles p
    where p.auth_user_id = auth.uid()
      and p.is_active
      and (p.role = 'admin' or p.can_edit_transactions)
  );
$$;

create or replace function public.current_profile_id()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select p.id from public.profiles p where p.auth_user_id = auth.uid() and p.is_active limit 1;
$$;

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (
    id, auth_user_id, email, name, name_ar, role, payload
  ) values (
    new.id::text,
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'name', ''),
    coalesce(new.raw_user_meta_data ->> 'name_ar', ''),
    'employee',
    jsonb_build_object(
      'id', new.id::text,
      'userId', new.id::text,
      'email', coalesce(new.email, ''),
      'name', coalesce(new.raw_user_meta_data ->> 'name', ''),
      'nameAr', coalesce(new.raw_user_meta_data ->> 'name_ar', ''),
      'role', 'EMPLOYEE',
      'phone', '',
      'hireDate', current_date,
      'pettyCashLimit', 0,
      'isActive', true,
      'canEditTransactions', false
    )
  )
  on conflict (auth_user_id) do nothing;
  return new;
end;
$$;

create or replace function public.sync_current_profile_auth_id()
returns jsonb
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  current_user_id uuid := auth.uid();
  current_email text;
  email_confirmed boolean;
  metadata jsonb;
  current_profile public.profiles%rowtype;
begin
  if current_user_id is null then
    raise exception 'An authenticated user is required.';
  end if;

  select u.email, u.email_confirmed_at is not null, u.raw_user_meta_data
    into current_email, email_confirmed, metadata
    from auth.users u
    where u.id = current_user_id;

  select p.* into current_profile
    from public.profiles p
    where p.auth_user_id = current_user_id
    for update;

  if not found then
    select p.* into current_profile
      from public.profiles p
      where p.id = current_user_id::text
         or (
           email_confirmed
           and lower(p.email) = lower(current_email)
           and not exists (
             select 1
             from auth.users other_user
             where other_user.id = p.auth_user_id
               and other_user.id <> current_user_id
               and other_user.email = p.email
           )
         )
      order by (p.id = current_user_id::text) desc
      limit 1
      for update;
  end if;

  if found then
    update public.profiles
      set id = current_user_id::text,
          auth_user_id = current_user_id,
          email = coalesce(current_email, email),
          name = coalesce(nullif(name, ''), metadata ->> 'name', ''),
          name_ar = coalesce(nullif(name_ar, ''), metadata ->> 'name_ar', ''),
          updated_at = now()
      where id = current_profile.id
      returning * into current_profile;
  else
    insert into public.profiles (
      id, auth_user_id, email, name, name_ar, role, payload
    ) values (
      current_user_id::text,
      current_user_id,
      coalesce(current_email, ''),
      coalesce(metadata ->> 'name', ''),
      coalesce(metadata ->> 'name_ar', ''),
      'employee',
      jsonb_build_object(
        'id', current_user_id::text,
        'userId', current_user_id::text,
        'email', coalesce(current_email, ''),
        'name', coalesce(metadata ->> 'name', ''),
        'nameAr', coalesce(metadata ->> 'name_ar', ''),
        'role', 'EMPLOYEE',
        'phone', '',
        'hireDate', current_date,
        'pettyCashLimit', 0,
        'isActive', true,
        'canEditTransactions', false
      )
    )
    returning * into current_profile;
  end if;

  return jsonb_build_object(
    'id', current_profile.id,
    'auth_user_id', current_profile.auth_user_id,
    'email', current_profile.email,
    'role', current_profile.role,
    'is_active', current_profile.is_active,
    'can_edit_transactions', current_profile.can_edit_transactions
  );
end;
$$;

create or replace function public.sync_profile_auth_email()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.email is distinct from old.email then
    update public.profiles
      set email = new.email, updated_at = now()
      where auth_user_id = new.id;
  end if;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_profile on auth.users;
create trigger on_auth_user_created_profile
  after insert on auth.users
  for each row execute procedure public.handle_new_auth_user();
drop trigger if exists on_auth_user_email_updated on auth.users;
create trigger on_auth_user_email_updated
  after update of email on auth.users
  for each row execute procedure public.sync_profile_auth_email();

revoke all on function public.sync_current_profile_auth_id() from public, anon;
grant execute on function public.sync_current_profile_auth_id() to authenticated;

alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.petty_cash_allocations enable row level security;
alter table public.receipts enable row level security;
alter table public.account_change_requests enable row level security;

grant usage on schema public to authenticated;
grant select, insert, update, delete
  on public.profiles,
     public.projects,
     public.petty_cash_allocations,
     public.receipts,
     public.account_change_requests
  to authenticated;

drop policy if exists profiles_read_self_or_admin on public.profiles;
create policy profiles_read_self_or_admin on public.profiles
  for select to authenticated
  using (auth_user_id = auth.uid() or public.is_system_admin());
drop policy if exists profiles_admin_write on public.profiles;
create policy profiles_admin_write on public.profiles
  for all to authenticated
  using (public.is_system_admin())
  with check (public.is_system_admin());

drop policy if exists projects_authenticated_read on public.projects;
create policy projects_authenticated_read on public.projects
  for select to authenticated using (true);
drop policy if exists projects_admin_write on public.projects;
create policy projects_admin_write on public.projects
  for all to authenticated
  using (public.is_system_admin())
  with check (public.is_system_admin());

drop policy if exists allocations_read_authorized on public.petty_cash_allocations;
create policy allocations_read_authorized on public.petty_cash_allocations
  for select to authenticated
  using (
    employee_id = public.current_profile_id()
    or public.can_edit_transaction_history()
  );
drop policy if exists allocations_insert_self_or_admin on public.petty_cash_allocations;
create policy allocations_insert_self_or_admin on public.petty_cash_allocations
  for insert to authenticated
  with check (
    employee_id = public.current_profile_id()
    or public.is_system_admin()
  );
drop policy if exists allocations_edit_authorized on public.petty_cash_allocations;
create policy allocations_edit_authorized on public.petty_cash_allocations
  for update to authenticated
  using (public.can_edit_transaction_history())
  with check (public.can_edit_transaction_history());
drop policy if exists allocations_delete_authorized on public.petty_cash_allocations;
create policy allocations_delete_authorized on public.petty_cash_allocations
  for delete to authenticated
  using (public.can_edit_transaction_history());

drop policy if exists receipts_read_authorized on public.receipts;
create policy receipts_read_authorized on public.receipts
  for select to authenticated
  using (
    employee_id = public.current_profile_id()
    or public.can_edit_transaction_history()
  );
drop policy if exists receipts_insert_self on public.receipts;
create policy receipts_insert_self on public.receipts
  for insert to authenticated
  with check (employee_id = public.current_profile_id());
drop policy if exists receipts_edit_authorized on public.receipts;
create policy receipts_edit_authorized on public.receipts
  for update to authenticated
  using (public.can_edit_transaction_history())
  with check (public.can_edit_transaction_history());
drop policy if exists receipts_delete_authorized on public.receipts;
create policy receipts_delete_authorized on public.receipts
  for delete to authenticated
  using (public.can_edit_transaction_history());

drop policy if exists account_requests_read_self_or_admin on public.account_change_requests;
create policy account_requests_read_self_or_admin on public.account_change_requests
  for select to authenticated
  using (
    employee_id = public.current_profile_id()
    or public.is_system_admin()
  );
drop policy if exists account_requests_insert_self on public.account_change_requests;
create policy account_requests_insert_self on public.account_change_requests
  for insert to authenticated
  with check (
    employee_id = public.current_profile_id()
    and status = 'pending'
    and payload ->> 'status' = 'pending'
  );
drop policy if exists account_requests_admin_update on public.account_change_requests;
create policy account_requests_admin_update on public.account_change_requests
  for update to authenticated
  using (public.is_system_admin())
  with check (public.is_system_admin());

insert into storage.buckets (id, name, public)
values ('receipts', 'receipts', true)
on conflict (id) do update set public = true;

drop policy if exists receipts_public_read on storage.objects;
create policy receipts_public_read on storage.objects
  for select to public using (bucket_id = 'receipts');
drop policy if exists receipts_owner_upload on storage.objects;
create policy receipts_owner_upload on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'receipts'
    and (
      (storage.foldername(name))[1] = public.current_profile_id()
      or public.can_edit_transaction_history()
    )
  );
drop policy if exists receipts_owner_update on storage.objects;
create policy receipts_owner_update on storage.objects
  for update to authenticated
  using (
    bucket_id = 'receipts'
    and (
      (storage.foldername(name))[1] = public.current_profile_id()
      or public.can_edit_transaction_history()
    )
  )
  with check (
    bucket_id = 'receipts'
    and (
      (storage.foldername(name))[1] = public.current_profile_id()
      or public.can_edit_transaction_history()
    )
  );
drop policy if exists receipts_owner_delete on storage.objects;
create policy receipts_owner_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'receipts'
    and (
      (storage.foldername(name))[1] = public.current_profile_id()
      or public.can_edit_transaction_history()
    )
  );
