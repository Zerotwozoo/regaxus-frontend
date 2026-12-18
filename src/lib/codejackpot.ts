import 'server-only';

import { createHmac } from 'node:crypto';

type SignedRequestInput = {
  appId: string;
  secret: string;
  timestamp: number;
  method: string;
  path: string;
};

export function createCodejackpotHeaders({
  appId,
  secret,
  timestamp,
  method,
  path,
}: SignedRequestInput): Record<string, string> {
  const requestPath = decodeURIComponent(path.split('?')[0] || '/');
  const ts = String(timestamp);
  const signature = createHmac('sha256', secret)
    .update(`${appId}|${ts}|${method.toUpperCase()}|${requestPath}`)
    .digest('hex');

  return {
    AppID: appId,
    Ts: ts,
    Sign: signature,
    Accept: 'application/json',
  };
}
