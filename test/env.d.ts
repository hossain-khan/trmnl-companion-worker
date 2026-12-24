import type { Env as AppEnv } from "../src/env.js";

interface TestD1Migration {
  name: string;
  queries: string[];
}

declare global {
  namespace Cloudflare {
    interface Env extends AppEnv {
      TEST_MIGRATIONS: TestD1Migration[];
    }
  }
}
