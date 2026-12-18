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
    return NextResponse.json({ error: 'Data pendaftaran tidak valid.' }, { status: 400 });
  }

  if (
    typeof input !== 'object' ||
    input === null ||
    !('email' in input) ||
    typeof input.email !== 'string' ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email) ||
    !('password' in input) ||
    typeof input.password !== 'string' ||
    input.password.length < 8 ||
    input.password.length > 128 ||
    !('username' in input) ||
    typeof input.username !== 'string' ||
    input.username.trim().length < 2 ||
    input.username.trim().length > 32
  ) {
    return NextResponse.json(
      { error: 'Isi nama, email valid, dan kata sandi minimal 8 karakter.' },
      { status: 400 },
    );
  }

  let response: Response;
  try {
    response = await fetch(new URL('/auth/v1/signup', config.url), {
      method: 'POST',
      headers: {
        apikey: config.anonKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: input.email,
        password: input.password,
        data: { username: input.username.trim() },
      }),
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
        : 'Pendaftaran gagal. Periksa data dan coba lagi.';
    return NextResponse.json({ error: message }, { status: response.status });
  }

  const session = await readAuthSession(new Response(JSON.stringify(payload)));
  if (!session) {
    return NextResponse.json({
      message: 'Akun dibuat. Periksa email untuk verifikasi sebelum masuk.',
      requiresEmailConfirmation: true,
    });
  }

  const result = NextResponse.json({ message: 'Akun berhasil dibuat.' });
  setAuthCookies(result, session);
  return result;
}
