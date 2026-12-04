import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["src/**/*.test.ts"],
    tags: [{ name: "e2e", description: "End-to-end tests" }],
    coverage: {
      provider: "v8",
      reportOnFailure: true,
      thresholds: { 100: true },
    },
  },
});
