import 'server-only';

type WalletRpc = 'codejackpot_cash_get' | 'codejackpot_transfer_in_out';

export type PlayerWallet = {
  balance: number;
  currency: string;
};

function getSupabaseAdminConfig() {
  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error('Supabase server credentials are not configured.');
  }

  return { supabaseUrl, serviceRoleKey };
}

export async function callWalletRpc(name: WalletRpc, args: Record<string, unknown>) {
  const { supabaseUrl, serviceRoleKey } = getSupabaseAdminConfig();

  const response = await fetch(new URL(`/rest/v1/rpc/${name}`, supabaseUrl), {
    method: 'POST',
    headers: {
      apikey: serviceRoleKey,
      Authorization: `Bearer ${serviceRoleKey}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(args),
    cache: 'no-store',
  });

  const payload: unknown = await response.json();
  if (!response.ok) {
    throw new Error(`Wallet database RPC failed with HTTP ${response.status}.`);
  }

  return payload;
}

export async function getPlayerWallet(playerId: string): Promise<PlayerWallet | null> {
  const { supabaseUrl, serviceRoleKey } = getSupabaseAdminConfig();
  const url = new URL('/rest/v1/player_wallets', supabaseUrl);
  url.searchParams.set('select', 'balance,currency');
  url.searchParams.set('player_id', `eq.${playerId}`);
  url.searchParams.set('limit', '1');

  const response = await fetch(url, {
    headers: {
      apikey: serviceRoleKey,
      Authorization: `Bearer ${serviceRoleKey}`,
      Accept: 'application/json',
    },
    cache: 'no-store',
  });

  const payload: unknown = await response.json();
  if (!response.ok) {
    throw new Error(`Wallet database query failed with HTTP ${response.status}.`);
  }

  if (!Array.isArray(payload) || payload.length === 0) return null;
  const wallet = payload[0];
  if (
    typeof wallet !== 'object' ||
    wallet === null ||
    !('balance' in wallet) ||
    !('currency' in wallet) ||
    typeof wallet.currency !== 'string'
  ) {
    throw new Error('Wallet database returned an invalid player wallet.');
  }

  const balance = Number(wallet.balance);
  if (!Number.isFinite(balance)) {
    throw new Error('Wallet database returned an invalid balance.');
  }

  return { balance, currency: wallet.currency };
}
