import assert from "node:assert/strict";
import { spawn, execFile } from "node:child_process";
import { createHmac, randomBytes } from "node:crypto";
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { chromium } from "playwright-core";

const wrangler = fileURLToPath(
  new URL("../node_modules/wrangler/bin/wrangler.js", import.meta.url),
);
const project = new URL("../", import.meta.url);
const sessionSecret = randomBytes(32).toString("hex");
const userUuid = "11111111-2222-4333-8444-555555555555";
const fixtureSql = `
  INSERT INTO accounts
    (id, trmnl_user_uuid, plugin_setting_id, access_token_hash, access_token_enc,
     timezone, created_at, updated_at)
  VALUES
    ('browser-account', '${userUuid}', 42, 'fixture-hash', 'fixture-placeholder',
     'America/New_York', datetime('now'), datetime('now'));
  INSERT INTO devices (id, account_id, device_name, token_hash, created_at)
  VALUES
    ('first-device', 'browser-account', 'Test Phone', 'fixture-device-1', datetime('now')),
    ('second-device', 'browser-account', 'Spare Phone', 'fixture-device-2', datetime('now'));
`;

let persistence;
let worker;
let browser;
let origin;

async function runWrangler(args) {
  await promisify(execFile)(process.execPath, [wrangler, ...args], {
    cwd: project,
    env: { ...process.env, CI: "1" },
  });
}

async function availablePort() {
  const server = createServer().listen(0, "127.0.0.1");
  await once(server, "listening");
  const { port } = server.address();
  await new Promise((resolve) => server.close(resolve));
  return port;
}

before(async () => {
  browser = await chromium.launch({
    executablePath: process.env.PORTAL_CHROMIUM_PATH || undefined,
  });
  persistence = await mkdtemp(join(tmpdir(), "trmnl-portal-browser-"));
  const local = ["--local", "--persist-to", persistence];
  await runWrangler([
    "d1",
    "migrations",
    "apply",
    "trmnl-companion-db",
    ...local,
  ]);
  await runWrangler([
    "d1",
    "execute",
    "trmnl-companion-db",
    ...local,
    "--command",
    fixtureSql,
  ]);

  const port = await availablePort();
  origin = `http://127.0.0.1:${port}`;
  worker = spawn(
    process.execPath,
    [
      wrangler,
      "dev",
      "--ip",
      "127.0.0.1",
      "--port",
      String(port),
      ...local,
      "--var",
      `SESSION_SECRET:${sessionSecret}`,
      "--var",
      "PUBLIC_ORIGIN:https://portal-test.example",
      "--var",
      "PAIR_CODE_TTL_SECONDS:90",
    ],
    { cwd: project, stdio: "ignore" },
  );

  for (let attempt = 0; attempt < 100; attempt++) {
    if (worker.exitCode !== null) break;
    const response = await fetch(`${origin}/healthz`).catch(() => null);
    if (response?.ok) return;
    await delay(100);
  }
  throw new Error("Local Wrangler did not start");
});

after(async () => {
  await browser?.close();
  if (worker && worker.exitCode === null && worker.signalCode === null) {
    const stopped = once(worker, "exit");
    worker.kill();
    await stopped;
  }
  if (persistence) await rm(persistence, { recursive: true, force: true });
});

async function openPortal(t, options) {
  const context = await browser.newContext(options);
  t.after(() => context.close());
  context.setDefaultTimeout(5_000);
  const payload = Buffer.from(
    JSON.stringify({
      uuid: userUuid,
      exp: Math.floor(Date.now() / 1000) + 600,
    }),
  ).toString("base64url");
  const signature = createHmac("sha256", sessionSecret)
    .update(payload)
    .digest("base64url");
  await context.addCookies([
    {
      name: "tc_portal_session",
      value: `${payload}.${signature}`,
      url: origin,
      httpOnly: true,
    },
  ]);
  const page = await context.newPage();
  assert.equal((await page.goto(`${origin}/portal`)).status(), 200);
  return page;
}

function waitForStatus(page, text) {
  return page
    .locator("#preferences-status-label")
    .getByText(text, { exact: true })
    .waitFor();
}

function hasUnloadWarning(page) {
  return page.evaluate(() => {
    const event = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(event);
    return event.defaultPrevented;
  });
}

test("autosave coalesces edits, cancels reverted edits, and reconciles in-flight changes", async (t) => {
  const page = await openPortal(t);
  await waitForStatus(page, "Autosave on");
  assert.equal(
    await page.locator("#preferences-status").getAttribute("role"),
    "status",
  );
  assert.equal(await page.locator("#save-preferences").isHidden(), true);
  await page.clock.install();
  await page.clock.pauseAt(new Date(Date.now() + 1000));

  const posts = [];
  let releaseFirst;
  const firstResponse = new Promise((resolve) => {
    releaseFirst = resolve;
  });
  await page.route("**/portal/settings", async (route) => {
    posts.push(new URLSearchParams(route.request().postData()));
    if (posts.length === 1) await firstResponse;
    await route.fulfill({ status: 204 });
  });

  const steps = page.locator("#step_goal");
  await steps.fill("11000");
  assert.equal(await hasUnloadWarning(page), true);
  await steps.fill("10000");
  await page.clock.runFor(450);
  assert.equal(posts.length, 0);
  assert.equal(await hasUnloadWarning(page), false);
  await waitForStatus(page, "Saved");

  await steps.fill("499");
  await waitForStatus(page, "Check goal values");
  await page.clock.runFor(450);
  assert.equal(posts.length, 0);
  await steps.fill("11000");
  await page.locator("#sleep_goal_min").fill("510");
  assert.equal(
    await page.locator("#sleep-hint").innerText(),
    "510 min = 8h 30m",
  );
  await page.clock.runFor(449);
  assert.equal(posts.length, 0);
  const sent = page.waitForRequest((request) =>
    request.url().endsWith("/portal/settings"),
  );
  await page.clock.runFor(1);
  await sent;
  await waitForStatus(page, "Saving…");

  try {
    await steps.fill("12000");
    await page.locator("#screen_goal_min").fill("195");
    assert.equal(
      await page.locator("#screen-hint").innerText(),
      "195 min = 3h 15m",
    );
    await page.clock.runFor(450);
    assert.equal(posts.length, 1);
  } finally {
    releaseFirst();
  }
  await waitForStatus(page, "Unsaved changes");
  await page.clock.runFor(450);
  await waitForStatus(page, "Saved");
  assert.deepEqual(
    posts.map((params) => params.get("step_goal")),
    ["11000", "12000"],
  );
  assert.equal(posts[0].get("sleep_goal_min"), "510");
  assert.equal(posts[1].get("screen_goal_min"), "195");
  assert.equal(await hasUnloadWarning(page), false);
});

test("autosave retries rejected saves and reconciles a lost response after reverting", async (t) => {
  const page = await openPortal(t);
  const posts = [];
  await page.route("**/portal/settings", async (route) => {
    posts.push(
      new URLSearchParams(route.request().postData()).get("step_goal"),
    );
    if (posts.length === 1) await route.fulfill({ status: 400 });
    else if (posts.length === 3) await route.abort();
    else await route.fulfill({ status: 204 });
  });

  await page.locator("#step_goal").fill("11000");
  await waitForStatus(page, "Couldn’t save");
  assert.equal(
    await page.locator("#preferences-status").getAttribute("data-state"),
    "error",
  );
  await page.getByRole("button", { name: "Retry" }).click();
  await waitForStatus(page, "Saved");

  await page.locator("#step_goal").fill("12000");
  await waitForStatus(page, "Couldn’t save");
  assert.equal(
    await page.locator("#preferences-status-detail").innerText(),
    "Check your connection.",
  );
  await page.locator("#step_goal").fill("11000");
  await waitForStatus(page, "Saved");
  assert.deepEqual(posts, ["11000", "11000", "12000", "11000"]);
  assert.equal(await hasUnloadWarning(page), false);
});

test("manual settings save all display modes and retain combined style without JavaScript", async (t) => {
  const page = await openPortal(t, { javaScriptEnabled: false });
  const select = page.locator("#display_mode");
  const style = page.locator('input[value="screen_time_breakdown"]');
  await style.check();
  assert.equal(await page.locator("#preferences-feedback").isHidden(), true);
  assert.equal(await page.locator('input[name="timezone"]').count(), 0);
  assert.equal(
    await page.locator(".hint code").innerText(),
    "America/New_York",
  );
  for (const mode of ["health", "screen_time", "combined"]) {
    await select.selectOption(mode);
    await Promise.all([
      page.waitForURL("**/portal/settings"),
      page.getByRole("button", { name: "Save Settings" }).click(),
    ]);
    await page.getByText("Settings saved.", { exact: true }).waitFor();
    await page.goto(`${origin}/portal`);
    assert.equal(await select.inputValue(), mode);
    assert.equal(await style.isChecked(), true);
  }
});

async function generateCode(page, name) {
  await Promise.all([
    page.waitForResponse(
      (response) =>
        response.url() === `${origin}/portal/pair-code` &&
        response.request().method() === "POST",
    ),
    page.getByRole("button", { name }).click(),
  ]);
  await page.locator("#pairing-code").waitFor();
}

test("pairing page provides clipboard feedback, regeneration and return navigation", async (t) => {
  const page = await openPortal(t);
  // Stub only the clipboard interface. The browser loads and executes the real
  // copy script and exercises the native command event when available.
  await page.addInitScript(() => {
    window.clipboardWrites = [];
    window.denyClipboard = false;
    Object.defineProperty(navigator, "clipboard", {
      value: {
        async writeText(value) {
          if (window.denyClipboard) throw new Error("Clipboard denied");
          window.clipboardWrites.push(value);
        },
      },
    });
  });

  await generateCode(page, "Generate New Pairing QR Code");
  const copy = page.getByRole("button", { name: "Copy" });
  const tip = page.locator(".copy-tip");
  const code = await page.locator("#pairing-code").innerText();
  assert.equal(await page.locator(".qr-svg svg").count(), 1);
  assert.equal(
    await page.locator(".qr-details .tnum").innerText(),
    "1 minute 30 seconds",
  );
  const href = await page
    .getByRole("link", { name: "Open directly in Android app" })
    .getAttribute("href");
  assert.equal(new URL(href).searchParams.get("code") === code, true);
  assert.equal(
    new URL(href).searchParams.get("api"),
    "https://portal-test.example",
  );
  assert.equal(
    await page
      .locator("#prefs-heading, #devices-heading, #privacy-heading")
      .count(),
    0,
  );
  assert.equal(
    await page.locator('script[src$="portal-preferences.js"]').count(),
    0,
  );

  for (let index = 0; index < 2; index++) {
    await copy.click();
    await page.waitForFunction(
      (count) =>
        document.querySelector(".copy-tip").textContent.trim() === "Copied" &&
        window.clipboardWrites.length === count,
      index + 1,
    );
    const tipBox = await tip.boundingBox();
    assert.ok(tipBox && tipBox.width <= 1 && tipBox.height <= 1);
  }
  assert.equal(
    await page.evaluate(
      (expected) => window.clipboardWrites.every((value) => value === expected),
      code,
    ),
    true,
  );
  await page.evaluate(() => {
    window.denyClipboard = true;
  });
  await copy.click();
  await tip.getByText("Copy failed", { exact: true }).waitFor();

  await generateCode(page, "Generate Another Code");
  assert.equal(
    (await page.locator("#pairing-code").innerText()) !== code,
    true,
  );
  await page.getByRole("link", { name: "Back to Settings" }).click();
  assert.equal(page.url(), `${origin}/portal`);
  await page.goto(`${origin}/portal/pair-code`);
  assert.equal(page.url(), `${origin}/portal`);
});

test("manual pairing fallback, individual revoke and confirmed wipe work without JavaScript", async (t) => {
  const page = await openPortal(t, { javaScriptEnabled: false });
  await generateCode(page, "Generate New Pairing QR Code");
  assert.equal(await page.locator(".copy-button").isHidden(), true);
  assert.equal(
    await page
      .getByRole("link", { name: "Open directly in Android app" })
      .isVisible(),
    true,
  );
  await Promise.all([
    page.waitForURL(`${origin}/portal`, { waitUntil: "domcontentloaded" }),
    page.getByRole("link", { name: "Back to Settings" }).click(),
  ]);

  const firstDevice = page
    .locator(".device-item")
    .filter({ hasText: "Test Phone" });
  await Promise.all([
    page.waitForURL(/\/portal\/devices\/[^/]+\/revoke$/, {
      waitUntil: "domcontentloaded",
    }),
    firstDevice.getByRole("button", { name: "Revoke" }).click(),
  ]);
  await page
    .getByText("Device revoked. It can no longer sync.", { exact: true })
    .waitFor();
  assert.equal(await page.locator(".device-item").count(), 1);

  const confirm = page.getByRole("button", { name: "Yes, Delete Everything" });
  assert.equal(await confirm.isHidden(), true);
  await page.locator(".confirm-details summary").click();
  assert.equal(await confirm.isVisible(), true);
  await Promise.all([
    page.waitForURL(`${origin}/portal/data/delete`, {
      waitUntil: "domcontentloaded",
    }),
    confirm.click(),
  ]);
  await page
    .getByText(
      "All synced metrics have been deleted and all paired devices revoked.",
      { exact: true },
    )
    .waitFor();
  await page.goto(`${origin}/portal`);
  assert.equal(await page.locator(".device-item").count(), 0);
  assert.equal(await page.locator("#prefs-heading").isVisible(), true);
});
