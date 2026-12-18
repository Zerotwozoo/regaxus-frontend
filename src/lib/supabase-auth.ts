import 'server-only';

import type { NextRequest, NextResponse } from 'next/server';

export type AuthenticatedPlayer = {
  id: string;
  email?: string;
};

type AuthSession = {
  access_token: string;
  refresh_token?: string;
  expires_in?: number;
  user?: AuthenticatedPlayer;
};

export function getSupabaseAuthConfig() {
  const url = process.env.SUPABASE_URL;
  const anonKey = process.env.SUPABASE_ANON_KEY;
  if (!url || !anonKey) return null;
  return { url, anonKey };
}

export async function getAuthenticatedPlayer(
  request: NextRequest,
): Promise<AuthenticatedPlayer | null> {
  const config = getSupabaseAuthConfig();
  const accessToken = request.cookies.get('rega88-access-token')?.value;
  if (!config || !accessToken) return null;

  const response = await fetch(new URL('/auth/v1/user', config.url), {
    headers: {
      apikey: config.anonKey,
      Authorization: `Bearer ${accessToken}`,
    },
    cache: 'no-store',
  });

  if (!response.ok) return null;

  const user: unknown = await response.json();
  if (
    typeof user !== 'object' ||
    user === null ||
    !('id' in user) ||
    typeof user.id !== 'string'
  ) {
    return null;
  }

  return {
    id: user.id,
    ...('email' in user && typeof user.email === 'string' ? { email: user.email } : {}),
  };
}

export function setAuthCookies(response: NextResponse, session: AuthSession) {
  const secure = process.env.NODE_ENV === 'production';
  response.cookies.set('rega88-access-token', session.access_token, {
    httpOnly: true,
    secure,
    sameSite: 'lax',
    path: '/',
    maxAge: session.expires_in ?? 3600,
  });

  if (session.refresh_token) {
    response.cookies.set('rega88-refresh-token', session.refresh_token, {
      httpOnly: true,
      secure,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 30,
    });
  }
}

export function clearAuthCookies(response: NextResponse) {
  for (const name of ['rega88-access-token', 'rega88-refresh-token']) {
    response.cookies.set(name, '', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 0,
    });
  }
}

export async function readAuthSession(response: Response): Promise<AuthSession | null> {
  const session: unknown = await response.json();
  if (
    typeof session !== 'object' ||
    session === null ||
    !('access_token' in session) ||
    typeof session.access_token !== 'string'
  ) {
    return null;
  }

  return session as AuthSession;
}

export function isCrossSiteRequest(request: NextRequest) {
  return request.headers.get('sec-fetch-site') === 'cross-site';
}
