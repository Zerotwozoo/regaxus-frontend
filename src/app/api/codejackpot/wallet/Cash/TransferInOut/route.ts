import { NextRequest, NextResponse } from 'next/server';

import { parseTransferCallback, toFourDecimals } from '@/lib/codejackpot-wallet';
import { callWalletRpc } from '@/lib/supabase-admin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function refusal(error: string, status = 200) {
  return NextResponse.json(
    { code: 1, error, data: null },
    { status, headers: { 'Cache-Control': 'no-store' } },
  );
}

export async function POST(request: NextRequest) {
  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return refusal('invalid JSON request', 400);
  }

  const callback = parseTransferCallback(input);
  if (!callback) {
    return refusal('invalid callback signature or request');
  }

  const amount = toFourDecimals(callback.Amount);
  const realAmount = toFourDecimals(callback.RealAmount ?? callback.Amount);
  if (realAmount !== amount) {
    return refusal('wallet currency multipliers are not configured');
  }

  try {
    const result = await callWalletRpc('codejackpot_transfer_in_out', {
      p_player_id: callback.UserID,
      p_transaction_id: callback.TransactionID,
      p_round_id: callback.RoundID,
      p_game_id: callback.GameID,
      p_reason: callback.Reason,
      p_amount: amount,
      p_real_amount: amount,
      p_currency: callback.Currency,
      p_ref_transaction_id: callback.RefTransactionID ?? null,
      p_is_end: callback.IsEnd,
    });
    return NextResponse.json(result, {
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch {
    return refusal('wallet service unavailable', 503);
  }
}
