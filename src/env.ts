import type { JWTVerifyGetKey } from "jose";

export interface Env {
  DB: D1Database;
  ENVIRONMENT: string;
  TRMNL_BASE_URL: string;
  APP_SCHEME: string;
  RETENTION_DAYS: string;
  PAIR_CODE_TTL_SECONDS: string;
  TRMNL_CLIENT_ID: string;
  TRMNL_CLIENT_SECRET: string;
  SESSION_SECRET: string;
  TOKEN_ENCRYPTION_KEY: string;
}

export interface AppVariables {
  accountId?: string;
  deviceId?: string;
  sessionUuid?: string;
}

export interface AppRuntimeDeps {
  fetchImpl?: typeof fetch;
  jwks?: JWTVerifyGetKey | CryptoKey;
  nowMs?: () => number;
}

export type AppContextEnv = {
  Bindings: Env;
  Variables: AppVariables;
};

export function getRetentionDays(env: Env): number {
  const parsed = Number.parseInt(env.RETENTION_DAYS, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 30;
}

export function getPairCodeTtlSeconds(env: Env): number {
  const parsed = Number.parseInt(env.PAIR_CODE_TTL_SECONDS, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 600;
}
