import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["src/**/*.test.ts"],
    coverage: {
      provider: "v8",
      reportOnFailure: true,
      thresholds: { 100: true },
    },
  },
});
