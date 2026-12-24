import fs from "node:fs";
import path from "node:path";

const VIEWS_DIR = path.resolve(process.cwd(), "src/views");
const FIXTURES_PATH = path.resolve(process.cwd(), "tests/fixtures/markup-scenarios.json");
const VIEW_FILES = ["layout.ts", "empty.ts", "health.ts", "screen-time.ts", "combined.ts"];
const REQUIRED_LAYOUT_KEYS = [
  "markup",
  "markup_half_horizontal",
  "markup_half_vertical",
  "markup_quadrant",
];

// Matches common Unicode emoji ranges (render as tofu boxes on e-paper)
const EMOJI_RE = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;

const failures = [];

function checkMarkupString(label, html, requireLayoutStart = true) {
  if (!html || html.trim().length === 0) {
    failures.push({ target: label, rule: "non-empty", detail: "Markup is empty" });
    return;
  }

  if (/<style[\s>]/i.test(html)) {
    failures.push({
      target: label,
      rule: "no-custom-css",
      detail: "Found <style> tag; TRMNL Framework 3.4 forbids custom CSS blocks",
    });
  }

  const styleMatches = [...html.matchAll(/<[^>]*\sstyle\s*=\s*["']([^"']*)["'][^>]*>/gi)];
  for (const m of styleMatches) {
    const tag = m[0];
    const styleVal = m[1] ?? "";
    const isProgressFill =
      /class\s*=\s*["'][^"']*\bfill\b/i.test(tag) && /^\s*width\s*:/i.test(styleVal);
    if (!isProgressFill) {
      failures.push({
        target: label,
        rule: "no-inline-style",
        detail: `Disallowed inline style attribute: ${tag.slice(0, 90)}`,
      });
    }
  }

  if (EMOJI_RE.test(html)) {
    failures.push({
      target: label,
      rule: "no-emojis",
      detail: "Found emoji character; emojis render as tofu boxes on e-paper hardware",
    });
  }

  if (/<div\s+[^>]*class=["'][^"']*\bview\b/i.test(html)) {
    failures.push({
      target: label,
      rule: "no-view-wrapper",
      detail: 'Do not wrap view markup in <div class="view">; TRMNL provides .screen and .view automatically',
    });
  }

  if (requireLayoutStart && !html.trimStart().startsWith('<div class="layout')) {
    failures.push({
      target: label,
      rule: "starts-with-layout",
      detail: 'Rendered view must start directly with <div class="layout ...">',
    });
  }
}

// 1. Static source scan on src/views/*.ts
for (const file of VIEW_FILES) {
  const fullPath = path.join(VIEWS_DIR, file);
  if (!fs.existsSync(fullPath)) {
    failures.push({ target: `src/views/${file}`, rule: "required-file", detail: "Missing view file" });
    continue;
  }
  const source = fs.readFileSync(fullPath, "utf-8");
  checkMarkupString(`src/views/${file}`, source, false);
}

// 2. Rendered fixture scan (if generated)
let scenariosChecked = 0;
if (fs.existsSync(FIXTURES_PATH)) {
  const scenarios = JSON.parse(fs.readFileSync(FIXTURES_PATH, "utf-8"));
  for (const [scenarioId, bundle] of Object.entries(scenarios)) {
    scenariosChecked++;
    for (const key of REQUIRED_LAYOUT_KEYS) {
      if (typeof bundle[key] !== "string") {
        failures.push({
          target: `fixture:${scenarioId}.${key}`,
          rule: "required-layout-key",
          detail: `Missing required layout key ${key}`,
        });
      } else {
        checkMarkupString(`fixture:${scenarioId}.${key}`, bundle[key], true);
      }
    }
  }
}

if (failures.length > 0) {
  console.error(`\nMarkup check failed with ${failures.length} issue(s):\n`);
  for (const f of failures) {
    console.error(`  [${f.rule}] ${f.target}: ${f.detail}`);
  }
  console.error("");
  process.exit(1);
}

console.log(
  `Markup check passed: ${VIEW_FILES.length} view modules` +
    (scenariosChecked > 0 ? ` + ${scenariosChecked} rendered scenarios (x4 layouts)` : "") +
    " verified against TRMNL Framework 3.4 rules.",
);
