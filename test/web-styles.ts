import { expect } from "vitest";

export function expectWebStyles(html: string, page?: "site" | "portal"): void {
  const stylesheets = [...html.matchAll(/<link rel="stylesheet" href="([^"]+)"\s*\/?>/g)]
    .map((link) => link[1]);
  expect(stylesheets).toEqual([
    "/assets/css/theme.css",
    "/assets/css/components.css",
    ...(page ? [`/assets/css/${page}.css`] : []),
  ]);
  expect(html).not.toMatch(/<style\b|\sstyle\s*=/i);
}

export function expectExternalStylePolicy(response: Response, cacheControl: string): void {
  expect(response.headers.get("Content-Security-Policy")?.split("; ")).toContain("style-src 'self'");
  expect(response.headers.get("Referrer-Policy")).toBe("same-origin");
  expect(response.headers.get("Cache-Control")).toBe(cacheControl);
}
