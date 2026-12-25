import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from "jose";

export class TokenExchangeError extends Error {
  constructor(
    message: string,
    public readonly statusCode: 400 | 502 = 502,
  ) {
    super(message);
    this.name = "TokenExchangeError";
  }
}

export class JwtVerificationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "JwtVerificationError";
  }
}

export interface VerifiedManagementClaims {
  sub: string;
  aud: string | string[];
  iat?: number;
  exp?: number;
}

const jwksCache = new Map<string, JWTVerifyGetKey>();

function getRemoteJwks(trmnlBaseUrl: string): JWTVerifyGetKey {
  const jwksUrl = `${trmnlBaseUrl.replace(/\/+$/, "")}/.well-known/jwks.json`;
  let resolver = jwksCache.get(jwksUrl);
  if (!resolver) {
    resolver = createRemoteJWKSet(new URL(jwksUrl), {
      cacheMaxAge: 10 * 60 * 1000,
      cooldownDuration: 30 * 1000,
    });
    jwksCache.set(jwksUrl, resolver);
  }
  return resolver;
}

const DEFAULT_OAUTH_TIMEOUT_MS = 8000;

/**
 * Exchanges a TRMNL installation `code` for an `access_token`.
 * TRMNL responds with HTTP 200 + `{ error: true, message }` on invalid codes,
 * so both HTTP status and JSON body are validated.
 */
export async function exchangeInstallCode(
  code: string,
  trmnlBaseUrl: string,
  fetchImpl: typeof fetch = fetch,
  timeoutMs: number = DEFAULT_OAUTH_TIMEOUT_MS,
): Promise<string> {
  const trimmedCode = code.trim();
  if (!trimmedCode) {
    throw new TokenExchangeError("Missing installation code", 400);
  }

  const endpoint = `${trmnlBaseUrl.replace(/\/+$/, "")}/oauth/token`;
  const body = new URLSearchParams({ code: trimmedCode }).toString();

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  let data: unknown;
  try {
    const res = await fetchImpl(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "application/json",
      },
      body,
      signal: controller.signal,
    });

    if (!res.ok) {
      throw new TokenExchangeError(`TRMNL token endpoint responded with HTTP ${res.status}`, 502);
    }

    try {
      data = await res.json();
    } catch (err) {
      if (controller.signal.aborted || (err instanceof Error && err.name === "AbortError")) {
        throw new TokenExchangeError("TRMNL token endpoint timed out", 502);
      }
      throw new TokenExchangeError("TRMNL token endpoint returned invalid JSON", 502);
    }
  } catch (err) {
    if (err instanceof TokenExchangeError) {
      throw err;
    }
    if (controller.signal.aborted || (err instanceof Error && err.name === "AbortError")) {
      throw new TokenExchangeError("TRMNL token endpoint timed out", 502);
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }

  if (typeof data !== "object" || data === null) {
    throw new TokenExchangeError("TRMNL token endpoint returned unexpected payload", 502);
  }

  const payload = data as { access_token?: unknown; error?: unknown; message?: unknown };
  if (payload.error) {
    const msg =
      typeof payload.message === "string" ? payload.message : "TRMNL rejected installation code";
    throw new TokenExchangeError(msg, 400);
  }

  if (typeof payload.access_token !== "string" || payload.access_token.length === 0) {
    throw new TokenExchangeError("TRMNL token response missing access_token", 502);
  }

  return payload.access_token;
}

/**
 * Verifies the RS256 JWT TRMNL appends to `plugin_management_url` (`/manage?uuid=...&jwt=...`).
 */
export async function verifyManagementJwt(params: {
  token: string;
  expectedUuid: string;
  clientId: string;
  trmnlBaseUrl: string;
  jwks?: JWTVerifyGetKey | CryptoKey;
  currentDate?: Date;
}): Promise<VerifiedManagementClaims> {
  const { token, expectedUuid, clientId, trmnlBaseUrl, jwks, currentDate } = params;

  if (!token || !expectedUuid) {
    throw new JwtVerificationError("Missing uuid or jwt parameter");
  }
  if (!clientId) {
    throw new JwtVerificationError("Server missing TRMNL_CLIENT_ID configuration");
  }

  const keyResolver = jwks ?? getRemoteJwks(trmnlBaseUrl);

  try {
    const { payload } = await jwtVerify(token, keyResolver as JWTVerifyGetKey, {
      algorithms: ["RS256"],
      requiredClaims: ["exp"],
      audience: clientId,
      subject: expectedUuid,
      ...(currentDate ? { currentDate } : {}),
    });

    if (payload.sub !== expectedUuid) {
      throw new JwtVerificationError("JWT subject does not match uuid");
    }

    return {
      sub: payload.sub,
      aud: payload.aud ?? clientId,
      iat: payload.iat,
      exp: payload.exp,
    };
  } catch (err) {
    if (err instanceof JwtVerificationError) throw err;
    const message = err instanceof Error ? err.message : "JWT verification failed";
    throw new JwtVerificationError(message);
  }
}
