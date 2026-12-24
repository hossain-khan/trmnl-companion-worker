/**
 * Local TRMNL /markup smoke simulator against a running `wrangler dev` server.
 *
 * Usage:
 *   npm run dev          # terminal 1 (with ALLOW_DEV_PREVIEW=true in .dev.vars)
 *   npm run simulate     # terminal 2 (optional base URL & mode args)
 */
const base = (process.argv[2] || "http://localhost:8787").replace(/\/+$/, "");
const mode = process.argv[3] || "combined";
const token = process.env.DEV_ACCESS_TOKEN || "dev-local-token";

async function main() {
  console.log(`Simulating TRMNL requests against ${base} (mode=${mode})...\n`);

  const healthRes = await fetch(`${base}/healthz`);
  console.log(`GET /healthz -> ${healthRes.status}`, await healthRes.json());

  const docsRes = await fetch(`${base}/docs`);
  console.log(`GET /docs    -> ${docsRes.status} (${(await docsRes.text()).length} bytes HTML)`);

  const formBody = new URLSearchParams({
    user_uuid: "00000000-0000-4000-8000-000000000000",
    "trmnl[device][width]": "800",
    "trmnl[device][height]": "480",
    "trmnl[device][orientation]": "landscape",
  }).toString();

  const started = performance.now();
  const markupRes = await fetch(`${base}/markup?mode=${encodeURIComponent(mode)}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: formBody,
  });
  const elapsedMs = Math.round(performance.now() - started);

  if (!markupRes.ok) {
    console.error(`POST /markup failed (${markupRes.status}):`, await markupRes.text());
    process.exit(1);
  }

  const json = await markupRes.json();
  const requiredKeys = [
    "markup",
    "markup_half_horizontal",
    "markup_half_vertical",
    "markup_quadrant",
  ];
  const missing = requiredKeys.filter((k) => typeof json[k] !== "string" || json[k].length === 0);
  if (missing.length > 0) {
    console.error("Missing required keys in /markup response:", missing);
    process.exit(1);
  }

  console.log(`POST /markup -> ${markupRes.status} in ${elapsedMs}ms (TRMNL budget: 10,000ms)`);
  for (const key of requiredKeys) {
    console.log(`  - ${key}: ${json[key].length} bytes`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
