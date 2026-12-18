import { NextRequest, NextResponse } from 'next/server';

import { verifyCashGetCallback } from '@/lib/codejackpot-wallet';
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

  if (!verifyCashGetCallback(input)) {
    return refusal('invalid callback signature or request');
  }

  try {
    const result = await callWalletRpc('codejackpot_cash_get', {
      p_player_id: input.UserID,
    });
    return NextResponse.json(result, {
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch {
    return refusal('wallet service unavailable', 503);
  }
}
