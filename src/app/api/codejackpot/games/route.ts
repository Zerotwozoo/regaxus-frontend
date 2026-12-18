import { NextResponse } from 'next/server';

import { createCodejackpotHeaders } from '@/lib/codejackpot';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const appId = process.env.CODEJACKPOT_APP_ID;
  const secret = process.env.CODEJACKPOT_SECRET;

  if (!appId || !secret) {
    return NextResponse.json(
      { error: 'Credential Codejackpot belum disetel di server.' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  if (appId.endsWith('.streamer')) {
    return NextResponse.json(
      { error: 'Katalog akun pemain harus memakai credential standard atau sandbox.' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  const baseUrl = process.env.CODEJACKPOT_API_BASE_URL ?? 'https://api.codejackpot.online';
  const path = '/v1/games';
  let response: Response;

  try {
    response = await fetch(new URL(path, baseUrl), {
      method: 'GET',
      headers: createCodejackpotHeaders({
        appId,
        secret,
        timestamp: Math.floor(Date.now() / 1000),
        method: 'GET',
        path,
      }),
      cache: 'no-store',
    });
  } catch {
    return NextResponse.json(
      { error: 'Server tidak dapat terhubung ke API Codejackpot.' },
      { status: 502, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  const standardLaunchReady =
    !appId.endsWith('-sandbox') &&
    process.env.CODEJACKPOT_REAL_MONEY_ENABLED === 'true' &&
    process.env.CODEJACKPOT_WALLET_TESTED === 'true' &&
    Boolean(
      process.env.SUPABASE_URL &&
        process.env.SUPABASE_ANON_KEY &&
        process.env.SUPABASE_SERVICE_ROLE_KEY,
    );

  return NextResponse.json(await response.json(), {
    status: response.status,
    headers: {
      'Cache-Control': 'no-store',
      'X-Codejackpot-Credential': appId.endsWith('-sandbox') ? 'sandbox' : 'standard',
      'X-Codejackpot-Launch-Mode': appId.endsWith('-sandbox')
        ? 'demo'
        : standardLaunchReady
          ? 'real'
          : 'locked',
    },
  });
}
