import { NextRequest, NextResponse } from 'next/server';

import { getAuthenticatedPlayer } from '@/lib/supabase-auth';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const player = await getAuthenticatedPlayer(request);
  if (!player) {
    return NextResponse.json({ error: 'Silakan masuk kembali.' }, { status: 401 });
  }

  return NextResponse.json({ player }, { headers: { 'Cache-Control': 'no-store' } });
}
