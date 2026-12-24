import { describe, expect, it } from "vitest";
import {
  createSessionToken,
  decryptToken,
  encryptToken,
  formatPairCode,
  generateIngestToken,
  generatePairCode,
  normalizePairCode,
  sha256Hex,
  verifySessionToken,
} from "../src/lib/crypto.js";

const TEST_AES_KEY = "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="; // 32 zero bytes
const TEST_SESSION_SECRET = "super-secret-session-signing-key-for-tests";

describe("crypto utilities", () => {
  it("produces deterministic lowercase 64-char SHA-256 hex digests", async () => {
    const a = await sha256Hex("hello-world");
    const b = await sha256Hex("hello-world");
    expect(a).toBe(b);
    expect(a).toMatch(/^[0-9a-f]{64}$/);
  });

  it("encrypts and decrypts tokens with AES-256-GCM using unique IVs", async () => {
    const secret = "trmnl_oauth_access_token_12345";
    const enc1 = await encryptToken(secret, TEST_AES_KEY);
    const enc2 = await encryptToken(secret, TEST_AES_KEY);

    expect(enc1).toMatch(/^v1:[^:]+:[^:]+$/);
    expect(enc1).not.toBe(enc2); // fresh random IV each call
    expect(await decryptToken(enc1, TEST_AES_KEY)).toBe(secret);
    expect(await decryptToken(enc2, TEST_AES_KEY)).toBe(secret);

    // Tampered ciphertext must fail authentication tag check
    const tampered = `${enc1.slice(0, -2)}AA`;
    await expect(decryptToken(tampered, TEST_AES_KEY)).rejects.toThrow();
  });

  it("generates unambiguous 8-char pairing codes and normalizes user input", () => {
    const { raw, formatted } = generatePairCode();
    expect(raw).toMatch(/^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{8}$/);
    expect(formatted).toBe(`${raw.slice(0, 4)}-${raw.slice(4)}`);
    expect(normalizePairCode(`  ${formatted.toLowerCase()}  `)).toBe(raw);
    expect(formatPairCode(raw.toLowerCase())).toBe(formatted);
  });

  it("generates prefixed high-entropy ingest tokens", () => {
    const tok1 = generateIngestToken();
    const tok2 = generateIngestToken();
    expect(tok1.startsWith("tc_live_")).toBe(true);
    expect(tok1.length).toBeGreaterThanOrEqual(48);
    expect(tok1).not.toBe(tok2);
  });

  it("signs, verifies, and expires HMAC session cookies", async () => {
    const now = 1_750_000_000;
    const token = await createSessionToken("user-uuid-123", TEST_SESSION_SECRET, now);

    const verified = await verifySessionToken(token, TEST_SESSION_SECRET, now + 60);
    expect(verified?.uuid).toBe("user-uuid-123");

    // Expired
    expect(await verifySessionToken(token, TEST_SESSION_SECRET, now + 3600)).toBeNull();
    // Wrong secret
    expect(await verifySessionToken(token, "wrong-secret", now + 60)).toBeNull();
    // Tampered payload
    const [payload, sig] = token.split(".");
    expect(await verifySessionToken(`${payload}x.${sig}`, TEST_SESSION_SECRET, now + 60)).toBeNull();
  });
});
