import { NextRequest, NextResponse } from 'next/server';

import { getAuthenticatedPlayer } from '@/lib/supabase-auth';
import { getPlayerWallet } from '@/lib/supabase-admin';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const player = await getAuthenticatedPlayer(request);
  if (!player) {
    return NextResponse.json({ error: 'Masuk ke akun terlebih dahulu.' }, { status: 401 });
  }

  try {
    const wallet = await getPlayerWallet(player.id);
    if (!wallet) {
      return NextResponse.json({ error: 'Wallet pemain belum tersedia.' }, { status: 404 });
    }

    return NextResponse.json(wallet, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return NextResponse.json(
      { error: 'Wallet pemain belum dapat dimuat.' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } },
    );
  }
}
