import { NextRequest, NextResponse } from 'next/server';

import {
  getSupabaseAuthConfig,
  isCrossSiteRequest,
  readAuthSession,
  setAuthCookies,
} from '@/lib/supabase-auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  if (isCrossSiteRequest(request)) {
    return NextResponse.json({ error: 'Permintaan lintas situs tidak diizinkan.' }, { status: 403 });
  }

  const config = getSupabaseAuthConfig();
  if (!config) {
    return NextResponse.json({ error: 'Autentikasi belum dikonfigurasi di server.' }, { status: 503 });
  }

  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return NextResponse.json({ error: 'Data masuk tidak valid.' }, { status: 400 });
  }

  if (
    typeof input !== 'object' ||
    input === null ||
    !('email' in input) ||
    typeof input.email !== 'string' ||
    !('password' in input) ||
    typeof input.password !== 'string' ||
    input.password.length < 1 ||
    input.password.length > 128
  ) {
    return NextResponse.json({ error: 'Email atau kata sandi tidak valid.' }, { status: 400 });
  }

  let response: Response;
  try {
    response = await fetch(new URL('/auth/v1/token?grant_type=password', config.url), {
      method: 'POST',
      headers: {
        apikey: config.anonKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email: input.email, password: input.password }),
      cache: 'no-store',
    });
  } catch {
    return NextResponse.json({ error: 'Layanan akun tidak dapat dihubungi.' }, { status: 502 });
  }

  const payload: unknown = await response.json();
  if (!response.ok) {
    const message =
      typeof payload === 'object' && payload !== null && 'msg' in payload && typeof payload.msg === 'string'
        ? payload.msg
        : 'Email atau kata sandi salah.';
    return NextResponse.json({ error: message }, { status: response.status });
  }

  const session = await readAuthSession(new Response(JSON.stringify(payload)));
  if (!session) {
    return NextResponse.json({ error: 'Layanan akun memberi respons yang tidak valid.' }, { status: 502 });
  }

  const result = NextResponse.json({ message: 'Berhasil masuk.' });
  setAuthCookies(result, session);
  return result;
}
