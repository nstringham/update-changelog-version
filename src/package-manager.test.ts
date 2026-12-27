import { describe, it, beforeEach, expect, vi, afterEach } from "vitest";
import { detectPackageManager, getVersionPrefix } from "./package-manager.js";
import { access } from "node:fs/promises";
import { readPackageFile } from "./package-metadata.js";
import { runCommand } from "./run-command.js";
import { LazyPromise } from "./lazy-promise.js";

vi.mock(import("node:fs/promises"), () => ({
  access: vi.fn(),
}));

vi.mock(import("node:path"), async (importOriginal) => {
  const originalModule = await importOriginal();
  return {
    ...originalModule,
    join: originalModule.posix.join,
  };
});

vi.mock(import("./package-metadata.js"), () => ({
  readPackageFile: vi.fn(),
}));

vi.mock(import("./run-command.js"), () => ({
  runCommand: vi.fn(),
}));

describe("detectPackageManager", () => {
  beforeEach(() => {
    vi.stubEnv("npm_config_user_agent", undefined);
    vi.mocked(readPackageFile).mockReset().mockResolvedValue({ version: "1.0.0" });
    vi.mocked(access).mockReset().mockRejectedValue(new Error("File does not exist"));
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("defaults to npm", async () => {
    expect(await detectPackageManager("cwd")).toBe("npm");
  });

  it("uses npm_config_user_agent to detect package manager", async () => {
    vi.stubEnv("npm_config_user_agent", "npm/10.7.0 node/v22.1.0 darwin arm64 workspaces/false");
    expect(await detectPackageManager("cwd")).toBe("npm");

    vi.stubEnv("npm_config_user_agent", "pnpm/11.4.0 npm/? node/v22.1.0 darwin arm64");
    expect(await detectPackageManager("cwd")).toBe("pnpm");

    vi.stubEnv("npm_config_user_agent", "yarn/1.22.22 npm/? node/v22.1.0 linux x64");
    expect(await detectPackageManager("cwd")).toBe("yarn");

    expect(readPackageFile).not.toHaveBeenCalled();
  });

  it("ignores invalid npm_config_user_agent", async () => {
    vi.stubEnv("npm_config_user_agent", "");
    expect(await detectPackageManager("cwd")).toBe("npm");

    vi.stubEnv("npm_config_user_agent", " this UA string starts with a space");
    expect(await detectPackageManager("cwd")).toBe("npm");

    vi.stubEnv("npm_config_user_agent", "bun/1.1.14 npm/? node/v22.0.0 darwin arm64");
    expect(await detectPackageManager("cwd")).toBe("npm");

    vi.stubEnv("npm_config_user_agent", "deno/2.1.0 npm/? node/v22.0.0 linux x64");
    expect(await detectPackageManager("cwd")).toBe("npm");

    expect(readPackageFile).toHaveBeenCalledTimes(4);
  });

  it("uses packageManager from package file", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    vi.mocked(readPackageFile).mockResolvedValue({ version: "1.0.0", packageManager: "yarn" });

    expect(await detectPackageManager("cwd")).toBe("yarn");

    vi.mocked(readPackageFile).mockResolvedValue({ version: "1.0.0", packageManager: "pnpm" });

    expect(await detectPackageManager("cwd")).toBe("pnpm");

    expect(warn).not.toHaveBeenCalled();
  });

  it("does not read package file when package metadata is provided", async () => {
    expect(await detectPackageManager("cwd", { version: "1.0.0", packageManager: "yarn" })).toBe("yarn");
    expect(readPackageFile).not.toHaveBeenCalled();
  });

  it("does not read package file or package metadata when user agent is valid", async () => {
    vi.stubEnv("npm_config_user_agent", "yarn/1.22.22 npm/? node/v22.1.0 linux x64");

    const packageMetadataWork = vi.fn(async () => ({ version: "1.0.0" }));
    const packageMetadata = new LazyPromise(packageMetadataWork);

    expect(await detectPackageManager("cwd", packageMetadata)).toBe("yarn");
    expect(packageMetadataWork).not.toHaveBeenCalled();
    expect(readPackageFile).not.toHaveBeenCalled();
  });

  it("ignores unknown package managers", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    vi.mocked(readPackageFile).mockResolvedValue({ version: "1.0.0", packageManager: "unknown" });

    expect(await detectPackageManager("cwd")).toBe("npm");

    expect(warn).toHaveBeenCalledExactlyOnceWith('Unknown package manager: "unknown"');
  });

  it("implies pnpm from pnpm lock file", async () => {
    vi.mocked(access).mockImplementation(async (path) => {
      if (path !== "cwd/pnpm-lock.yaml") {
        throw new Error("File does not exist");
      }
    });

    expect(await detectPackageManager("cwd")).toBe("pnpm");
    expect(vi.mocked(access)).toHaveBeenCalledWith("cwd/pnpm-lock.yaml");
  });

  it("implies yarn from yarn lock file", async () => {
    vi.mocked(access).mockImplementation(async (path) => {
      if (path !== "cwd/yarn.lock") {
        throw new Error("File does not exist");
      }
    });

    expect(await detectPackageManager("cwd")).toBe("yarn");
    expect(vi.mocked(access)).toHaveBeenCalledWith("cwd/yarn.lock");
  });
});

describe("getVersionPrefix", () => {
  beforeEach(() => {
    vi.mocked(runCommand).mockReset();
  });

  it("passes through the output of npm config get tag-version-prefix", async () => {
    vi.mocked(runCommand).mockResolvedValue("version-");
    expect(await getVersionPrefix("npm", "cwd")).toBe("version-");
    expect(vi.mocked(runCommand)).toHaveBeenCalledExactlyOnceWith("npm config get tag-version-prefix", "cwd");
  });

  it("passes through the output of pnpm config get tag-version-prefix", async () => {
    vi.mocked(runCommand).mockResolvedValue("version-");
    expect(await getVersionPrefix("pnpm", "cwd")).toBe("version-");
    expect(vi.mocked(runCommand)).toHaveBeenCalledExactlyOnceWith("pnpm config get tag-version-prefix", "cwd");
  });

  it("passes through the output of yarn config get version-tag-prefix", async () => {
    vi.mocked(runCommand).mockResolvedValueOnce("1.25.0");
    vi.mocked(runCommand).mockResolvedValue("version-");
    expect(await getVersionPrefix("yarn", "cwd")).toBe("version-");
    expect(vi.mocked(runCommand)).toHaveBeenCalledTimes(2);
    expect(vi.mocked(runCommand)).toHaveBeenNthCalledWith(1, "yarn --version", "cwd");
    expect(vi.mocked(runCommand)).toHaveBeenNthCalledWith(2, "yarn config get version-tag-prefix", "cwd");
  });

  it("returns v if yarn berry is installed", async () => {
    vi.mocked(runCommand).mockResolvedValueOnce("4.0.0");
    expect(await getVersionPrefix("yarn", "cwd")).toBe("v");
    expect(vi.mocked(runCommand)).toHaveBeenCalledExactlyOnceWith("yarn --version", "cwd");
  });

  it("returns v if the command output is empty", async () => {
    vi.mocked(runCommand).mockResolvedValue("");
    expect(await getVersionPrefix("npm", "cwd")).toBe("v");
    expect(await getVersionPrefix("pnpm", "cwd")).toBe("v");

    vi.mocked(runCommand).mockResolvedValueOnce("1.22.22");
    expect(await getVersionPrefix("yarn", "cwd")).toBe("v");
  });

  it("returns v if the command output is undefined", async () => {
    vi.mocked(runCommand).mockResolvedValue("undefined");
    expect(await getVersionPrefix("npm", "cwd")).toBe("v");
    expect(await getVersionPrefix("pnpm", "cwd")).toBe("v");

    vi.mocked(runCommand).mockResolvedValueOnce("1.22.22");
    expect(await getVersionPrefix("yarn", "cwd")).toBe("v");
  });
});
