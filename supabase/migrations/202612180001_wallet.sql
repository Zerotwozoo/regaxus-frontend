create table if not exists public.player_wallets (
  player_id text primary key,
  auth_user_id uuid unique references auth.users (id) on delete cascade,
  currency text not null default 'IDR' check (currency ~ '^[A-Z]{3}$'),
  balance numeric(20, 4) not null default 0 check (balance >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

insert into public.player_wallets (player_id, currency, balance)
values ('codejackpot-wallet-test', 'IDR', 0)
on conflict (player_id) do nothing;

create table if not exists public.wallet_transactions (
  transaction_id text primary key,
  player_id text not null references public.player_wallets (player_id),
  round_id text not null,
  game_id text not null,
  reason text not null check (reason in ('bet', 'win', 'refund')),
  amount numeric(20, 4) not null,
  real_amount numeric(20, 4) not null,
  currency text not null check (currency ~ '^[A-Z]{3}$'),
  ref_transaction_id text,
  is_end boolean not null,
  balance_after numeric(20, 4) not null,
  created_at timestamptz not null default now()
);

create unique index if not exists wallet_transactions_refund_once
  on public.wallet_transactions (ref_transaction_id)
  where reason = 'refund' and ref_transaction_id is not null;

create unique index if not exists wallet_transactions_round_settlement_once
  on public.wallet_transactions (player_id, round_id)
  where is_end and reason in ('win', 'refund');

alter table public.player_wallets enable row level security;
alter table public.wallet_transactions enable row level security;

revoke all on public.player_wallets, public.wallet_transactions from anon, authenticated;

create or replace function public.create_player_wallet()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.player_wallets (player_id, auth_user_id)
  values (new.id::text, new.id);
  return new;
end;
$$;

drop trigger if exists create_player_wallet_after_signup on auth.users;
create trigger create_player_wallet_after_signup
  after insert on auth.users
  for each row execute function public.create_player_wallet();

create or replace function public.codejackpot_cash_get(p_player_id text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_balance numeric(20, 4);
begin
  select balance into v_balance
  from public.player_wallets
  where player_id = p_player_id;

  if not found then
    return jsonb_build_object('code', 1, 'error', 'player not found', 'data', null);
  end if;

  return jsonb_build_object(
    'code', 0,
    'error', '',
    'data', jsonb_build_object('Balance', v_balance)
  );
end;
$$;

create or replace function public.codejackpot_transfer_in_out(
  p_player_id text,
  p_transaction_id text,
  p_round_id text,
  p_game_id text,
  p_reason text,
  p_amount numeric,
  p_real_amount numeric,
  p_currency text,
  p_ref_transaction_id text,
  p_is_end boolean
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_wallet public.player_wallets%rowtype;
  v_existing public.wallet_transactions%rowtype;
  v_amount numeric(20, 4) := p_amount::numeric(20, 4);
  v_real_amount numeric(20, 4) := p_real_amount::numeric(20, 4);
  v_balance numeric(20, 4);
  v_bet public.wallet_transactions%rowtype;
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_transaction_id, 0));

  select * into v_existing
  from public.wallet_transactions
  where transaction_id = p_transaction_id;

  if found then
    if v_existing.player_id <> p_player_id
      or v_existing.round_id <> p_round_id
      or v_existing.game_id <> p_game_id
      or v_existing.reason <> p_reason
      or v_existing.amount <> v_amount
      or v_existing.real_amount <> v_real_amount
      or v_existing.currency <> p_currency
      or v_existing.ref_transaction_id is distinct from p_ref_transaction_id
    then
      return jsonb_build_object('code', 1, 'error', 'transaction id payload mismatch', 'data', null);
    end if;

    return jsonb_build_object(
      'code', 0,
      'error', '',
      'data', jsonb_build_object('Balance', v_existing.balance_after, 'RealAmount', v_existing.real_amount)
    );
  end if;

  select * into v_wallet
  from public.player_wallets
  where player_id = p_player_id
  for update;

  if not found then
    return jsonb_build_object('code', 1, 'error', 'player not found', 'data', null);
  end if;

  if v_wallet.currency <> p_currency then
    return jsonb_build_object('code', 1, 'error', 'currency mismatch', 'data', null);
  end if;

  if (p_reason = 'bet' and (v_amount >= 0 or v_real_amount >= 0))
    or (p_reason in ('win', 'refund') and (v_amount <= 0 or v_real_amount <= 0))
  then
    return jsonb_build_object('code', 1, 'error', 'invalid amount for transaction reason', 'data', null);
  end if;

  if p_reason = 'refund' then
    select * into v_bet
    from public.wallet_transactions
    where transaction_id = p_ref_transaction_id
      and player_id = p_player_id
      and round_id = p_round_id
      and game_id = p_game_id
      and reason = 'bet';

    if not found or v_bet.real_amount <> -v_real_amount then
      return jsonb_build_object('code', 1, 'error', 'invalid refund reference or amount', 'data', null);
    end if;
  elsif p_ref_transaction_id is not null then
    return jsonb_build_object('code', 1, 'error', 'unexpected reference transaction id', 'data', null);
  end if;

  v_balance := v_wallet.balance + v_real_amount;
  if v_balance < 0 then
    return jsonb_build_object('code', 1, 'error', 'insufficient funds', 'data', null);
  end if;

  update public.player_wallets
  set balance = v_balance, updated_at = pg_catalog.now()
  where player_id = p_player_id;

  insert into public.wallet_transactions (
    transaction_id, player_id, round_id, game_id, reason, amount,
    real_amount, currency, ref_transaction_id, is_end, balance_after
  )
  values (
    p_transaction_id, p_player_id, p_round_id, p_game_id, p_reason, v_amount,
    v_real_amount, p_currency, p_ref_transaction_id, p_is_end, v_balance
  );

  return jsonb_build_object(
    'code', 0,
    'error', '',
    'data', jsonb_build_object('Balance', v_balance, 'RealAmount', v_real_amount)
  );
exception
  when unique_violation then
    return jsonb_build_object('code', 1, 'error', 'round already settled or refund already processed', 'data', null);
end;
$$;

revoke all on function public.codejackpot_cash_get(text) from public, anon, authenticated;
revoke all on function public.codejackpot_transfer_in_out(text, text, text, text, text, numeric, numeric, text, text, boolean) from public, anon, authenticated;
grant execute on function public.codejackpot_cash_get(text) to service_role;
grant execute on function public.codejackpot_transfer_in_out(text, text, text, text, text, numeric, numeric, text, text, boolean) to service_role;
