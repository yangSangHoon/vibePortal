-- 모의투자 대결 게임 (Stock Battle) 스키마
-- 읽기는 누구나(anon) 가능, 쓰기는 오직 Edge Function(service_role)만 가능합니다.

create table if not exists public.sg_rooms (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  starting_cash numeric(20, 2) not null check (starting_cash > 0),
  ends_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.sg_players (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.sg_rooms (id) on delete cascade,
  nickname text not null,
  cash numeric(20, 2) not null check (cash >= 0),
  created_at timestamptz not null default now(),
  unique (room_id, nickname)
);

-- 로그인 토큰 / PIN 해시: anon 에게는 절대 노출되지 않음 (정책 없음)
create table if not exists public.sg_player_secrets (
  player_id uuid primary key references public.sg_players (id) on delete cascade,
  token uuid not null unique default gen_random_uuid(),
  pin_hash text not null
);

create table if not exists public.sg_holdings (
  player_id uuid not null references public.sg_players (id) on delete cascade,
  room_id uuid not null references public.sg_rooms (id) on delete cascade,
  symbol text not null,
  name text not null,
  currency text not null,
  qty bigint not null check (qty > 0),
  avg_cost_krw numeric(20, 4) not null, -- 1주당 평균 매입가 (원화 환산)
  updated_at timestamptz not null default now(),
  primary key (player_id, symbol)
);

create table if not exists public.sg_trades (
  id bigint generated always as identity primary key,
  room_id uuid not null references public.sg_rooms (id) on delete cascade,
  player_id uuid not null references public.sg_players (id) on delete cascade,
  symbol text not null,
  name text not null,
  side text not null check (side in ('buy', 'sell')),
  qty bigint not null check (qty > 0),
  price numeric(20, 4) not null,      -- 현지 통화 체결가
  currency text not null,
  fx numeric(20, 6) not null,         -- 원화 환율 (KRW 종목은 1)
  amount_krw numeric(20, 2) not null, -- 원화 체결 금액
  realized_krw numeric(20, 2),        -- 매도 시 실현 손익
  created_at timestamptz not null default now()
);

create index if not exists sg_players_room_idx on public.sg_players (room_id);
create index if not exists sg_holdings_room_idx on public.sg_holdings (room_id);
create index if not exists sg_trades_room_idx on public.sg_trades (room_id, created_at desc);

alter table public.sg_rooms enable row level security;
alter table public.sg_players enable row level security;
alter table public.sg_player_secrets enable row level security;
alter table public.sg_holdings enable row level security;
alter table public.sg_trades enable row level security;

drop policy if exists "sg_rooms public read" on public.sg_rooms;
create policy "sg_rooms public read" on public.sg_rooms for select using (true);
drop policy if exists "sg_players public read" on public.sg_players;
create policy "sg_players public read" on public.sg_players for select using (true);
drop policy if exists "sg_holdings public read" on public.sg_holdings;
create policy "sg_holdings public read" on public.sg_holdings for select using (true);
drop policy if exists "sg_trades public read" on public.sg_trades;
create policy "sg_trades public read" on public.sg_trades for select using (true);

grant select on public.sg_rooms, public.sg_players, public.sg_holdings, public.sg_trades to anon, authenticated;
revoke all on public.sg_player_secrets from anon, authenticated;
grant all on public.sg_rooms, public.sg_players, public.sg_player_secrets, public.sg_holdings, public.sg_trades to service_role;

-- 매매 체결: 플레이어 행을 잠그고 현금/보유종목/거래내역을 한 번에 갱신
create or replace function public.sg_execute_trade(
  p_player uuid,
  p_symbol text,
  p_name text,
  p_currency text,
  p_side text,
  p_qty bigint,
  p_price numeric,
  p_fx numeric
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_player public.sg_players;
  v_room public.sg_rooms;
  v_hold public.sg_holdings;
  v_has_hold boolean;
  v_amount numeric;
  v_realized numeric := null;
begin
  if p_qty is null or p_qty <= 0 then
    raise exception '수량은 1주 이상이어야 합니다';
  end if;
  if p_price is null or p_price <= 0 or p_fx is null or p_fx <= 0 then
    raise exception '유효하지 않은 시세입니다';
  end if;

  select * into v_player from public.sg_players where id = p_player for update;
  if not found then
    raise exception '플레이어를 찾을 수 없습니다';
  end if;

  select * into v_room from public.sg_rooms where id = v_player.room_id;
  if v_room.ends_at is not null and now() > v_room.ends_at then
    raise exception '게임이 종료되어 더 이상 거래할 수 없습니다';
  end if;

  v_amount := round(p_price * p_fx * p_qty, 2);

  select * into v_hold from public.sg_holdings where player_id = p_player and symbol = p_symbol;
  v_has_hold := found;

  if p_side = 'buy' then
    if v_player.cash < v_amount then
      raise exception '현금이 부족합니다';
    end if;
    update public.sg_players set cash = cash - v_amount where id = p_player;
    if v_has_hold then
      update public.sg_holdings
         set avg_cost_krw = (avg_cost_krw * qty + v_amount) / (qty + p_qty),
             qty = qty + p_qty,
             updated_at = now()
       where player_id = p_player and symbol = p_symbol;
    else
      insert into public.sg_holdings (player_id, room_id, symbol, name, currency, qty, avg_cost_krw)
      values (p_player, v_player.room_id, p_symbol, p_name, p_currency, p_qty, v_amount / p_qty);
    end if;
  elsif p_side = 'sell' then
    if not v_has_hold or v_hold.qty < p_qty then
      raise exception '보유 수량이 부족합니다';
    end if;
    v_realized := round(v_amount - v_hold.avg_cost_krw * p_qty, 2);
    update public.sg_players set cash = cash + v_amount where id = p_player;
    if v_hold.qty = p_qty then
      delete from public.sg_holdings where player_id = p_player and symbol = p_symbol;
    else
      update public.sg_holdings
         set qty = qty - p_qty, updated_at = now()
       where player_id = p_player and symbol = p_symbol;
    end if;
  else
    raise exception '잘못된 주문 유형입니다';
  end if;

  insert into public.sg_trades (room_id, player_id, symbol, name, side, qty, price, currency, fx, amount_krw, realized_krw)
  values (v_player.room_id, p_player, p_symbol, p_name, p_side, p_qty, p_price, p_currency, p_fx, v_amount, v_realized);

  return jsonb_build_object(
    'cash', (select cash from public.sg_players where id = p_player),
    'amount_krw', v_amount,
    'realized_krw', v_realized
  );
end;
$$;

revoke all on function public.sg_execute_trade(uuid, text, text, text, text, bigint, numeric, numeric) from public, anon, authenticated;
grant execute on function public.sg_execute_trade(uuid, text, text, text, text, bigint, numeric, numeric) to service_role;
