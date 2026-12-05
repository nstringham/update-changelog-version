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
    const cwd = join(tempDirectory, test);

    await runCommand("git init", cwd);
    await runCommand(`git remote add origin https://github.com/e2e/${test}.git`, cwd);

    const expected = await readFile(join(cwd, "EXPECTED_CHANGELOG.md"), "utf8");

    const packageManager = await detectPackageManager(cwd);
    switch (packageManager) {
      case "npm":
        await runCommand(`npm install --save-dev "${updateChangelogVersion}"`, cwd);
        await runCommand("npm run version", cwd);
        break;
      case "yarn":
        await runCommand(`yarn add --dev "${updateChangelogVersion}"`, cwd);
        await runCommand("yarn run version", cwd);
        break;
      case "pnpm":
        await runCommand(`pnpm add --save-dev "${updateChangelogVersion}"`, cwd);
        await runCommand("pnpm run version", cwd);
        break;
    }

    const actual = await readFile(join(cwd, "CHANGELOG.md"), "utf8");

    expect(actual).toBe(expected);
  });
});
