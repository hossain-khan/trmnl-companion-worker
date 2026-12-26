// Run against local Wrangler. The portal's authenticated stylesheet is checked
// directly here, and its presence in the HTML is covered by Vitest.
import assert from "node:assert/strict";

const origin = new URL(process.argv[2] ?? "http://127.0.0.1:8787");
const stylesheets = new Set(["/assets/css/portal.css"]);

for (const [path, status] of [["/", 200], ["/docs", 200], ["/portal", 401], ["/install", 400]]) {
  const response = await fetch(new URL(path, origin), { redirect: "manual" });
  assert.equal(response.status, status, path);
  const html = await response.text();
  const links = [...html.matchAll(/<link rel="stylesheet" href="(\/assets\/css\/[^"]+)"\s*\/?>/g)];
  assert.ok(links.length, `No stylesheets linked from ${path}`);
  for (const [, href] of links) stylesheets.add(href);
  console.log(`${path}: ${Buffer.byteLength(html)} HTML bytes, ${links.length} stylesheet links`);
}

for (const path of stylesheets) {
  const url = new URL(path, origin);
  const first = await fetch(url);
  assert.equal(first.status, 200, path);
  assert.match(first.headers.get("Content-Type") ?? "", /^text\/css\b/i, path);
  assert.match(first.headers.get("Cache-Control") ?? "", /\b(?:no-cache|max-age=0)\b/i, path);
  const etag = first.headers.get("ETag");
  assert.ok(etag, `Missing ETag for ${path}`);
  const bytes = (await first.arrayBuffer()).byteLength;
  assert.ok(bytes > 0, path);
  const repeat = await fetch(url, { headers: { "If-None-Match": etag } });
  assert.equal(repeat.status, 304, path);
  console.log(`${path}: ${bytes} CSS bytes on first load, 304 on revalidation`);
}
