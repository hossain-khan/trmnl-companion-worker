import type { JWTVerifyGetKey } from "jose";

export interface Env {
  DB: D1Database;
  ENVIRONMENT: string;
  PUBLIC_ORIGIN?: string;
  TRMNL_BASE_URL: string;
  APP_SCHEME: string;
  RETENTION_DAYS: string;
  PAIR_CODE_TTL_SECONDS: string;
  TRMNL_CLIENT_ID: string;
  TRMNL_CLIENT_SECRET: string;
  SESSION_SECRET: string;
  TOKEN_ENCRYPTION_KEY: string;
  /** Local-dev only (`wrangler dev`): enables sample `/markup` preview for `trmnlp serve`. Never enabled in production. */
  ALLOW_DEV_PREVIEW?: string;
  DEV_ACCESS_TOKEN?: string;
  /** Optional git commit SHA injected at deploy time. */
  COMMIT_SHA?: string;
  WORKERS_CI_COMMIT_SHA?: string;
  /** Native Cloudflare Workers version metadata binding. */
  CF_VERSION_METADATA?: WorkerVersionMetadata;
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

/** Public links may use a custom domain even when the request came through an alias. */
export function getPublicOrigin(env: Env, requestUrl: string): string {
  if (env.PUBLIC_ORIGIN === undefined) return new URL(requestUrl).origin;

  const url = new URL(env.PUBLIC_ORIGIN);
  if (url.protocol !== "https:" || url.href !== `${url.origin}/`) {
    throw new Error("PUBLIC_ORIGIN must be an HTTPS origin without credentials, path, query or fragment");
  }
  return url.origin;
}

export function getRetentionDays(env: Env): number {
  const parsed = Number.parseInt(env.RETENTION_DAYS, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 30;
}

export function getPairCodeTtlSeconds(env: Env): number {
  const parsed = Number.parseInt(env.PAIR_CODE_TTL_SECONDS, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 600;
}
