import { randomUUID } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';

import { createCodejackpotHeaders } from '@/lib/codejackpot';
import { getAuthenticatedPlayer } from '@/lib/supabase-auth';
import { getPlayerWallet } from '@/lib/supabase-admin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type LaunchRequest = {
  gameId: string;
  userId?: string;
  mode?: 'demo' | 'real';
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
    (!('userId' in value) ||
      value.userId === undefined ||
      (typeof value.userId === 'string' && value.userId.length > 0 && value.userId.length <= 128)) &&
    (!('mode' in value) || value.mode === 'demo' || value.mode === 'real') &&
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
      { error: 'Credential Codejackpot belum disetel di server.' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  if (appId.endsWith('.streamer')) {
    return NextResponse.json(
      { error: 'Credential streamer tidak dapat dipakai untuk peluncuran dari akun pemain.' },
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

  let userId: string;
  const mode: 'demo' | 'real' = input.mode ?? 'demo';
  let currency: string | undefined;

  if (appId.endsWith('-sandbox')) {
    if (mode !== 'demo') {
      return NextResponse.json({ error: 'Credential sandbox hanya dapat meluncurkan mode demo.' }, { status: 400 });
    }
    if (!input.userId) {
      return NextResponse.json({ error: 'ID pemain sandbox diperlukan.' }, { status: 400 });
    }
    userId = input.userId;
  } else {
    if (mode === 'demo') {
      userId = input.userId ?? `rega88-demo-${randomUUID()}`;
    } else if (
      process.env.CODEJACKPOT_REAL_MONEY_ENABLED !== 'true' ||
      process.env.CODEJACKPOT_WALLET_TESTED !== 'true'
    ) {
      return NextResponse.json(
        { error: 'Mode uang asli terkunci sampai login, wallet, dan tes callback disiapkan.' },
        { status: 503, headers: { 'Cache-Control': 'no-store' } },
      );
    } else {
      const player = await getAuthenticatedPlayer(request);
      if (!player) {
        return NextResponse.json({ error: 'Masuk ke akun terlebih dahulu.' }, { status: 401 });
      }

      currency = process.env.CODEJACKPOT_CURRENCY ?? 'IDR';
      if (!/^[A-Z]{3}$/.test(currency)) {
        return NextResponse.json({ error: 'Mata uang wallet belum dikonfigurasi dengan benar.' }, { status: 503 });
      }

      let wallet;
      try {
        wallet = await getPlayerWallet(player.id);
      } catch {
        return NextResponse.json(
          { error: 'Wallet pemain belum dapat diverifikasi.' },
          { status: 503, headers: { 'Cache-Control': 'no-store' } },
        );
      }

      if (!wallet || wallet.currency !== currency) {
        return NextResponse.json({ error: 'Wallet pemain tidak ditemukan atau mata uang tidak sesuai.' }, { status: 403 });
      }
      if (wallet.balance <= 0) {
        return NextResponse.json({ error: 'Saldo wallet tidak mencukupi untuk meluncurkan game.' }, { status: 402 });
      }

      userId = player.id;
    }
  }

  const jackpotGroup = process.env.CODEJACKPOT_JACKPOT_GROUP?.trim();
  if (jackpotGroup && jackpotGroup.length > 64) {
    return NextResponse.json(
      { error: 'CODEJACKPOT_JACKPOT_GROUP tidak boleh lebih dari 64 karakter.' },
      { status: 503 },
    );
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
        UserID: userId,
        GameID: input.gameId,
        Language: input.language,
        Platform: input.platform,
        Mode: mode,
        ...(currency ? { Currency: currency } : {}),
        ...(jackpotGroup ? { JackpotGroup: jackpotGroup } : {}),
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
