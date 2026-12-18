import { NextRequest, NextResponse } from 'next/server';

import { clearAuthCookies, isCrossSiteRequest } from '@/lib/supabase-auth';

export async function POST(request: NextRequest) {
  if (isCrossSiteRequest(request)) {
    return NextResponse.json({ error: 'Permintaan lintas situs tidak diizinkan.' }, { status: 403 });
  }

  const response = NextResponse.json({ message: 'Berhasil keluar.' });
  clearAuthCookies(response);
  return response;
}
