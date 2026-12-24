import type { Context } from "hono";
import type { ContentfulStatusCode } from "hono/utils/http-status";

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
  };
}

export function apiError(
  c: Context,
  status: ContentfulStatusCode,
  code: string,
  message: string,
): Response {
  const body: ApiErrorBody = { error: { code, message } };
  return c.json(body, status);
}

export function extractBearerToken(authHeader: string | undefined): string | null {
  if (!authHeader) return null;
  const match = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
  const token = match?.[1]?.trim();
  return token && token.length > 0 ? token : null;
}

/**
 * Validates that an installation callback URL is HTTPS, has no embedded credentials,
 * matches the configured trusted TRMNL origin, and targets TRMNL's plugin settings
 * callback path while preserving opaque query parameters untouched.
 */
export function isSafeRedirectUrl(rawUrl: string, trustedBaseUrl?: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:") return false;
    if (parsed.username !== "" || parsed.password !== "") return false;
    if (trustedBaseUrl) {
      const trusted = new URL(trustedBaseUrl);
      if (parsed.origin !== trusted.origin) return false;
      const validCallbackPath =
        parsed.pathname === "/plugin_settings/new" ||
        parsed.pathname.startsWith("/plugin_settings/");
      if (!validCallbackPath) return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export type JsonBodyResult =
  | { ok: true; data: unknown }
  | { ok: false; status: 400 | 413 | 415; code: string; message: string };

/**
 * Strictly validates Content-Type (`application/json`) and reads the request body
 * with a hard stream byte limit (prevents chunked-transfer bypass of Content-Length).
 */
export async function readJsonWithLimit(
  req: Request,
  maxBytes: number,
): Promise<JsonBodyResult> {
  const contentType = req.headers.get("content-type") ?? "";
  const mediaType = contentType.split(";")[0]?.trim().toLowerCase() ?? "";
  if (mediaType !== "application/json") {
    return {
      ok: false,
      status: 415,
      code: "UNSUPPORTED_MEDIA_TYPE",
      message: "Content-Type must be application/json.",
    };
  }

  const contentLengthHeader = req.headers.get("content-length");
  if (contentLengthHeader !== null) {
    const declared = Number.parseInt(contentLengthHeader, 10);
    if (Number.isFinite(declared) && declared > maxBytes) {
      return {
        ok: false,
        status: 413,
        code: "PAYLOAD_TOO_LARGE",
        message: `Request body exceeds ${maxBytes} byte limit.`,
      };
    }
  }

  if (!req.body) {
    return {
      ok: false,
      status: 400,
      code: "INVALID_JSON",
      message: "Request body is required.",
    };
  }

  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        totalBytes += value.byteLength;
        if (totalBytes > maxBytes) {
          await reader.cancel();
          return {
            ok: false,
            status: 413,
            code: "PAYLOAD_TOO_LARGE",
            message: `Request body exceeds ${maxBytes} byte limit.`,
          };
        }
        chunks.push(value);
      }
    }
  } catch {
    return {
      ok: false,
      status: 400,
      code: "INVALID_JSON",
      message: "Failed to read request body.",
    };
  }

  const combined = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.byteLength;
  }

  const text = new TextDecoder().decode(combined);
  try {
    const parsed: unknown = JSON.parse(text);
    return { ok: true, data: parsed };
  } catch {
    return {
      ok: false,
      status: 400,
      code: "INVALID_JSON",
      message: "Malformed JSON payload.",
    };
  }
}

export type TextBodyResult =
  | { ok: true; text: string }
  | { ok: false; status: 400 | 413 | 415; code: string; message: string };

/**
 * Reads a request body as UTF-8 text with a hard streaming byte limit.
 * Optionally requires an exact media type when a non-empty body is present.
 */
export async function readTextWithLimit(
  req: Request,
  maxBytes: number,
  options?: { requiredMediaType?: string; allowEmpty?: boolean },
): Promise<TextBodyResult> {
  const contentLengthHeader = req.headers.get("content-length");
  if (contentLengthHeader !== null) {
    const declared = Number.parseInt(contentLengthHeader, 10);
    if (Number.isFinite(declared) && declared > maxBytes) {
      return {
        ok: false,
        status: 413,
        code: "PAYLOAD_TOO_LARGE",
        message: `Request body exceeds ${maxBytes} byte limit.`,
      };
    }
  }

  if (!req.body) {
    if (options?.allowEmpty) {
      return { ok: true, text: "" };
    }
    return {
      ok: false,
      status: 400,
      code: "INVALID_BODY",
      message: "Request body is required.",
    };
  }

  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        totalBytes += value.byteLength;
        if (totalBytes > maxBytes) {
          await reader.cancel();
          return {
            ok: false,
            status: 413,
            code: "PAYLOAD_TOO_LARGE",
            message: `Request body exceeds ${maxBytes} byte limit.`,
          };
        }
        chunks.push(value);
      }
    }
  } catch {
    return {
      ok: false,
      status: 400,
      code: "INVALID_BODY",
      message: "Failed to read request body.",
    };
  }

  if (totalBytes === 0 && options?.allowEmpty) {
    return { ok: true, text: "" };
  }

  if (options?.requiredMediaType) {
    const contentType = req.headers.get("content-type") ?? "";
    const mediaType = contentType.split(";")[0]?.trim().toLowerCase() ?? "";
    if (mediaType !== options.requiredMediaType) {
      return {
        ok: false,
        status: 415,
        code: "UNSUPPORTED_MEDIA_TYPE",
        message: `Content-Type must be ${options.requiredMediaType}.`,
      };
    }
  }

  const combined = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.byteLength;
  }

  return { ok: true, text: new TextDecoder().decode(combined) };
}

export interface StructuredLogEvent {
  event: string;
  route: string;
  status: number;
  deviceIdHash?: string;
  source?: string;
  durationMs?: number;
}

/**
 * Privacy-safe structured JSON logger.
 * Never log request bodies, health/screen metrics, pairing codes, tokens, or raw user UUIDs.
 */
export function logStructured(entry: StructuredLogEvent): void {
  console.log(JSON.stringify(entry));
}
