import 'server-only';

import { createHmac, timingSafeEqual } from 'node:crypto';

type CallbackBase = {
  AppID: string;
  UserID: string;
  Ts: string | number;
  Sign: string;
};

type TransferCallback = CallbackBase & {
  TransactionID: string;
  RoundID: string;
  GameID: string;
  Reason: 'bet' | 'win' | 'refund';
  Amount: number | string;
  Currency: string;
  RealAmount?: number | string;
  IsEnd: boolean;
  RefTransactionID?: string;
  ReqTime: string;
};

function getCallbackSecret(appId: string): string | null {
  if (appId === process.env.CODEJACKPOT_APP_ID) {
    return process.env.CODEJACKPOT_SECRET ?? null;
  }

  if (appId === process.env.CODEJACKPOT_STREAMER_APP_ID) {
    return process.env.CODEJACKPOT_STREAMER_SECRET ?? null;
  }

  return null;
}

function isFreshTimestamp(timestamp: string): boolean {
  if (!/^\d{10}$/.test(timestamp)) return false;
  const requestTime = Number(timestamp);
  return Math.abs(Math.floor(Date.now() / 1000) - requestTime) <= 60;
}

function getTimestamp(value: unknown): string | null {
  if (
    (typeof value !== 'string' && typeof value !== 'number') ||
    (typeof value === 'number' && !Number.isInteger(value))
  ) {
    return null;
  }

  const timestamp = String(value);
  return isFreshTimestamp(timestamp) ? timestamp : null;
}

function isValidSignature(secret: string, message: string, supplied: string): boolean {
  if (!/^[\da-f]{64}$/i.test(supplied)) return false;
  const expected = createHmac('sha256', secret).update(message).digest();
  const actual = Buffer.from(supplied, 'hex');
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export function verifyCashGetCallback(input: unknown): input is CallbackBase {
  if (
    typeof input !== 'object' ||
    input === null ||
    !('AppID' in input) ||
    typeof input.AppID !== 'string' ||
    !('UserID' in input) ||
    typeof input.UserID !== 'string' ||
    !input.UserID ||
    input.UserID.length > 128 ||
    !('Ts' in input) ||
    !('Sign' in input) ||
    typeof input.Sign !== 'string'
  ) {
    return false;
  }

  const timestamp = getTimestamp(input.Ts);
  if (!timestamp) return false;

  const secret = getCallbackSecret(input.AppID);
  return Boolean(
    secret &&
      isValidSignature(secret, `${input.AppID}|${input.UserID}|${timestamp}`, input.Sign),
  );
}

export function parseTransferCallback(input: unknown): TransferCallback | null {
  if (
    typeof input !== 'object' ||
    input === null ||
    !('AppID' in input) ||
    typeof input.AppID !== 'string' ||
    !('UserID' in input) ||
    typeof input.UserID !== 'string' ||
    !input.UserID ||
    input.UserID.length > 128 ||
    !('Ts' in input) ||
    !('Sign' in input) ||
    typeof input.Sign !== 'string' ||
    !('TransactionID' in input) ||
    typeof input.TransactionID !== 'string' ||
    !input.TransactionID ||
    input.TransactionID.length > 256 ||
    !('RoundID' in input) ||
    typeof input.RoundID !== 'string' ||
    !input.RoundID ||
    input.RoundID.length > 256 ||
    !('GameID' in input) ||
    typeof input.GameID !== 'string' ||
    !input.GameID ||
    input.GameID.length > 256 ||
    !('Reason' in input) ||
    !['bet', 'win', 'refund'].includes(String(input.Reason)) ||
    !('Amount' in input) ||
    !isAmount(input.Amount) ||
    !('Currency' in input) ||
    typeof input.Currency !== 'string' ||
    !/^[A-Z]{3}$/.test(input.Currency) ||
    !('IsEnd' in input) ||
    typeof input.IsEnd !== 'boolean' ||
    !('ReqTime' in input) ||
    typeof input.ReqTime !== 'string' ||
    !Number.isFinite(Date.parse(input.ReqTime)) ||
    ('RealAmount' in input && !isAmount(input.RealAmount)) ||
    ('RefTransactionID' in input &&
      input.RefTransactionID !== undefined &&
      typeof input.RefTransactionID !== 'string')
  ) {
    return null;
  }

  const timestamp = getTimestamp(input.Ts);
  if (!timestamp) return null;

  const secret = getCallbackSecret(input.AppID);
  if (!secret) return null;

  const amount = toFourDecimals(input.Amount);
  const signedMessage = [
    input.AppID,
    input.UserID,
    input.TransactionID,
    input.RoundID,
    input.Reason,
    input.GameID,
    amount,
    timestamp,
  ].join('|');

  if (!isValidSignature(secret, signedMessage, input.Sign)) return null;

  return { ...input, Ts: timestamp } as TransferCallback;
}

export function toFourDecimals(amount: number | string): string {
  const parsed = Number(amount);
  if (!Number.isFinite(parsed)) throw new Error('Invalid wallet amount.');
  return parsed.toFixed(4);
}

function isAmount(value: unknown): value is number | string {
  if (typeof value !== 'number' && typeof value !== 'string') return false;
  if (typeof value === 'string' && !/^-?\d+(?:\.\d{1,4})?$/.test(value)) return false;
  return Number.isFinite(Number(value)) && Math.abs(Number(value)) < 1_000_000_000_000;
}
