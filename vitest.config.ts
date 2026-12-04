import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    projects: [
      { test: { name: "unit", include: ["src/**/*.test.ts"] } },
      { test: { name: "e2e", include: ["e2e/**/*.test.ts"] } },
    ],
    coverage: {
      provider: "v8",
      reportOnFailure: true,
      thresholds: { 100: true },
    },
  },
});
