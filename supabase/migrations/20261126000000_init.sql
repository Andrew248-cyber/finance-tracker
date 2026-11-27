-- =============================================================================
-- Finance Tracker: initial schema
--
-- Security model (read this first):
--   * The app ships with Supabase's PUBLISHABLE key, which anyone can extract.
--     So the database itself must enforce who can see what.
--   * Row Level Security (RLS) is ON for every table, and every policy says:
--     "a logged-in user can only touch rows where user_id = their own id."
--   * Only the `authenticated` role gets table privileges. Anonymous requests
--     (no login) get "permission denied" before RLS is even checked.
--
-- Keep the category lists below in sync with src/constants/categories.ts.
-- A Jest test (src/constants/__tests__/sqlCategories.test.ts) enforces this.
-- =============================================================================

-- Sets `synced_at` from the SERVER clock on every insert/update. Sync uses it
-- as a cursor ("give me rows changed since X"); phone clocks can be wrong.
create or replace function public.set_synced_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.synced_at := now();
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- Transactions
-- -----------------------------------------------------------------------------
create table public.transactions (
  -- Defaults to the logged-in user; RLS checks it on every write.
  user_id      uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  id           text        not null check (char_length(id) between 1 and 64),
  type         text        not null check (type in ('income', 'expense')),
  -- Integer cents, same rule as the app: positive, max $100,000,000.00.
  amount_cents bigint      not null check (amount_cents > 0 and amount_cents <= 10000000000),
  description  text        not null check (char_length(description) <= 500),
  category_id  text        not null,
  date         date        not null,
  created_at   timestamptz not null,
  updated_at   timestamptz not null,   -- client edit time (last write wins)
  deleted_at   timestamptz,            -- set instead of deleting, so deletes sync
  synced_at    timestamptz not null default now(),

  primary key (user_id, id),

  -- An expense can't be filed under "Salary" (mirrors the app's union type).
  constraint transactions_category_matches_type check (
    (type = 'expense' and category_id in (
      'food', 'transportation', 'entertainment', 'shopping', 'housing',
      'bills', 'healthcare', 'education', 'other_expense'))
    or
    (type = 'income' and category_id in (
      'salary', 'freelance', 'gifts', 'refunds', 'other_income'))
  )
);

create index transactions_user_synced_idx on public.transactions (user_id, synced_at);

create trigger transactions_set_synced_at
  before insert or update on public.transactions
  for each row execute function public.set_synced_at();

-- -----------------------------------------------------------------------------
-- Budgets (one per expense category per user)
-- -----------------------------------------------------------------------------
create table public.budgets (
  user_id             uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  category_id         text        not null check (category_id in (
                        'food', 'transportation', 'entertainment', 'shopping', 'housing',
                        'bills', 'healthcare', 'education', 'other_expense')),
  monthly_limit_cents bigint      not null check (monthly_limit_cents >= 0 and monthly_limit_cents <= 10000000000),
  updated_at          timestamptz not null,
  deleted_at          timestamptz,
  synced_at           timestamptz not null default now(),

  primary key (user_id, category_id)
);

create index budgets_user_synced_idx on public.budgets (user_id, synced_at);

create trigger budgets_set_synced_at
  before insert or update on public.budgets
  for each row execute function public.set_synced_at();

-- -----------------------------------------------------------------------------
-- Privileges: logged-in users only. Nothing for anonymous visitors.
-- -----------------------------------------------------------------------------
revoke all on public.transactions, public.budgets from anon, authenticated;
grant select, insert, update, delete on public.transactions, public.budgets to authenticated;

-- -----------------------------------------------------------------------------
-- Row Level Security: every row belongs to exactly one user.
-- `(select auth.uid())` is evaluated once per query instead of once per row
-- (Supabase's recommended form for performance).
-- -----------------------------------------------------------------------------
alter table public.transactions enable row level security;
alter table public.budgets enable row level security;

create policy "Users read own transactions" on public.transactions
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Users insert own transactions" on public.transactions
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Users update own transactions" on public.transactions
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Users delete own transactions" on public.transactions
  for delete to authenticated using ((select auth.uid()) = user_id);

create policy "Users read own budgets" on public.budgets
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Users insert own budgets" on public.budgets
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Users update own budgets" on public.budgets
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Users delete own budgets" on public.budgets
  for delete to authenticated using ((select auth.uid()) = user_id);
