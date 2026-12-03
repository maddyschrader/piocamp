import { defineConfig } from "vitest/config";

// Database tests: need the local Supabase stack running (npm run db:start) and .env.local.
export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    include: ["tests/db/**/*.test.ts"],
    environment: "node",
    testTimeout: 60_000,
    hookTimeout: 120_000,
    fileParallelism: false,
    env: loadEnv(),
  },
});

function loadEnv(): Record<string, string> {
  // Minimal .env.local reader so tests don't need extra flags.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const fs = require("node:fs") as typeof import("node:fs");
  if (!fs.existsSync(".env.local")) return {};
  return Object.fromEntries(
    fs
      .readFileSync(".env.local", "utf8")
      .split("\n")
      .map((l) => l.match(/^([A-Z0-9_]+)=(.*?)(\s+#.*)?$/))
      .filter((m): m is RegExpMatchArray => !!m)
      .map((m) => [m[1], m[2].replace(/^"|"$/g, "")]),
  );
}
