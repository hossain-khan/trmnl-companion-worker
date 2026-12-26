import path from "node:path";
import { cloudflareTest, readD1Migrations } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vitest/config";

export default defineConfig(async () => {
  const migrationsPath = path.join(import.meta.dirname, "migrations");
  const migrations = await readD1Migrations(migrationsPath);

  return {
    plugins: [
      cloudflareTest({
        wrangler: { configPath: "./wrangler.jsonc" },
        miniflare: {
          bindings: {
            TEST_MIGRATIONS: migrations,
            ENVIRONMENT: "test",
            TRMNL_BASE_URL: "https://trmnl.example.test",
            APP_SCHEME: "trmnlcompanion",
            RETENTION_DAYS: "30",
            PAIR_CODE_TTL_SECONDS: "600",
            TRMNL_CLIENT_ID: "test-client-id",
            TRMNL_CLIENT_SECRET: "test-client-secret",
            SESSION_SECRET: "test-session-secret-at-least-32-chars-long",
            TOKEN_ENCRYPTION_KEY: "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=",
          },
        },
      }),
    ],
    test: {
      setupFiles: ["./test/apply-migrations.ts"],
      coverage: {
        provider: "istanbul" as const,
        reporter: ["text", "html", "lcov"],
        include: ["src/**/*.ts", "src/**/*.tsx"],
        thresholds: {
          lines: 80,
          functions: 80,
          branches: 70,
          statements: 80,
        },
      },
    },
  };
});
