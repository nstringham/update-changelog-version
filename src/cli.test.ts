import { describe, expect, it, onTestFinished } from "vitest";
import { readdir, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { detectPackageManager } from "./package-manager.js";
import { runCommand } from "./run-command.js";

describe("end to end", { tags: ["e2e"] }, async () => {
  const e2eDirectory = join(import.meta.dirname, "../e2e");

  const tests = (await readdir(e2eDirectory, { withFileTypes: true }))
    .filter((dirent) => dirent.isDirectory())
    .map((dirent) => dirent.name);

  it.each(tests)("%s", async (test) => {
    const testDirectory = join(e2eDirectory, test);

    const changelog = await readFile(join(testDirectory, "CHANGELOG.md"), "utf8");
    onTestFinished(async () => {
      await writeFile(join(testDirectory, "CHANGELOG.md"), changelog);
    });

    await runCommand("git init", testDirectory);
    await runCommand(`git remote add origin https://github.com/e2e/${test}.git`, testDirectory);
    onTestFinished(async () => {
      await rm(join(testDirectory, ".git"), { recursive: true, force: true });
    });

    const expected = await readFile(join(testDirectory, "EXPECTED_CHANGELOG.md"), "utf8");

    const packageManager = await detectPackageManager(testDirectory);
    switch (packageManager) {
      case "npm":
        await runCommand("npm install", testDirectory);
        await runCommand("npm run version", testDirectory);
        break;
      case "yarn":
        await runCommand("yarn install", testDirectory);
        await runCommand("yarn run version", testDirectory);
        break;
      case "pnpm":
        await runCommand("pnpm install", testDirectory);
        await runCommand("pnpm run version", testDirectory);
        break;
    }

    const actual = await readFile(join(testDirectory, "CHANGELOG.md"), "utf8");

    expect(actual).toBe(expected);
  });
});
