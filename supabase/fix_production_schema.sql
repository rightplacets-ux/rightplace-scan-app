begin;

create table if not exists public.profiles (
  id text primary key,
  auth_user_id uuid,
  email text not null default '',
  name text not null default '',
  name_ar text not null default '',
  role text not null default 'employee',
  phone text not null default '',
  hire_date date,
  petty_cash_limit numeric not null default 0,
  is_active boolean not null default true,
  can_edit_transactions boolean not null default false,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles
  add column if not exists id text,
  add column if not exists auth_user_id uuid,
  add column if not exists email text not null default '',
  add column if not exists name text not null default '',
  add column if not exists name_ar text not null default '',
  add column if not exists role text not null default 'employee',
  add column if not exists phone text not null default '',
  add column if not exists hire_date date,
  add column if not exists petty_cash_limit numeric not null default 0,
  add column if not exists is_active boolean not null default true,
  add column if not exists can_edit_transactions boolean not null default false,
  add column if not exists payload jsonb not null default '{}'::jsonb,
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();

create table if not exists public.projects (
  id text primary key,
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.projects
  add column if not exists id text,
  add column if not exists payload jsonb not null default '{}'::jsonb,
  add column if not exists updated_at timestamptz not null default now();

create table if not exists public.petty_cash_allocations (
  id text primary key,
  employee_id text not null,
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.petty_cash_allocations
  add column if not exists id text,
  add column if not exists employee_id text,
  add column if not exists payload jsonb not null default '{}'::jsonb,
  add column if not exists updated_at timestamptz not null default now();

create table if not exists public.receipts (
  id text primary key,
  user_id text,
  user_name text not null default '',
  vendor text not null default '',
  amount numeric not null default 0,
  vat_amount numeric not null default 0,
  currency text not null default 'AED',
  category text not null default 'other',
  project_name text,
  receipt_date date not null default current_date,
  image_url text,
  status text not null default 'pending',
  notes text,
  created_at timestamptz not null default now()
);

alter table public.receipts
  add column if not exists id text,
  add column if not exists user_id text,
  add column if not exists user_name text not null default '',
  add column if not exists vendor text not null default '',
  add column if not exists amount numeric not null default 0,
  add column if not exists vat_amount numeric not null default 0,
  add column if not exists currency text not null default 'AED',
  add column if not exists category text not null default 'other',
  add column if not exists project_name text,
  add column if not exists receipt_date date not null default current_date,
  add column if not exists image_url text,
  add column if not exists status text not null default 'pending',
  add column if not exists notes text,
  add column if not exists created_at timestamptz not null default now();

create table if not exists public.petty_cash (
  id text primary key,
  receipt_id text,
  user_id text,
  user_name text not null default '',
  vendor text not null default '',
  amount numeric not null default 0,
  vat_amount numeric not null default 0,
  currency text not null default 'AED',
  category text not null default 'other',
  project_name text,
  receipt_date date not null default current_date,
  image_url text,
  status text not null default 'pending',
  notes text,
  type text not null default 'expense',
  description text not null default '',
  created_at timestamptz not null default now()
);

alter table public.petty_cash
  add column if not exists id text,
  add column if not exists receipt_id text,
  add column if not exists user_id text,
  add column if not exists user_name text not null default '',
  add column if not exists vendor text not null default '',
  add column if not exists amount numeric not null default 0,
  add column if not exists vat_amount numeric not null default 0,
  add column if not exists currency text not null default 'AED',
  add column if not exists category text not null default 'other',
  add column if not exists project_name text,
  add column if not exists receipt_date date not null default current_date,
  add column if not exists image_url text,
  add column if not exists status text not null default 'pending',
  add column if not exists notes text,
  add column if not exists type text not null default 'expense',
  add column if not exists description text not null default '',
  add column if not exists created_at timestamptz not null default now();

do $$
declare
  old_constraint record;
begin
  for old_constraint in
    select conrelid::regclass as relation_name, conname
    from pg_constraint
    where contype = 'f'
      and conrelid in (
        'public.projects'::regclass,
        'public.petty_cash_allocations'::regclass,
        'public.receipts'::regclass,
        'public.petty_cash'::regclass
      )
  loop
    execute format('alter table %s drop constraint %I',
      old_constraint.relation_name, old_constraint.conname);
  end loop;
end;
$$;

do $$
declare
  target_table_name text;
  target_column_name text;
  column_type text;
begin
  for target_table_name, target_column_name in
    select * from (values
      ('projects', 'id'),
      ('petty_cash_allocations', 'id'),
      ('receipts', 'id'),
      ('petty_cash', 'id'),
      ('petty_cash', 'receipt_id')
    ) as app_columns(target_table, target_column)
  loop
    select data_type into column_type
    from information_schema.columns c
    where c.table_schema = 'public'
      and c.table_name = target_table_name
      and c.column_name = target_column_name;

    if column_type is not null and column_type <> 'text' then
      execute format(
        'alter table public.%I alter column %I type text using %I::text',
        target_table_name, target_column_name, target_column_name
      );
    end if;
  end loop;
end;
$$;

do $$
declare
  profile_id_type text;
begin
  select data_type into profile_id_type
  from information_schema.columns
  where table_schema = 'public' and table_name = 'profiles' and column_name = 'id';
  if profile_id_type = 'uuid' then
    update public.profiles set id = gen_random_uuid() where id is null;
  else
    update public.profiles set id = gen_random_uuid()::text where id is null;
  end if;
  update public.projects set id = gen_random_uuid()::text where id is null;
  update public.petty_cash_allocations set id = gen_random_uuid()::text where id is null;
  update public.receipts set id = gen_random_uuid()::text where id is null;
  update public.petty_cash set id = gen_random_uuid()::text where id is null;
end;
$$;

alter table public.profiles alter column id set not null;
alter table public.projects alter column id set not null;
alter table public.petty_cash_allocations alter column id set not null;
alter table public.receipts alter column id set not null;
alter table public.petty_cash alter column id set not null;

do $$
declare
  user_id_type text;
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'receipts' and column_name = 'employee_id'
  ) then
    select data_type into user_id_type
    from information_schema.columns
    where table_schema = 'public' and table_name = 'receipts' and column_name = 'user_id';
    if user_id_type = 'uuid' then
      execute $sql$
        update public.receipts
        set user_id = employee_id::text::uuid
        where user_id is null and employee_id is not null
      $sql$;
    else
      execute $sql$
        update public.receipts
        set user_id = employee_id::text
        where user_id is null and employee_id is not null
      $sql$;
    end if;
    alter table public.receipts alter column employee_id drop not null;
  end if;

  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'receipts' and column_name = 'payload'
  ) then
    update public.receipts
    set user_name = coalesce(nullif(user_name, ''), payload ->> 'employeeName', ''),
        vendor = coalesce(nullif(vendor, ''), payload ->> 'vendorName', ''),
        amount = case
          when amount = 0 and coalesce(payload ->> 'totalAmount', '') ~ '^[0-9]+(\.[0-9]+)?$'
            then (payload ->> 'totalAmount')::numeric
          else amount
        end,
        vat_amount = case
          when vat_amount = 0 and coalesce(payload ->> 'vatAmount', '') ~ '^[0-9]+(\.[0-9]+)?$'
            then (payload ->> 'vatAmount')::numeric
          else vat_amount
        end,
        currency = coalesce(nullif(currency, 'AED'), payload ->> 'currency', 'AED'),
        category = coalesce(nullif(category, 'other'), payload ->> 'category', 'other'),
        project_name = coalesce(project_name, payload ->> 'projectName'),
        receipt_date = case
          when coalesce(payload ->> 'receiptDate', '') ~ '^\d{4}-\d{2}-\d{2}$'
            then (payload ->> 'receiptDate')::date
          else receipt_date
        end,
        status = coalesce(nullif(status, 'pending'), payload ->> 'status', 'pending'),
        image_url = coalesce(
          image_url,
          case when coalesce(payload ->> 'imageUrl', '') not like 'data:%'
            then payload ->> 'imageUrl' else null end
        ),
        notes = coalesce(notes, payload ->> 'notes');
  end if;

  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'petty_cash' and column_name = 'employee_id'
  ) then
    select data_type into user_id_type
    from information_schema.columns
    where table_schema = 'public' and table_name = 'petty_cash' and column_name = 'user_id';
    if user_id_type = 'uuid' then
      execute $sql$
        update public.petty_cash
        set user_id = employee_id::text::uuid
        where user_id is null and employee_id is not null
      $sql$;
    else
      execute $sql$
        update public.petty_cash
        set user_id = employee_id::text
        where user_id is null and employee_id is not null
      $sql$;
    end if;
    alter table public.petty_cash alter column employee_id drop not null;
  end if;

  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'petty_cash' and column_name = 'payload'
  ) then
    update public.petty_cash
    set receipt_id = coalesce(receipt_id, payload ->> 'receiptId'),
        user_name = coalesce(nullif(user_name, ''), payload ->> 'employeeName', ''),
        vendor = coalesce(nullif(vendor, ''), payload ->> 'vendorName', ''),
        amount = case
          when amount = 0 and coalesce(payload ->> 'amount', '') ~ '^[0-9]+(\.[0-9]+)?$'
            then (payload ->> 'amount')::numeric
          else amount
        end,
        vat_amount = case
          when vat_amount = 0 and coalesce(payload ->> 'vatAmount', '') ~ '^[0-9]+(\.[0-9]+)?$'
            then (payload ->> 'vatAmount')::numeric
          else vat_amount
        end,
        currency = coalesce(nullif(currency, 'AED'), payload ->> 'currency', 'AED'),
        category = coalesce(nullif(category, 'other'), payload ->> 'category', 'other'),
        project_name = coalesce(project_name, payload ->> 'projectName'),
        image_url = coalesce(image_url, payload ->> 'imageUrl'),
        notes = coalesce(notes, payload ->> 'notes');
  end if;
end;
$$;

do $$
declare
  relation_name text;
  constraint_name text;
  left_type oid;
  right_type oid;
begin
  for relation_name, constraint_name in
    select * from (values
      ('profiles', 'profiles_auth_user_id_fix_fkey'),
      ('petty_cash_allocations', 'petty_cash_allocations_employee_profile_fix_fkey'),
      ('receipts', 'receipts_user_profile_fix_fkey'),
      ('petty_cash', 'petty_cash_user_profile_fix_fkey'),
      ('petty_cash', 'petty_cash_receipt_fix_fkey')
    ) as fks(table_name, constraint_name)
  loop
    if relation_name = 'profiles' then
      select a.atttypid into left_type
      from pg_attribute a
      where a.attrelid = 'public.profiles'::regclass and a.attname = 'auth_user_id'
        and not a.attisdropped;
      select a.atttypid into right_type
      from pg_attribute a
      where a.attrelid = 'auth.users'::regclass and a.attname = 'id'
        and not a.attisdropped;
      if left_type = right_type and not exists (
        select 1 from pg_constraint where conname = constraint_name
          and conrelid = 'public.profiles'::regclass
      ) then
        alter table public.profiles
          add constraint profiles_auth_user_id_fix_fkey
          foreign key (auth_user_id) references auth.users(id)
          on update cascade on delete cascade not valid;
      end if;
    elsif relation_name = 'petty_cash_allocations' then
      select a.atttypid into left_type
      from pg_attribute a
      where a.attrelid = 'public.petty_cash_allocations'::regclass
        and a.attname = 'employee_id' and not a.attisdropped;
      select a.atttypid into right_type
      from pg_attribute a
      where a.attrelid = 'public.profiles'::regclass and a.attname = 'id'
        and not a.attisdropped;
      if left_type = right_type and not exists (
        select 1 from pg_constraint where conname = constraint_name
          and conrelid = 'public.petty_cash_allocations'::regclass
      ) then
        alter table public.petty_cash_allocations
          add constraint petty_cash_allocations_employee_profile_fix_fkey
          foreign key (employee_id) references public.profiles(id)
          on update cascade on delete cascade not valid;
      end if;
    elsif relation_name = 'receipts' then
      select a.atttypid into left_type
      from pg_attribute a
      where a.attrelid = 'public.receipts'::regclass
        and a.attname = 'user_id' and not a.attisdropped;
      select a.atttypid into right_type
      from pg_attribute a
      where a.attrelid = 'public.profiles'::regclass and a.attname = 'id'
        and not a.attisdropped;
      if left_type = right_type and not exists (
        select 1 from pg_constraint where conname = constraint_name
          and conrelid = 'public.receipts'::regclass
      ) then
        alter table public.receipts
          add constraint receipts_user_profile_fix_fkey
          foreign key (user_id) references public.profiles(id)
          on update cascade on delete cascade not valid;
      end if;
    elsif relation_name = 'petty_cash' and constraint_name = 'petty_cash_user_profile_fix_fkey' then
      select a.atttypid into left_type
      from pg_attribute a
      where a.attrelid = 'public.petty_cash'::regclass
        and a.attname = 'user_id' and not a.attisdropped;
      select a.atttypid into right_type
      from pg_attribute a
      where a.attrelid = 'public.profiles'::regclass and a.attname = 'id'
        and not a.attisdropped;
      if left_type = right_type and not exists (
        select 1 from pg_constraint where conname = constraint_name
          and conrelid = 'public.petty_cash'::regclass
      ) then
        alter table public.petty_cash
          add constraint petty_cash_user_profile_fix_fkey
          foreign key (user_id) references public.profiles(id)
          on update cascade on delete cascade not valid;
      end if;
    else
      select a.atttypid into left_type
      from pg_attribute a
      where a.attrelid = 'public.petty_cash'::regclass
        and a.attname = 'receipt_id' and not a.attisdropped;
      select a.atttypid into right_type
      from pg_attribute a
      where a.attrelid = 'public.receipts'::regclass and a.attname = 'id'
        and not a.attisdropped;
      if left_type = right_type and not exists (
        select 1 from pg_constraint where conname = constraint_name
          and conrelid = 'public.petty_cash'::regclass
      ) then
        alter table public.petty_cash
          add constraint petty_cash_receipt_fix_fkey
          foreign key (receipt_id) references public.receipts(id)
          on update cascade on delete cascade not valid;
      end if;
    end if;
  end loop;
end;
$$;

alter table public.receipts alter column id set default gen_random_uuid()::text;
alter table public.petty_cash alter column id set default gen_random_uuid()::text;
alter table public.projects alter column id set default gen_random_uuid()::text;
alter table public.petty_cash_allocations alter column id set default gen_random_uuid()::text;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.profiles'::regclass and contype = 'p'
  ) then
    alter table public.profiles add constraint profiles_pkey primary key (id);
  end if;
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.projects'::regclass and contype = 'p'
  ) then
    alter table public.projects add constraint projects_pkey primary key (id);
  end if;
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.petty_cash_allocations'::regclass and contype = 'p'
  ) then
    alter table public.petty_cash_allocations
      add constraint petty_cash_allocations_pkey primary key (id);
  end if;
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.receipts'::regclass and contype = 'p'
  ) then
    alter table public.receipts add constraint receipts_pkey primary key (id);
  end if;
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.petty_cash'::regclass and contype = 'p'
  ) then
    alter table public.petty_cash add constraint petty_cash_pkey primary key (id);
  end if;
end;
$$;

create unique index if not exists profiles_auth_user_id_uidx
  on public.profiles(auth_user_id);
create index if not exists profiles_email_lower_idx
  on public.profiles(lower(email));
create index if not exists petty_cash_allocations_employee_id_idx
  on public.petty_cash_allocations(employee_id);
create index if not exists receipts_user_id_idx on public.receipts(user_id);
create index if not exists petty_cash_user_id_idx on public.petty_cash(user_id);
create index if not exists petty_cash_receipt_id_idx on public.petty_cash(receipt_id);

do $$
declare
  role_check record;
begin
  for role_check in
    select conname
    from pg_constraint
    where conrelid = 'public.profiles'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%role%'
  loop
    execute format('alter table public.profiles drop constraint %I', role_check.conname);
  end loop;

  update public.profiles
  set role = case when lower(role) = 'admin' then 'admin' else 'employee' end;

  alter table public.profiles
    add constraint profiles_role_fix_check
    check (role in ('admin', 'employee')) not valid;
end;
$$;

create or replace function public.is_system_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles p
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
    select 1 from public.profiles p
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
  select p.id::text from public.profiles p
  where p.auth_user_id = auth.uid() and p.is_active
  limit 1;
$$;

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  profile_id_type text;
begin
  select data_type into profile_id_type
  from information_schema.columns
  where table_schema = 'public' and table_name = 'profiles' and column_name = 'id';

  if profile_id_type = 'uuid' then
    insert into public.profiles (
      id, auth_user_id, email, name, name_ar, role
    ) values (
      new.id, new.id, coalesce(new.email, ''),
      coalesce(new.raw_user_meta_data ->> 'name', ''),
      coalesce(new.raw_user_meta_data ->> 'name_ar', ''), 'employee'
    ) on conflict (auth_user_id) do nothing;
  else
    insert into public.profiles (
      id, auth_user_id, email, name, name_ar, role
    ) values (
      new.id::text, new.id, coalesce(new.email, ''),
      coalesce(new.raw_user_meta_data ->> 'name', ''),
      coalesce(new.raw_user_meta_data ->> 'name_ar', ''), 'employee'
    ) on conflict (auth_user_id) do nothing;
  end if;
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
  metadata jsonb;
  profile_id_type text;
  profile_record public.profiles%rowtype;
begin
  if current_user_id is null then
    raise exception 'An authenticated user is required.';
  end if;

  select u.email, u.raw_user_meta_data
    into current_email, metadata
    from auth.users u where u.id = current_user_id;

  select p.* into profile_record
    from public.profiles p where p.auth_user_id = current_user_id
    for update;

  if not found then
    select p.* into profile_record
      from public.profiles p
      where lower(p.email) = lower(coalesce(current_email, ''))
        and (p.auth_user_id is null or p.auth_user_id = current_user_id)
      order by p.created_at nulls first
      limit 1
      for update;
  end if;

  if found then
    update public.profiles
      set auth_user_id = current_user_id,
          email = coalesce(current_email, email),
          name = coalesce(nullif(name, ''), metadata ->> 'name', ''),
          name_ar = coalesce(nullif(name_ar, ''), metadata ->> 'name_ar', ''),
          updated_at = now()
      where id = profile_record.id
      returning * into profile_record;
  else
    select data_type into profile_id_type
      from information_schema.columns
      where table_schema = 'public' and table_name = 'profiles' and column_name = 'id';
    if profile_id_type = 'uuid' then
      insert into public.profiles (id, auth_user_id, email, name, name_ar, role)
      values (
        current_user_id, current_user_id, coalesce(current_email, ''),
        coalesce(metadata ->> 'name', ''), coalesce(metadata ->> 'name_ar', ''), 'employee'
      ) returning * into profile_record;
    else
      insert into public.profiles (id, auth_user_id, email, name, name_ar, role)
      values (
        current_user_id::text, current_user_id, coalesce(current_email, ''),
        coalesce(metadata ->> 'name', ''), coalesce(metadata ->> 'name_ar', ''), 'employee'
      ) returning * into profile_record;
    end if;
  end if;

  return jsonb_build_object(
    'id', profile_record.id::text,
    'auth_user_id', profile_record.auth_user_id,
    'email', profile_record.email,
    'role', profile_record.role,
    'is_active', profile_record.is_active,
    'can_edit_transactions', profile_record.can_edit_transactions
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
grant execute on function public.is_system_admin() to authenticated;
grant execute on function public.can_edit_transaction_history() to authenticated;
grant execute on function public.current_profile_id() to authenticated;

create or replace function public.approve_receipt_with_expense(p_receipt_id text)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  receipt_row public.receipts%rowtype;
  expense_id text;
  project_spend numeric;
begin
  if auth.uid() is null or not public.can_edit_transaction_history() then
    raise exception 'You are not authorized to approve receipts.';
  end if;

  select * into receipt_row
  from public.receipts
  where id = p_receipt_id
  for update;
  if not found then
    raise exception 'Receipt % was not found.', p_receipt_id;
  end if;

  update public.receipts
  set status = 'approved'
  where id = p_receipt_id;

  select id into expense_id
  from public.petty_cash
  where receipt_id = p_receipt_id
  order by created_at
  limit 1
  for update;

  if expense_id is null then
    expense_id := gen_random_uuid()::text;
    insert into public.petty_cash (
      id, receipt_id, user_id, user_name, vendor, amount, vat_amount,
      currency, category, project_name, receipt_date, image_url, status,
      notes, type, description, created_at
    ) values (
      expense_id, p_receipt_id, coalesce(receipt_row.user_id, ''),
      coalesce(receipt_row.user_name, ''), coalesce(receipt_row.vendor, ''),
      coalesce(receipt_row.amount, 0), coalesce(receipt_row.vat_amount, 0),
      coalesce(receipt_row.currency, 'AED'), coalesce(receipt_row.category, 'other'),
      receipt_row.project_name, coalesce(receipt_row.receipt_date, current_date),
      receipt_row.image_url, 'approved', receipt_row.notes, 'expense',
      coalesce(receipt_row.vendor, ''), coalesce(receipt_row.created_at, now())
    );
  else
    update public.petty_cash
    set user_id = coalesce(receipt_row.user_id, ''),
        user_name = coalesce(receipt_row.user_name, ''),
        vendor = coalesce(receipt_row.vendor, ''),
        amount = coalesce(receipt_row.amount, 0),
        vat_amount = coalesce(receipt_row.vat_amount, 0),
        currency = coalesce(receipt_row.currency, 'AED'),
        category = coalesce(receipt_row.category, 'other'),
        project_name = receipt_row.project_name,
        receipt_date = coalesce(receipt_row.receipt_date, current_date),
        image_url = receipt_row.image_url,
        status = 'approved',
        notes = receipt_row.notes,
        type = 'expense',
        description = coalesce(receipt_row.vendor, '')
    where id = expense_id;
  end if;

  if receipt_row.project_name is not null then
    select coalesce(sum(amount), 0) into project_spend
    from public.receipts
    where status = 'approved'
      and project_name = receipt_row.project_name;

    update public.projects
    set payload = jsonb_set(
          coalesce(payload, '{}'::jsonb),
          '{spent}',
          to_jsonb(project_spend),
          true
        ),
        updated_at = now()
    where payload ->> 'name' = receipt_row.project_name;
  end if;

  return jsonb_build_object(
    'receipt_id', p_receipt_id,
    'petty_cash_id', expense_id,
    'project_spend', project_spend
  );
end;
$$;

revoke all on function public.approve_receipt_with_expense(text) from public, anon;
grant execute on function public.approve_receipt_with_expense(text) to authenticated;

alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.petty_cash_allocations enable row level security;
alter table public.receipts enable row level security;
alter table public.petty_cash enable row level security;

grant usage on schema public to authenticated;
grant select, insert, update, delete on
  public.profiles, public.projects, public.petty_cash_allocations,
  public.receipts, public.petty_cash to authenticated;

do $$
declare
  policy_row record;
begin
  for policy_row in
    select schemaname, tablename, policyname
    from pg_policies
    where schemaname = 'public'
      and tablename in ('profiles', 'projects', 'petty_cash_allocations', 'receipts', 'petty_cash')
  loop
    execute format('drop policy %I on %I.%I',
      policy_row.policyname, policy_row.schemaname, policy_row.tablename);
  end loop;
end;
$$;

create policy profiles_read_self_or_admin on public.profiles
  for select to authenticated
  using (auth_user_id = auth.uid() or public.is_system_admin());
create policy profiles_admin_write on public.profiles
  for all to authenticated
  using (public.is_system_admin())
  with check (public.is_system_admin());

create policy projects_authenticated_read on public.projects
  for select to authenticated using (true);
create policy projects_admin_write on public.projects
  for all to authenticated
  using (public.is_system_admin())
  with check (public.is_system_admin());

create policy allocations_read_authorized on public.petty_cash_allocations
  for select to authenticated
  using (
    employee_id::text = public.current_profile_id()
    or public.can_edit_transaction_history()
  );
create policy allocations_insert_authorized on public.petty_cash_allocations
  for insert to authenticated
  with check (
    employee_id::text = public.current_profile_id()
    or public.is_system_admin()
  );
create policy allocations_update_authorized on public.petty_cash_allocations
  for update to authenticated
  using (public.can_edit_transaction_history())
  with check (public.can_edit_transaction_history());
create policy allocations_delete_authorized on public.petty_cash_allocations
  for delete to authenticated
  using (public.can_edit_transaction_history());

create policy receipts_read_authorized on public.receipts
  for select to authenticated
  using (
    user_id::text = public.current_profile_id()
    or public.can_edit_transaction_history()
  );
create policy receipts_insert_self on public.receipts
  for insert to authenticated
  with check (user_id::text = public.current_profile_id());
create policy receipts_update_authorized on public.receipts
  for update to authenticated
  using (public.can_edit_transaction_history())
  with check (public.can_edit_transaction_history());
create policy receipts_delete_authorized on public.receipts
  for delete to authenticated
  using (public.can_edit_transaction_history());

create policy petty_cash_read_authorized on public.petty_cash
  for select to authenticated
  using (
    user_id::text = public.current_profile_id()
    or public.can_edit_transaction_history()
  );
create policy petty_cash_insert_self on public.petty_cash
  for insert to authenticated
  with check (user_id::text = public.current_profile_id());
create policy petty_cash_update_authorized on public.petty_cash
  for update to authenticated
  using (public.can_edit_transaction_history())
  with check (public.can_edit_transaction_history());
create policy petty_cash_delete_authorized on public.petty_cash
  for delete to authenticated
  using (public.can_edit_transaction_history());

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

do $$
begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    execute 'create publication supabase_realtime';
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'receipts'
  ) then
    alter publication supabase_realtime add table public.receipts;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'petty_cash'
  ) then
    alter publication supabase_realtime add table public.petty_cash;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'projects'
  ) then
    alter publication supabase_realtime add table public.projects;
  end if;
end;
$$;

notify pgrst, 'reload schema';
commit;
