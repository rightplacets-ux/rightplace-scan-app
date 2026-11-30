alter table public.receipts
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

do $$
declare
  user_id_type text;
begin
  select udt_name into user_id_type
  from information_schema.columns
  where table_schema = 'public'
    and table_name = 'receipts'
    and column_name = 'user_id';

  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public'
      and table_name = 'receipts'
      and column_name = 'employee_id'
  ) then
    if user_id_type = 'uuid' then
      execute $sql$
        update public.receipts
        set user_id = employee_id::text::uuid
        where user_id is null
      $sql$;
    else
      execute $sql$
        update public.receipts
        set user_id = employee_id::text
        where user_id is null
      $sql$;
    end if;
  end if;

  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public'
      and table_name = 'receipts'
      and column_name = 'payload'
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
        image_url = coalesce(
          image_url,
          case
            when coalesce(payload ->> 'imageUrl', '') not like 'data:%'
              then payload ->> 'imageUrl'
            else null
          end
        ),
        status = coalesce(nullif(status, 'pending'), payload ->> 'status', 'pending'),
        notes = coalesce(notes, payload ->> 'notes'),
        created_at = coalesce(created_at, nullif(payload ->> 'createdAt', '')::timestamptz, now());
  end if;
end;
$$;

create table if not exists public.petty_cash (
  id text primary key,
  receipt_id text,
  user_id text not null,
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

alter table public.petty_cash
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
  add column if not exists created_at timestamptz not null default now();

create index if not exists receipts_user_id_idx on public.receipts(user_id);
create index if not exists petty_cash_user_id_idx on public.petty_cash(user_id);
create index if not exists petty_cash_receipt_id_idx on public.petty_cash(receipt_id);

alter table public.receipts enable row level security;
alter table public.petty_cash enable row level security;
grant select, insert, update, delete on public.receipts, public.petty_cash to authenticated;

do $$
declare
  existing_policy record;
begin
  for existing_policy in
    select schemaname, tablename, policyname
    from pg_policies
    where schemaname = 'public'
      and tablename in ('receipts', 'petty_cash')
  loop
    execute format(
      'drop policy %I on %I.%I',
      existing_policy.policyname,
      existing_policy.schemaname,
      existing_policy.tablename
    );
  end loop;
end;
$$;

drop policy if exists receipts_read_authorized on public.receipts;
create policy receipts_read_authorized on public.receipts
  for select to authenticated
  using (user_id::text = public.current_profile_id() or public.can_edit_transaction_history());
drop policy if exists receipts_insert_self on public.receipts;
create policy receipts_insert_self on public.receipts
  for insert to authenticated
  with check (user_id::text = public.current_profile_id());
drop policy if exists receipts_edit_authorized on public.receipts;
create policy receipts_edit_authorized on public.receipts
  for update to authenticated
  using (public.can_edit_transaction_history())
  with check (public.can_edit_transaction_history());
drop policy if exists receipts_delete_authorized on public.receipts;
create policy receipts_delete_authorized on public.receipts
  for delete to authenticated
  using (public.can_edit_transaction_history());

drop policy if exists petty_cash_read_authorized on public.petty_cash;
create policy petty_cash_read_authorized on public.petty_cash
  for select to authenticated
  using (user_id::text = public.current_profile_id() or public.can_edit_transaction_history());
drop policy if exists petty_cash_insert_self on public.petty_cash;
create policy petty_cash_insert_self on public.petty_cash
  for insert to authenticated
  with check (user_id::text = public.current_profile_id());
drop policy if exists petty_cash_edit_authorized on public.petty_cash;
create policy petty_cash_edit_authorized on public.petty_cash
  for update to authenticated
  using (public.can_edit_transaction_history())
  with check (public.can_edit_transaction_history());
drop policy if exists petty_cash_delete_authorized on public.petty_cash;
create policy petty_cash_delete_authorized on public.petty_cash
  for delete to authenticated
  using (public.can_edit_transaction_history());

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = 'receipts'
    ) then
      alter publication supabase_realtime add table public.receipts;
    end if;
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = 'petty_cash'
    ) then
      alter publication supabase_realtime add table public.petty_cash;
    end if;
  end if;
end;
$$;
