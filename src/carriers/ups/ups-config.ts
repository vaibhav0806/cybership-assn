import { ConfigurationError } from '../../types/errors.js';

export interface UpsConfig {
  clientId: string;
  clientSecret: string;
  baseUrl: string;
  accountNumber?: string;
  timeoutMs: number;
}

export function loadUpsConfig(env: Record<string, string | undefined> = process.env): UpsConfig {
  const clientId = env.UPS_CLIENT_ID;
  const clientSecret = env.UPS_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    throw new ConfigurationError(
      'UPS_CLIENT_ID and UPS_CLIENT_SECRET are required',
      { carrierId: 'ups' },
    );
  }

  return {
    clientId,
    clientSecret,
    baseUrl: env.UPS_BASE_URL ?? 'https://onlinetools.ups.com',
    accountNumber: env.UPS_ACCOUNT_NUMBER,
    timeoutMs: Number(env.UPS_TIMEOUT_MS) || 10_000,
  };
}
