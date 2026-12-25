import fs from "node:fs";
import path from "node:path";
import { build } from "esbuild";

const OUT_FILE = path.resolve(process.cwd(), "tests/fixtures/markup-scenarios.json");
const ENTRY = path.resolve(process.cwd(), "src/views/preview-sample.ts");

async function main() {
  const result = await build({
    entryPoints: [ENTRY],
    bundle: true,
    format: "esm",
    platform: "neutral",
    write: false,
  });

  const code = result.outputFiles[0].text;
  const modUrl = `data:text/javascript;base64,${Buffer.from(code, "utf-8").toString("base64")}`;
  const { renderPreviewScenario } = await import(modUrl);

  const scenarios = [
    "empty",
    "combined",
    "combined_screen_only",
    "combined_health_only",
    "combined_no_categories",
    "health",
    "health_no_sleep_stages",
    "screen_time",
    "screen_time_no_categories",
    "over_budget",
    "sparse",
  ];
  const output = {};
  for (const id of scenarios) {
    output[id] = renderPreviewScenario(id);
    if (id.startsWith("combined") || id === "over_budget" || id === "sparse") {
      output[`breakdown_${id}`] = renderPreviewScenario(id, "screen_time_breakdown");
    }
  }

  fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
  fs.writeFileSync(OUT_FILE, `${JSON.stringify(output, null, 2)}\n`, "utf-8");
  console.log(`Exported ${scenarios.length} visual test scenarios to tests/fixtures/markup-scenarios.json`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
