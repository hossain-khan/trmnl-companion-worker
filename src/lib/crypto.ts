const encoder = new TextEncoder();
const decoder = new TextDecoder();

/** Unambiguous Crockford-like alphabet (no 0/O, 1/I/L) for human-typed 8-char pairing codes. */
const PAIR_CODE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
const PAIR_CODE_LENGTH = 8;

export const SESSION_COOKIE_NAME = "tc_portal_session";
export const SESSION_TTL_SECONDS = 30 * 60; // 30 minutes

export interface SessionPayload {
  uuid: string;
  exp: number;
}

function bytesToHex(bytes: Uint8Array): string {
  let out = "";
  for (let i = 0; i < bytes.length; i++) {
    out += bytes[i]!.toString(16).padStart(2, "0");
  }
  return out;
}

export function toBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]!);
  }
  return btoa(binary);
}

export function fromBase64(input: string): Uint8Array<ArrayBuffer> {
  const binary = atob(input);
  const bytes = new Uint8Array(new ArrayBuffer(binary.length));
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function toBase64Url(bytes: Uint8Array): string {
  return toBase64(bytes).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function fromBase64Url(input: string): Uint8Array<ArrayBuffer> {
  const padded =
    input.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (input.length % 4)) % 4);
  return fromBase64(padded);
}

export async function sha256Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(input));
  return bytesToHex(new Uint8Array(digest));
}

export function randomBase64Url(byteLength: number): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return toBase64Url(bytes);
}

export function generateIngestToken(): string {
  return `tc_live_${randomBase64Url(32)}`;
}

/**
 * Generates an 8-character unbiased random pairing code (formatted as XXXX-XXXX for display).
 */
export function generatePairCode(): { raw: string; formatted: string } {
  const alphabetLen = PAIR_CODE_ALPHABET.length;
  const maxUnbiased = Math.floor(256 / alphabetLen) * alphabetLen;
  const chars: string[] = [];

  while (chars.length < PAIR_CODE_LENGTH) {
    const buf = new Uint8Array(16);
    crypto.getRandomValues(buf);
    for (let i = 0; i < buf.length && chars.length < PAIR_CODE_LENGTH; i++) {
      const val = buf[i]!;
      if (val < maxUnbiased) {
        chars.push(PAIR_CODE_ALPHABET[val % alphabetLen]!);
      }
    }
  }

  const raw = chars.join("");
  return { raw, formatted: formatPairCode(raw) };
}

export function normalizePairCode(input: string): string {
  return input.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

export function formatPairCode(raw: string): string {
  const clean = normalizePairCode(raw);
  if (clean.length === 8) {
    return `${clean.slice(0, 4)}-${clean.slice(4)}`;
  }
  return clean;
}

async function importAesKey(base64Key: string): Promise<CryptoKey> {
  const raw = fromBase64(base64Key.trim());
  if (raw.byteLength !== 32) {
    throw new Error("TOKEN_ENCRYPTION_KEY must decode to exactly 32 bytes (AES-256-GCM)");
  }
  return crypto.subtle.importKey("raw", raw, { name: "AES-GCM" }, false, ["encrypt", "decrypt"]);
}

/**
 * Encrypts a secret string with AES-256-GCM using a fresh 12-byte IV.
 * Output format: `v1:<base64(iv)>:<base64(ciphertext+tag)>`
 */
export async function encryptToken(plaintext: string, base64Key: string): Promise<string> {
  const key = await importAesKey(base64Key);
  const iv = new Uint8Array(new ArrayBuffer(12));
  crypto.getRandomValues(iv);
  const ciphertext = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    encoder.encode(plaintext),
  );
  return `v1:${toBase64(iv)}:${toBase64(new Uint8Array(ciphertext))}`;
}

export async function decryptToken(encrypted: string, base64Key: string): Promise<string> {
  const parts = encrypted.split(":");
  if (parts.length !== 3 || parts[0] !== "v1" || !parts[1] || !parts[2]) {
    throw new Error("Unsupported encrypted token format");
  }
  const key = await importAesKey(base64Key);
  const iv = fromBase64(parts[1]);
  const ciphertext = fromBase64(parts[2]);
  if (iv.byteLength !== 12) {
    throw new Error("Invalid AES-GCM IV length");
  }
  const plaintext = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, ciphertext);
  return decoder.decode(plaintext);
}

async function importHmacKey(secret: string): Promise<CryptoKey> {
  if (!secret) {
    throw new Error("SESSION_SECRET must not be empty");
  }
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

export async function createSessionToken(
  uuid: string,
  secret: string,
  nowSeconds: number = Math.floor(Date.now() / 1000),
): Promise<string> {
  const payload: SessionPayload = {
    uuid,
    exp: nowSeconds + SESSION_TTL_SECONDS,
  };
  const payloadB64 = toBase64Url(encoder.encode(JSON.stringify(payload)));
  const key = await importHmacKey(secret);
  const sig = await crypto.subtle.sign("HMAC", key, encoder.encode(payloadB64));
  return `${payloadB64}.${toBase64Url(new Uint8Array(sig))}`;
}

export type SessionInspection =
  | { status: "valid"; payload: SessionPayload }
  | { status: "expired"; payload: SessionPayload }
  | { status: "invalid" };

/**
 * Constant-time verification of an HMAC-SHA256 signed session cookie using Web Crypto,
 * distinguishing an expired (but validly signed) cookie from a missing or invalid one.
 */
export async function inspectSessionToken(
  token: string | undefined,
  secret: string,
  nowSeconds: number = Math.floor(Date.now() / 1000),
): Promise<SessionInspection> {
  if (!token || !secret) return { status: "invalid" };
  const parts = token.split(".");
  if (parts.length !== 2) return { status: "invalid" };
  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return { status: "invalid" };

  try {
    const key = await importHmacKey(secret);
    const sigBytes = fromBase64Url(sigB64);
    const valid = await crypto.subtle.verify(
      "HMAC",
      key,
      sigBytes,
      encoder.encode(payloadB64),
    );
    if (!valid) return { status: "invalid" };

    const payload = JSON.parse(decoder.decode(fromBase64Url(payloadB64))) as Partial<SessionPayload>;
    if (typeof payload.uuid !== "string" || typeof payload.exp !== "number") {
      return { status: "invalid" };
    }
    const verified: SessionPayload = { uuid: payload.uuid, exp: payload.exp };
    if (payload.exp <= nowSeconds) return { status: "expired", payload: verified };
    return { status: "valid", payload: verified };
  } catch {
    return { status: "invalid" };
  }
}

/**
 * Constant-time verification of an HMAC-SHA256 signed session cookie using Web Crypto.
 */
export async function verifySessionToken(
  token: string | undefined,
  secret: string,
  nowSeconds: number = Math.floor(Date.now() / 1000),
): Promise<SessionPayload | null> {
  const result = await inspectSessionToken(token, secret, nowSeconds);
  return result.status === "valid" ? result.payload : null;
}
