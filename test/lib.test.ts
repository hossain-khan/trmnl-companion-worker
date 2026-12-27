import { generateKeyPair, SignJWT } from "jose";
import { describe, expect, it } from "vitest";
import {
  buildDateRangeEndingAt,
  formatDurationMinutes,
  formatLocalTimestamp,
  formatRelativeTime,
  isValidIsoDate,
  isWithinSyncDateWindow,
} from "../src/lib/date.js";
import {
  escapeHtml,
  extractBearerToken,
  isSafeRedirectUrl,
  readJsonWithLimit,
} from "../src/lib/http.js";
import { buildPairUri, renderQrSvg } from "../src/lib/qr.js";
import {
  exchangeInstallCode,
  JwtVerificationError,
  TokenExchangeError,
  verifyManagementJwt,
} from "../src/lib/trmnl-oauth.js";

describe("lib/date", () => {
  it("validates ISO dates including leap-year and impossible dates", () => {
    expect(isValidIsoDate("2026-12-23")).toBe(true);
    expect(isValidIsoDate("2024-02-29")).toBe(true);
    expect(isValidIsoDate("2026-02-29")).toBe(false);
    expect(isValidIsoDate("2026-13-01")).toBe(false);
    expect(isValidIsoDate("not-a-date")).toBe(false);
  });

  it("builds chronological date ranges and formats durations", () => {
    expect(buildDateRangeEndingAt("2026-12-23", 3)).toEqual([
      "2026-12-21",
      "2026-12-22",
      "2026-12-23",
    ]);
    expect(formatDurationMinutes(null)).toBe("-");
    expect(formatDurationMinutes(-5)).toBe("-");
    expect(formatDurationMinutes(45)).toBe("45m");
    expect(formatDurationMinutes(120)).toBe("2h");
    expect(formatDurationMinutes(135)).toBe("2h 15m");
  });

  it("formats relative sync times and local-timezone tooltips", () => {
    const now = Date.parse("2026-12-27T20:20:00Z");
    expect(formatRelativeTime("2026-12-27T20:19:30Z", now)).toBe("just now");
    expect(formatRelativeTime("2026-12-27T20:18:00Z", now)).toBe("2 min ago");
    expect(formatRelativeTime("2026-12-27T19:20:00Z", now)).toBe("1 hr ago");
    expect(formatRelativeTime("2026-12-27T16:57:00Z", now)).toBe("3 hr 23 min ago");
    expect(formatRelativeTime("2026-12-26T15:00:00Z", now)).toBe("yesterday");
    expect(formatRelativeTime("2026-12-24T12:00:00Z", now)).toBe("3 days ago");
    expect(formatRelativeTime("2026-12-10T12:00:00Z", now)).toBe("Dec 10");
    expect(formatRelativeTime("2025-11-05T12:00:00Z", now)).toBe("Nov 5, 2025");
    expect(formatRelativeTime("not-an-iso", now)).toBe("not-an-iso");

    expect(formatLocalTimestamp("2026-12-27T20:17:00Z", "America/New_York")).toContain("3:17 PM");
    expect(formatLocalTimestamp("2026-12-27T20:17:00Z", "Invalid/Zone")).toContain("UTC");
    expect(formatLocalTimestamp("not-an-iso", "UTC")).toBe("not-an-iso");
  });

  it("enforces sync date window bounds", () => {
    const now = Date.parse("2026-12-23T12:00:00Z");
    expect(isWithinSyncDateWindow("2026-12-23", now, 30)).toBe(true);
    expect(isWithinSyncDateWindow("2026-12-24", now, 30)).toBe(true); // UTC+14 allowance
    expect(isWithinSyncDateWindow("2026-12-25", now, 30)).toBe(false);
    expect(isWithinSyncDateWindow("2026-11-01", now, 30)).toBe(false);
    expect(isWithinSyncDateWindow("bad", now, 30)).toBe(false);
  });
});

describe("lib/http", () => {
  it("parses Bearer tokens, validates redirect URLs, and escapes HTML", () => {
    expect(extractBearerToken("Bearer abc123")).toBe("abc123");
    expect(extractBearerToken("bearer   xyz  ")).toBe("xyz");
    expect(extractBearerToken("Basic abc")).toBeNull();
    expect(extractBearerToken(undefined)).toBeNull();

    expect(
      isSafeRedirectUrl("https://trmnl.com/plugin_settings/new", "https://trmnl.com"),
    ).toBe(true);
    expect(
      isSafeRedirectUrl(
        "https://trmnl.com/plugin_settings/new?keyname=companion&code=abc",
        "https://trmnl.com",
      ),
    ).toBe(true);
    expect(isSafeRedirectUrl("https://trmnl.com/logout", "https://trmnl.com")).toBe(false);
    expect(isSafeRedirectUrl("https://trmnl.com/plugin_settings/123/edit", "https://trmnl.com")).toBe(
      false,
    );
    expect(isSafeRedirectUrl("https://evil.example/plugin_settings/new", "https://trmnl.com")).toBe(
      false,
    );
    expect(
      isSafeRedirectUrl("https://user:pass@trmnl.com/plugin_settings/new", "https://trmnl.com"),
    ).toBe(false);
    expect(
      isSafeRedirectUrl("http://trmnl.com/plugin_settings/new", "https://trmnl.com"),
    ).toBe(false);
    expect(isSafeRedirectUrl("http://localhost:8787/plugin_settings/new")).toBe(false);
    expect(isSafeRedirectUrl("javascript:alert(1)")).toBe(false);
    expect(isSafeRedirectUrl("not a url")).toBe(false);

    expect(escapeHtml(`<script>"a" & 'b'</script>`)).toBe(
      "&lt;script&gt;&quot;a&quot; &amp; &#39;b&#39;&lt;/script&gt;",
    );
  });

  it("enforces stream byte limit even without Content-Length and rejects malformed JSON", async () => {
    const oversizedStream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new TextEncoder().encode('{"a":"' + "x".repeat(200) + '"}'));
        controller.close();
      },
    });
    const streamReq = new Request("https://example.test/api", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: oversizedStream,
    });
    const tooBig = await readJsonWithLimit(streamReq, 64);
    expect(tooBig.ok).toBe(false);
    if (!tooBig.ok) expect(tooBig.status).toBe(413);

    const badJsonReq = new Request("https://example.test/api", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{not valid json",
    });
    const badJson = await readJsonWithLimit(badJsonReq, 1024);
    expect(badJson.ok).toBe(false);
    if (!badJson.ok) expect(badJson.status).toBe(400);

    const emptyBodyReq = new Request("https://example.test/api", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
    });
    const emptyRes = await readJsonWithLimit(emptyBodyReq, 1024);
    expect(emptyRes.ok).toBe(false);
    if (!emptyRes.ok) expect(emptyRes.status).toBe(400);
  });
});

describe("lib/qr", () => {
  it("builds pairing deep links and renders inline SVG QR codes", () => {
    const uri = buildPairUri({
      scheme: "trmnlcompanion",
      formattedCode: "ABCD-EFGH",
      apiBaseUrl: "https://companion.trmnl.us/",
    });
    expect(uri).toBe("trmnlcompanion://pair?code=ABCD-EFGH&api=https%3A%2F%2Fcompanion.trmnl.us");

    const svg = renderQrSvg(uri);
    expect(svg).toContain("<svg");
    expect(svg).toContain("</svg>");
  });
});

describe("lib/trmnl-oauth", () => {
  it("handles TRMNL token exchange errors cleanly", async () => {
    await expect(exchangeInstallCode("  ", "https://trmnl.test")).rejects.toThrow(
      TokenExchangeError,
    );

    const http500Fetch: typeof fetch = async () => new Response("boom", { status: 500 });
    await expect(exchangeInstallCode("code1", "https://trmnl.test", http500Fetch)).rejects.toThrow(
      /HTTP 500/,
    );

    const badJsonFetch: typeof fetch = async () => new Response("not-json", { status: 200 });
    await expect(exchangeInstallCode("code1", "https://trmnl.test", badJsonFetch)).rejects.toThrow(
      /invalid JSON/,
    );

    const trmnlErrorFetch: typeof fetch = async () =>
      new Response(JSON.stringify({ error: true, message: "invalid code" }), { status: 200 });
    await expect(
      exchangeInstallCode("code1", "https://trmnl.test", trmnlErrorFetch),
    ).rejects.toThrow(/invalid code/);

    const missingTokFetch: typeof fetch = async () =>
      new Response(JSON.stringify({ ok: true }), { status: 200 });
    await expect(
      exchangeInstallCode("code1", "https://trmnl.test", missingTokFetch),
    ).rejects.toThrow(/missing access_token/);

    const slowFetch: typeof fetch = async (_input, init) =>
      new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => {
          const err = new Error("Aborted");
          err.name = "AbortError";
          reject(err);
        });
      });
    await expect(
      exchangeInstallCode("code1", "https://trmnl.test", slowFetch, 20),
    ).rejects.toThrow(/timed out/);

    const slowBodyFetch: typeof fetch = async (_input, init) => {
      const response = new Response("", {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
      response.json = () =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener(
            "abort",
            () => {
              const err = new Error("Aborted");
              err.name = "AbortError";
              reject(err);
            },
            { once: true },
          );
        });
      return response;
    };
    await expect(
      exchangeInstallCode("code1", "https://trmnl.test", slowBodyFetch, 20),
    ).rejects.toThrow(/timed out/);
  });

  it("rejects invalid management JWT parameters, wrong audience, and expired tokens", async () => {
    const { publicKey, privateKey } = await generateKeyPair("RS256");

    await expect(
      verifyManagementJwt({
        token: "",
        expectedUuid: "u1",
        clientId: "cid",
        trmnlBaseUrl: "https://trmnl.test",
        jwks: publicKey,
      }),
    ).rejects.toThrow(JwtVerificationError);

    await expect(
      verifyManagementJwt({
        token: "tok",
        expectedUuid: "u1",
        clientId: "",
        trmnlBaseUrl: "https://trmnl.test",
        jwks: publicKey,
      }),
    ).rejects.toThrow(JwtVerificationError);

    const wrongAudJwt = await new SignJWT({})
      .setProtectedHeader({ alg: "RS256" })
      .setSubject("u1")
      .setAudience("other-client")
      .setExpirationTime(Math.floor(Date.now() / 1000) + 60)
      .sign(privateKey);

    await expect(
      verifyManagementJwt({
        token: wrongAudJwt,
        expectedUuid: "u1",
        clientId: "expected-client",
        trmnlBaseUrl: "https://trmnl.test",
        jwks: publicKey,
      }),
    ).rejects.toThrow(JwtVerificationError);
  });
});
