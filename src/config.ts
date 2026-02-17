import { loadUpsConfig } from './carriers/ups/ups-config.js';
import type { UpsConfig } from './carriers/ups/ups-config.js';

export interface AppConfig {
  ups?: UpsConfig;
}

export function loadConfig(env: Record<string, string | undefined> = process.env): AppConfig {
  const config: AppConfig = {};

  if (env.UPS_CLIENT_ID && env.UPS_CLIENT_SECRET) {
    config.ups = loadUpsConfig(env);
  }

  return config;
}
