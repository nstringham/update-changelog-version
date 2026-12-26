import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { cp, mkdir, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import packageJson from "../package.json" with { type: "json" };
import { detectPackageManager } from "../src/package-manager.js";
import { runCommand } from "../src/run-command.js";

const projectRoot = join(import.meta.dirname, "..");

describe("end to end", async () => {
  const fixtureDirectory = join(import.meta.dirname, "fixtures");
  let tempDirectory: string;
  let packagedTarball: string;

  beforeAll(async () => {
    vi.stubEnv("npm_config_user_agent", undefined);

    tempDirectory = await mkdtemp(join(tmpdir(), "update-changelog-version-e2e-"));
    await cp(fixtureDirectory, tempDirectory, { recursive: true });

    packagedTarball = join(tempDirectory, "update-changelog-version.tgz").replaceAll("\\", "/");
    await runCommand(`pnpm pack --out "${packagedTarball}"`, projectRoot);
  });

  afterAll(async () => {
    await rm(tempDirectory, { recursive: true, force: true });

    vi.unstubAllEnvs();
  });

  const tests = await readdir(fixtureDirectory);
  it.each(tests)("should update the changelog version %s", async (test) => {
    const cwd = join(tempDirectory, test);

    await runCommand("git init", cwd);
    await runCommand(`git remote add origin https://github.com/e2e/${test}.git`, cwd);

    const expected = await readFile(join(cwd, "EXPECTED_CHANGELOG.md"), "utf8");
    const expectedToday = expected.replaceAll("{today}", Temporal.Now.plainDateISO().toString());

    switch (await detectPackageManager(cwd)) {
      case "npm":
        await runCommand(`npm install --save-dev "${packagedTarball}"`, cwd);
        await runCommand("npm run version", cwd);
        break;
      case "yarn":
        await runCommand(`yarn add --dev "update-changelog-version@file:${packagedTarball}"`, cwd);
        await runCommand("yarn run version", cwd);
        break;
      case "pnpm":
        await runCommand(`pnpm add --save-dev "${packagedTarball}"`, cwd);
        await runCommand("pnpm run version", cwd);
        break;
    }

    const actual = await readFile(join(cwd, "CHANGELOG.md"), "utf8");

    expect(actual).toBe(expectedToday);
  });

  it("should print the version tag when --version is passed", async () => {
    const cwd = join(tempDirectory, "version");
    await mkdir(cwd);

    await runCommand(`npm install --save-dev "${packagedTarball}"`, cwd);

    expect(await runCommand(`npx update-changelog-version --version`, cwd)).toBe(`v${packageJson.version}`);
  });

  it("should print the help menu when --help is passed", async () => {
    const cwd = join(tempDirectory, "help");
    await mkdir(cwd);

    await runCommand(`npm install --save-dev "${packagedTarball}"`, cwd);

    expect(await runCommand(`npx update-changelog-version --help`, cwd)).toContain("Usage");
  });

  it("should display error message when invalid repository is provided", async () => {
    const cwd = join(tempDirectory, "invalid-repository");
    await mkdir(cwd);

    await writeFile(join(cwd, "CHANGELOG.md"), "");

    await runCommand(`npm install --save-dev "${packagedTarball}"`, cwd);

    await expect(
      runCommand(`npx update-changelog-version --repository ftp://github.com/user/repo.git`, cwd),
    ).rejects.toThrow('Invalid git URL: "ftp://github.com/user/repo.git"\n  Invalid Git protocol: ftp:');
  });
});
