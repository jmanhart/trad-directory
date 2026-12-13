-- Saved shops — mirrors public.saved_artists so users can favorite shops too.
-- Purely additive: does not read, rewrite, or drop saved_artists or its data.
-- Idempotent (if-not-exists + drop-policy-if-exists) so it is safe to re-run
-- and safe whether applied via `db push` or the dashboard SQL editor.

create table if not exists public.saved_shops (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  shop_id integer not null,
  created_at timestamptz not null default now(),
  constraint saved_shops_user_id_shop_id_key unique (user_id, shop_id)
);

create index if not exists idx_saved_shops_user_id
  on public.saved_shops using btree (user_id);
create index if not exists idx_saved_shops_shop_id
  on public.saved_shops using btree (shop_id);

alter table public.saved_shops enable row level security;

drop policy if exists "Users can view own saved shops" on public.saved_shops;
create policy "Users can view own saved shops"
  on public.saved_shops for select using (auth.uid() = user_id);

drop policy if exists "Users can insert own saved shops" on public.saved_shops;
create policy "Users can insert own saved shops"
  on public.saved_shops for insert with check (auth.uid() = user_id);

drop policy if exists "Users can delete own saved shops" on public.saved_shops;
create policy "Users can delete own saved shops"
  on public.saved_shops for delete using (auth.uid() = user_id);

grant all on table public.saved_shops to anon, authenticated, service_role;
