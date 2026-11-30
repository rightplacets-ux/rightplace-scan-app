alter table public.petty_cash
  add column if not exists type text not null default 'expense',
  add column if not exists description text not null default '';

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

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = 'projects'
    ) then
      alter publication supabase_realtime add table public.projects;
    end if;
  end if;
end;
$$;

notify pgrst, 'reload schema';
