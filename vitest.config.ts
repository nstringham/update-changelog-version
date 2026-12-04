import { delimiter, join } from "node:path";
import { defineConfig } from "vitest/config";

const localBin = join(import.meta.dirname, "node_modules", ".bin");

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: "unit",
          include: ["src/**/*.test.ts"],
        },
      },
      {
        test: {
          name: "e2e",
          include: ["e2e/**/*.test.ts"],
          env: { PATH: `${localBin}${delimiter}${process.env.PATH}` },
        },
      },
    ],
    coverage: {
      provider: "v8",
      reportOnFailure: true,
      thresholds: { 100: true },
    },
  },
});
