import { NextRequest, NextResponse } from 'next/server';

import { createCodejackpotHeaders } from '@/lib/codejackpot';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type LaunchRequest = {
  gameId: string;
  userId: string;
  platform: 'desktop' | 'mobile';
  language: 'en' | 'id';
};

function isLaunchRequest(value: unknown): value is LaunchRequest {
  return (
    typeof value === 'object' &&
    value !== null &&
    'gameId' in value &&
    typeof value.gameId === 'string' &&
    value.gameId.length > 0 &&
    value.gameId.length <= 256 &&
    'userId' in value &&
    typeof value.userId === 'string' &&
    value.userId.length > 0 &&
    value.userId.length <= 128 &&
    'platform' in value &&
    (value.platform === 'desktop' || value.platform === 'mobile') &&
    'language' in value &&
    (value.language === 'en' || value.language === 'id')
  );
}

export async function POST(request: NextRequest) {
  if (request.headers.get('sec-fetch-site') === 'cross-site') {
    return NextResponse.json({ error: 'Permintaan peluncuran lintas situs tidak diizinkan.' }, { status: 403 });
  }

  const appId = process.env.CODEJACKPOT_APP_ID;
  const secret = process.env.CODEJACKPOT_SECRET;

  if (!appId || !secret) {
    return NextResponse.json(
      { error: 'Credential sandbox Codejackpot belum disetel di server.' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  if (appId.endsWith('.streamer')) {
    return NextResponse.json(
      { error: 'Credential streamer tidak dapat dipakai untuk peluncuran dari akun pemain.' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  if (!appId.endsWith('-sandbox')) {
    return NextResponse.json(
      { error: 'Peluncuran uang asli belum aktif: autentikasi pemain dan wallet belum dikonfigurasi.' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return NextResponse.json({ error: 'Data request harus berupa JSON yang valid.' }, { status: 400 });
  }

  if (!isLaunchRequest(input)) {
    return NextResponse.json({ error: 'Data peluncuran game tidak lengkap atau tidak valid.' }, { status: 400 });
  }

  const launchUrl = process.env.CODEJACKPOT_LAUNCH_URL
    ?? 'https://launch-ops.codejackpot.online/api/v1/game/launch';
  const path = '/api/v1/game/launch';
  let response: Response;

  try {
    response = await fetch(launchUrl, {
      method: 'POST',
      headers: {
        ...createCodejackpotHeaders({
          appId,
          secret,
          timestamp: Math.floor(Date.now() / 1000),
          method: 'POST',
          path,
        }),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        UserID: input.userId,
        GameID: input.gameId,
        Language: input.language,
        Platform: input.platform,
        Mode: 'demo',
      }),
      cache: 'no-store',
    });
  } catch {
    return NextResponse.json(
      { error: 'Server tidak dapat menghubungi layanan peluncuran Codejackpot.' },
      { status: 502, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  return NextResponse.json(await response.json(), {
    status: response.status,
    headers: { 'Cache-Control': 'no-store' },
  });
}
