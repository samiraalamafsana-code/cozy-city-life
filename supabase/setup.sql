-- ============================================================================
-- COZY CITY LIFE: database setup
-- Paste this whole file into Supabase > SQL Editor and press Run. Once is enough.
-- Running it again is safe: it never deletes players or their progress.
--
-- How it stays fair: phones can never touch these tables. Only the game server
-- can, using the secret key. Every trade happens in one all-or-nothing step.
-- ============================================================================

-- One saved game per player ---------------------------------------------------
create table if not exists public.saves (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  state      jsonb  not null,
  coins      bigint not null check (coins >= 0),
  version    bigint not null default 1,
  last_batch text,
  time_bank  numeric not null default 60,       -- seconds of play the player may still use
  started_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Things for sale. seller_id is empty for city (computer) shops -----------------
create table if not exists public.listings (
  id         uuid primary key default gen_random_uuid(),
  seller_id  uuid references auth.users (id) on delete cascade,
  shop_name  text not null check (char_length(shop_name) between 1 and 40),
  ind        text not null check (ind in ('cafe', 'boutique', 'studio', 'agency')),
  item       int  not null check (item between 0 and 4),
  qty        int  not null check (qty between 1 and 10),
  left_qty   int  not null check (left_qty >= 0),
  price      int  not null check (price > 0),
  status     text not null default 'open' check (status in ('open', 'sold', 'closed')),
  created_at timestamptz not null default now(),
  check (left_qty <= qty)
);
create index if not exists listings_open on public.listings (ind, item, price) where status = 'open';
create index if not exists listings_seller on public.listings (seller_id) where status = 'open';

-- Every sale, kept until the seller's game has collected the coins ---------------
create table if not exists public.sales (
  id           bigint generated always as identity primary key,
  listing_id   uuid not null references public.listings (id) on delete cascade,
  seller_id    uuid not null references auth.users (id) on delete cascade,
  buyer_id     uuid references auth.users (id) on delete set null,
  buyer_name   text not null,
  qty          int  not null check (qty > 0),
  price        int  not null check (price > 0),
  created_at   timestamptz not null default now(),
  collected_at timestamptz
);
create index if not exists sales_waiting on public.sales (seller_id, id) where collected_at is null;

-- Remembers when city shoppers last visited ---------------------------------------
create table if not exists public.city_clock (id int primary key check (id = 1), last_run timestamptz not null default now());
insert into public.city_clock (id) values (1) on conflict do nothing;

-- Lock every table. No rules are added on purpose, so phones get nothing at all ----
alter table public.saves      enable row level security;
alter table public.listings   enable row level security;
alter table public.sales      enable row level security;
alter table public.city_clock enable row level security;
revoke all on public.saves, public.listings, public.sales, public.city_clock from anon, authenticated;
grant all on public.saves, public.listings, public.sales, public.city_clock to service_role;

-- ---------------------------------------------------------------------------------
-- Actions the game server can take
-- ---------------------------------------------------------------------------------

create or replace function public.game_load(p_user uuid) returns json
language sql stable set search_path = '' as $$
  select json_build_object(
    'save', (select json_build_object('state', s.state, 'version', s.version, 'last_batch', s.last_batch, 'time_bank', s.time_bank,
                                      'idle', extract(epoch from now() - s.updated_at), 'age', extract(epoch from now() - s.started_at))
             from public.saves s where s.user_id = p_user),
    'sales', (select coalesce(json_agg(json_build_object('id', x.id, 'listing', x.listing_id, 'qty', x.qty, 'buyer', x.buyer_name) order by x.id), '[]'::json)
              from (select * from public.sales where seller_id = p_user and collected_at is null order by id limit 200) x));
$$;

create or replace function public.game_sales(p_user uuid) returns json
language sql stable set search_path = '' as $$
  select coalesce(json_agg(json_build_object('id', x.id, 'listing', x.listing_id, 'qty', x.qty, 'buyer', x.buyer_name) order by x.id), '[]'::json)
  from (select * from public.sales where seller_id = p_user and collected_at is null order by id limit 200) x;
$$;

-- Start a new game, or start over.
create or replace function public.game_new(p_user uuid, p_state jsonb) returns bigint
language plpgsql set search_path = '' as $$
declare v bigint;
begin
  update public.listings set status = 'closed' where seller_id = p_user and status = 'open';
  update public.sales set collected_at = now() where seller_id = p_user and collected_at is null;
  insert into public.saves (user_id, state, coins) values (p_user, p_state, (p_state ->> 'coins')::bigint)
  on conflict (user_id) do update set state = excluded.state, coins = excluded.coins, version = public.saves.version + 1,
    last_batch = null, time_bank = 60, started_at = now(), updated_at = now()
  returning version into v;
  return v;
end $$;

-- Save. Refuses if the game was saved from somewhere else in the meantime, or if any sale was already paid out.
create or replace function public.game_save(p_user uuid, p_version bigint, p_state jsonb, p_batch text, p_bank numeric, p_sales bigint[]) returns bigint
language plpgsql set search_path = '' as $$
declare n int;
begin
  update public.saves set state = p_state, coins = (p_state ->> 'coins')::bigint, version = version + 1,
    last_batch = p_batch, time_bank = p_bank, updated_at = now()
  where user_id = p_user and version = p_version;
  if not found then raise exception 'stale'; end if;
  if coalesce(array_length(p_sales, 1), 0) > 0 then
    update public.sales set collected_at = now() where id = any (p_sales) and seller_id = p_user and collected_at is null;
    get diagnostics n = row_count;
    if n <> array_length(p_sales, 1) then raise exception 'stale'; end if;
  end if;
  return p_version + 1;
end $$;

-- Put goods on the market. The goods leave the seller's save in the same step.
create or replace function public.market_publish(p_user uuid, p_version bigint, p_state jsonb, p_batch text, p_bank numeric, p_sales bigint[],
  p_listing uuid, p_shop text, p_ind text, p_item int, p_qty int, p_price int) returns bigint
language plpgsql set search_path = '' as $$
declare v bigint;
begin
  v := public.game_save(p_user, p_version, p_state, p_batch, p_bank, p_sales);
  if (select count(*) from public.listings where seller_id = p_user and status = 'open') >= 4 then raise exception 'full'; end if;
  insert into public.listings (id, seller_id, shop_name, ind, item, qty, left_qty, price) values (p_listing, p_user, p_shop, p_ind, p_item, p_qty, p_qty, p_price);
  return v;
end $$;

-- Take goods off the market. Refuses if something sold a moment ago, so the server can recount.
create or replace function public.market_withdraw(p_user uuid, p_version bigint, p_state jsonb, p_batch text, p_bank numeric, p_sales bigint[],
  p_listing uuid, p_left int) returns bigint
language plpgsql set search_path = '' as $$
declare l public.listings; v bigint;
begin
  select * into l from public.listings where id = p_listing and seller_id = p_user for update;
  if not found or l.status <> 'open' or l.left_qty <> p_left then raise exception 'changed'; end if;
  v := public.game_save(p_user, p_version, p_state, p_batch, p_bank, p_sales);
  if exists (select 1 from public.sales where listing_id = p_listing and collected_at is null) then raise exception 'changed'; end if;
  update public.listings set status = 'closed' where id = p_listing;
  return v;
end $$;

-- Buy from another shop. The row is locked, so two buyers can never get the same item.
create or replace function public.market_buy(p_user uuid, p_version bigint, p_state jsonb, p_batch text, p_bank numeric, p_sales bigint[],
  p_listing uuid, p_qty int, p_price int, p_buyer text) returns bigint
language plpgsql set search_path = '' as $$
declare l public.listings; v bigint;
begin
  select * into l from public.listings where id = p_listing for update;
  if not found or l.status <> 'open' or p_qty < 1 or l.left_qty < p_qty then raise exception 'gone'; end if;
  if l.price <> p_price then raise exception 'changed'; end if;
  if l.seller_id = p_user then raise exception 'own'; end if;
  v := public.game_save(p_user, p_version, p_state, p_batch, p_bank, p_sales);
  update public.listings set left_qty = left_qty - p_qty, status = case when left_qty = p_qty then 'sold' else 'open' end where id = p_listing;
  if l.seller_id is not null then
    insert into public.sales (listing_id, seller_id, buyer_id, buyer_name, qty, price) values (p_listing, l.seller_id, p_user, p_buyer, p_qty, p_price);
  end if;
  return v;
end $$;

create or replace function public.market_find(p_listing uuid) returns json
language sql stable set search_path = '' as $$
  select json_build_object('id', id, 'seller', seller_id, 'shop', shop_name, 'ind', ind, 'item', item, 'left', left_qty, 'price', price, 'status', status)
  from public.listings where id = p_listing;
$$;

-- What other shops are selling: goods for this player's kinds of shop first, cheapest first.
create or replace function public.market_browse(p_user uuid, p_inds text[]) returns json
language sql stable set search_path = '' as $$
  select coalesce(json_agg(json_build_object('id', x.id, 'shop', x.shop_name, 'player', x.seller_id is not null, 'ind', x.ind, 'item', x.item, 'left', x.left_qty, 'price', x.price)), '[]'::json)
  from (select * from public.listings where status = 'open' and seller_id is distinct from p_user
        order by (ind = any (p_inds)) desc, (seller_id is null), price limit 40) x;
$$;

-- City shoppers (computer buyers and sellers) -----------------------------------------
-- Hands out one turn at a time, however many copies of the server are running.
create or replace function public.city_turn(p_gap int) returns numeric
language plpgsql set search_path = '' as $$
declare t timestamptz;
begin
  select last_run into t from public.city_clock where id = 1 for update skip locked;
  if not found or now() - t < make_interval(secs => p_gap) then return 0; end if;
  update public.city_clock set last_run = now() where id = 1;
  return least(600, extract(epoch from now() - t));
end $$;

create or replace function public.city_look() returns json
language sql stable set search_path = '' as $$
  select json_build_object(
    'players', (select coalesce(json_agg(json_build_object('id', x.id, 'ind', x.ind, 'item', x.item, 'left', x.left_qty, 'price', x.price)), '[]'::json)
                from (select * from public.listings where status = 'open' and seller_id is not null order by random() limit 300) x),
    'city', (select coalesce(json_object_agg(y.ind, y.n), '{}'::json) from (select ind, count(*) n from public.listings where status = 'open' and seller_id is null group by ind) y));
$$;

create or replace function public.city_buy(p_listing uuid, p_qty int, p_name text) returns int
language plpgsql set search_path = '' as $$
declare l public.listings; q int;
begin
  select * into l from public.listings where id = p_listing and status = 'open' and seller_id is not null for update;
  if not found then return 0; end if;
  q := least(greatest(p_qty, 1), l.left_qty);
  update public.listings set left_qty = left_qty - q, status = case when left_qty = q then 'sold' else 'open' end where id = p_listing;
  insert into public.sales (listing_id, seller_id, buyer_name, qty, price) values (p_listing, l.seller_id, p_name, q, l.price);
  return q;
end $$;

create or replace function public.city_stock(p_shop text, p_ind text, p_item int, p_qty int, p_price int) returns void
language sql set search_path = '' as $$
  update public.listings set status = 'closed' where seller_id is null and status = 'open' and created_at < now() - interval '6 hours';
  insert into public.listings (shop_name, ind, item, qty, left_qty, price) values (p_shop, p_ind, p_item, p_qty, p_qty, p_price);
$$;

-- Only the game server may call any of these.
do $$
declare f record;
begin
  for f in select p.oid::regprocedure as sig from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and (p.proname like 'game\_%' or p.proname like 'market\_%' or p.proname like 'city\_%') loop
    execute format('revoke all on function %s from public, anon, authenticated', f.sig);
    execute format('grant execute on function %s to service_role', f.sig);
  end loop;
end $$;

notify pgrst, 'reload schema';
select 'All done. Your game database is ready.' as result;
