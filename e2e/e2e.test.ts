import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { cp, mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { join, posix } from "node:path";
import { detectPackageManager } from "../src/package-manager.js";
import { runCommand } from "../src/run-command.js";
import { tmpdir } from "node:os";

const updateChangelogVersion = "update-changelog-version@file:" + posix.join(import.meta.dirname, "..");

describe("end to end", async () => {
  const fixtureDirectory = join(import.meta.dirname, "fixtures");
  let tempDirectory: string;

  beforeAll(async () => {
    tempDirectory = await mkdtemp(join(tmpdir(), "update-changelog-version-e2e-"));
    await cp(fixtureDirectory, tempDirectory, { recursive: true });
  });

  afterAll(async () => {
    await rm(tempDirectory, { recursive: true, force: true });
  });

  const tests = (await readdir(fixtureDirectory, { withFileTypes: true }))
    .filter((dirent) => dirent.isDirectory())
    .map((dirent) => dirent.name);

  it.each(tests)("%s", async (test) => {
    const testDirectory = join(tempDirectory, test);

    await runCommand("git init", testDirectory);
    await runCommand(`git remote add origin https://github.com/e2e/${test}.git`, testDirectory);

    const expected = await readFile(join(testDirectory, "EXPECTED_CHANGELOG.md"), "utf8");

    const packageManager = await detectPackageManager(testDirectory);
    switch (packageManager) {
      case "npm":
        await runCommand(`npm install --save-dev "${updateChangelogVersion}"`, testDirectory);
        await runCommand("npm run version", testDirectory);
        break;
      case "yarn":
        await runCommand(`yarn add --dev "${updateChangelogVersion}"`, testDirectory);
        await runCommand("yarn run version", testDirectory);
        break;
      case "pnpm":
        await runCommand(`pnpm add --save-dev "${updateChangelogVersion}"`, testDirectory);
        await runCommand("pnpm run version", testDirectory);
        break;
    }

    const actual = await readFile(join(testDirectory, "CHANGELOG.md"), "utf8");

    expect(actual).toBe(expected);
  });
});
