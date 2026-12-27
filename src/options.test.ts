import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getOriginRemoteUrl } from "./git-remote.js";
import { resolveOptions } from "./options.js";
import { detectPackageManager, getVersionPrefix } from "./package-manager.js";
import { readPackageFile } from "./package-metadata.js";
import { GitHub } from "./repository.js";
import { parseGitUrl } from "./git-url.js";
import { LazyPromise } from "./lazy-promise.js";

vi.mock(import("./git-remote.js"), () => ({
  getOriginRemoteUrl: vi.fn(),
}));

vi.mock(import("./package-manager.js"), () => ({
  detectPackageManager: vi.fn(),
  getVersionPrefix: vi.fn(),
}));

vi.mock(import("./package-metadata.js"), () => ({
  readPackageFile: vi.fn(),
}));

describe("resolveOptions", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2027, 7, 9, 11));
    vi.mocked(getOriginRemoteUrl).mockReset().mockResolvedValue(parseGitUrl("https://github.com/example/project.git"));
    vi.mocked(detectPackageManager).mockReset().mockResolvedValue("npm");
    vi.mocked(getVersionPrefix).mockReset().mockResolvedValue("v");
    vi.mocked(readPackageFile).mockReset().mockResolvedValue({
      version: "1.2.3",
      repository: "https://github.com/example/project",
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("uses package metadata and package manager defaults", async () => {
    const options = await resolveOptions("", { packageDirectory: "project" });

    expect(options).toStrictEqual({
      newVersion: "1.2.3",
      newTag: "v1.2.3",
      previousTag: null,
      repository: new GitHub("example", "project"),
      date: "2027-08-09",
      lineEnding: "\n",
    });
    expect(detectPackageManager).toHaveBeenCalledExactlyOnceWith("project", expect.any(LazyPromise));
    await expect(vi.mocked(detectPackageManager).mock.calls[0][1]).resolves.toStrictEqual({
      version: "1.2.3",
      repository: "https://github.com/example/project",
    });
    expect(getVersionPrefix).toHaveBeenCalledExactlyOnceWith("npm", "project");
    expect(readPackageFile).toHaveBeenCalledExactlyOnceWith("project");
    expect(getOriginRemoteUrl).not.toHaveBeenCalled();
  });

  it("uses a provided version prefix and repository URL", async () => {
    const options = await resolveOptions("", {
      newVersion: "2.0.0",
      versionPrefix: "release-",
      repository: "https://github.com/other/repo",
    });

    expect(options).toStrictEqual({
      newVersion: "2.0.0",
      newTag: "release-2.0.0",
      previousTag: null,
      repository: new GitHub("other", "repo"),
      date: "2027-08-09",
      lineEnding: "\n",
    });
    expect(readPackageFile).not.toHaveBeenCalled();
    expect(getOriginRemoteUrl).not.toHaveBeenCalled();
    expect(detectPackageManager).not.toHaveBeenCalled();
    expect(getVersionPrefix).not.toHaveBeenCalled();
  });

  it("uses a provided repository object and new tag", async () => {
    const repository = new GitHub("other", "repo");
    const options = await resolveOptions("", {
      newVersion: "2.0.0",
      newTag: "custom-tag",
      repository,
    });

    expect(options).toStrictEqual({
      newVersion: "2.0.0",
      newTag: "custom-tag",
      previousTag: null,
      repository,
      date: "2027-08-09",
      lineEnding: "\n",
    });
    expect(readPackageFile).not.toHaveBeenCalled();
    expect(getOriginRemoteUrl).not.toHaveBeenCalled();
    expect(detectPackageManager).not.toHaveBeenCalled();
    expect(getVersionPrefix).not.toHaveBeenCalled();
  });

  it("does not fall back to a changelog URL when a repository URL is provided", async () => {
    await expect(
      resolveOptions("[unreleased]: https://github.com/example/project/compare/v1.0.0..HEAD", {
        newVersion: "1.2.3",
        newTag: "v1.2.3",
        repository: "https://github.com/other/repo",
      }),
    ).rejects.toThrow("is not the same repository as https://github.com/other/repo");
    expect(readPackageFile).not.toHaveBeenCalled();
    expect(getOriginRemoteUrl).not.toHaveBeenCalled();
    expect(detectPackageManager).not.toHaveBeenCalled();
    expect(getVersionPrefix).not.toHaveBeenCalled();
  });

  it("uses the changelog URL when no repository option is provided", async () => {
    const options = await resolveOptions("[unreleased]: https://github.com/other/repo/compare/v1.0.0..HEAD", {
      newVersion: "1.2.3",
      newTag: "v1.2.3",
    });

    expect(options.repository).toStrictEqual(new GitHub("other", "repo"));
    expect(options.previousTag).toBe("v1.0.0");
    expect(readPackageFile).not.toHaveBeenCalled();
    expect(getOriginRemoteUrl).not.toHaveBeenCalled();
    expect(detectPackageManager).not.toHaveBeenCalled();
    expect(getVersionPrefix).not.toHaveBeenCalled();
  });

  it("uses the repository from package metadata before its homepage", async () => {
    vi.mocked(readPackageFile).mockResolvedValue({
      version: "1.2.3",
      repository: "https://github.com/repository/repo",
      homepage: "https://github.com/homepage/repo",
    });

    const options = await resolveOptions("", {
      packageDirectory: "project",
      newTag: "v1.2.3",
    });

    expect(options.repository).toStrictEqual(new GitHub("repository", "repo"));
    expect(readPackageFile).toHaveBeenCalledExactlyOnceWith("project");
    expect(getOriginRemoteUrl).not.toHaveBeenCalled();
    expect(detectPackageManager).not.toHaveBeenCalled();
    expect(getVersionPrefix).not.toHaveBeenCalled();
  });

  it("throws an error when package.json contains a repository shorthand", async () => {
    const expectedErrorMessage = "Repository shorthands are not supported. Please run 'npm pkg fix' to normalize it";

    vi.mocked(readPackageFile).mockResolvedValue({ version: "1.2.3", repository: "user/repo" });
    await expect(resolveOptions("", {})).rejects.toThrow(expectedErrorMessage);

    vi.mocked(readPackageFile).mockResolvedValue({ version: "1.2.3", repository: "github:user/repo" });
    await expect(resolveOptions("", {})).rejects.toThrow(expectedErrorMessage);

    vi.mocked(readPackageFile).mockResolvedValue({ version: "1.2.3", repository: "bitbucket:user/repo" });
    await expect(resolveOptions("", {})).rejects.toThrow(expectedErrorMessage);

    vi.mocked(readPackageFile).mockResolvedValue({ version: "1.2.3", repository: "gitlab:user/repo" });
    await expect(resolveOptions("", {})).rejects.toThrow(expectedErrorMessage);

    vi.mocked(readPackageFile).mockResolvedValue({ version: "1.2.3", repository: "github:user/repo_with_underscores" });
    await expect(resolveOptions("", {})).rejects.toThrow(expectedErrorMessage);

    vi.mocked(readPackageFile).mockResolvedValue({ version: "1.2.3", repository: "github:user/repo-with-hyphens" });
    await expect(resolveOptions("", {})).rejects.toThrow(expectedErrorMessage);

    vi.mocked(readPackageFile).mockResolvedValue({ version: "1.2.3", repository: "github:user/repo.with.dots" });
    await expect(resolveOptions("", {})).rejects.toThrow(expectedErrorMessage);

    expect(readPackageFile).toHaveBeenCalledTimes(7);
    expect(detectPackageManager).toHaveBeenCalledTimes(7);
    expect(getVersionPrefix).toHaveBeenCalledTimes(7);
    expect(getOriginRemoteUrl).not.toHaveBeenCalled();
  });

  it("uses a valid package homepage when no repository is specified", async () => {
    vi.mocked(readPackageFile).mockResolvedValue({
      version: "1.2.3",
      homepage: "https://github.com/homepage/repo",
    });

    const options = await resolveOptions("", {
      packageDirectory: "project",
      newTag: "v1.2.3",
    });

    expect(options.repository).toStrictEqual(new GitHub("homepage", "repo"));
    expect(readPackageFile).toHaveBeenCalledExactlyOnceWith("project");
    expect(getOriginRemoteUrl).not.toHaveBeenCalled();
    expect(detectPackageManager).not.toHaveBeenCalled();
    expect(getVersionPrefix).not.toHaveBeenCalled();
  });

  it("ignores an invalid package homepage and uses the origin remote", async () => {
    vi.mocked(readPackageFile).mockResolvedValue({
      version: "1.2.3",
      homepage: "https://example.com/project",
    });

    const options = await resolveOptions("", {
      packageDirectory: "project",
      newTag: "v1.2.3",
    });

    expect(options.repository).toStrictEqual(new GitHub("example", "project"));
    expect(getOriginRemoteUrl).toHaveBeenCalledExactlyOnceWith("project");
    expect(readPackageFile).toHaveBeenCalledExactlyOnceWith("project");
    expect(detectPackageManager).not.toHaveBeenCalled();
    expect(getVersionPrefix).not.toHaveBeenCalled();
  });

  it("uses the origin remote when package metadata has no repository or homepage", async () => {
    vi.mocked(readPackageFile).mockResolvedValue({ version: "1.2.3" });

    const options = await resolveOptions("", {
      packageDirectory: "project",
      newTag: "v1.2.3",
    });

    expect(options.repository).toStrictEqual(new GitHub("example", "project"));
    expect(getOriginRemoteUrl).toHaveBeenCalledExactlyOnceWith("project");
    expect(readPackageFile).toHaveBeenCalledExactlyOnceWith("project");
    expect(detectPackageManager).not.toHaveBeenCalled();
    expect(getVersionPrefix).not.toHaveBeenCalled();
  });

  it("keeps a provided previous tag instead of inferring it from the changelog URL", async () => {
    const options = await resolveOptions("[unreleased]: https://github.com/example/project/compare/v1.0.0..HEAD", {
      newVersion: "1.2.3",
      newTag: "v1.2.3",
      previousTag: "custom-base",
    });

    expect(options.previousTag).toBe("custom-base");
    expect(readPackageFile).not.toHaveBeenCalled();
    expect(getOriginRemoteUrl).not.toHaveBeenCalled();
    expect(detectPackageManager).not.toHaveBeenCalled();
    expect(getVersionPrefix).not.toHaveBeenCalled();
  });

  it("keeps a provided previous tag when no unreleased URL is present", async () => {
    const options = await resolveOptions("", {
      newVersion: "1.2.3",
      newTag: "v1.2.3",
      previousTag: "custom-base",
    });

    expect(options.previousTag).toBe("custom-base");
    expect(readPackageFile).toHaveBeenCalledExactlyOnceWith(process.cwd());
    expect(getOriginRemoteUrl).not.toHaveBeenCalled();
    expect(detectPackageManager).not.toHaveBeenCalled();
    expect(getVersionPrefix).not.toHaveBeenCalled();
  });

  it("rejects a new tag that does not match the provided version prefix and version", async () => {
    await expect(
      resolveOptions("", {
        newVersion: "1.2.3",
        versionPrefix: "v",
        newTag: "release-1.2.3",
        repository: "https://github.com/example/project",
      }),
    ).rejects.toThrow("newTag must match versionPrefix + newVersion if newTag and versionPrefix are both specified");
    expect(readPackageFile).not.toHaveBeenCalled();
    expect(getOriginRemoteUrl).not.toHaveBeenCalled();
    expect(detectPackageManager).not.toHaveBeenCalled();
    expect(getVersionPrefix).not.toHaveBeenCalled();
  });

  it("accepts a new tag that matches the provided version prefix and version", async () => {
    const options = await resolveOptions("", {
      newVersion: "1.2.3",
      versionPrefix: "v",
      newTag: "v1.2.3",
      repository: "https://github.com/example/project",
    });

    expect(options.newTag).toBe("v1.2.3");
    expect(readPackageFile).not.toHaveBeenCalled();
    expect(getOriginRemoteUrl).not.toHaveBeenCalled();
    expect(detectPackageManager).not.toHaveBeenCalled();
    expect(getVersionPrefix).not.toHaveBeenCalled();
  });

  it("rejects a new tag that is the same as the previous tag", async () => {
    await expect(
      resolveOptions("", {
        newVersion: "1.2.3",
        newTag: "v1.2.3",
        previousTag: "v1.2.3",
        repository: "https://github.com/example/project",
      }),
    ).rejects.toThrow("The new version tag must not be the same as the previous version tag");
    expect(readPackageFile).not.toHaveBeenCalled();
    expect(getOriginRemoteUrl).not.toHaveBeenCalled();
    expect(detectPackageManager).not.toHaveBeenCalled();
    expect(getVersionPrefix).not.toHaveBeenCalled();
  });

  it("does not detect a package manager when a new tag is provided without a prefix", async () => {
    const options = await resolveOptions("", {
      newVersion: "1.2.3",
      newTag: "custom-tag",
      repository: "https://github.com/example/project",
    });

    expect(options.newTag).toBe("custom-tag");
    expect(readPackageFile).not.toHaveBeenCalled();
    expect(getOriginRemoteUrl).not.toHaveBeenCalled();
    expect(detectPackageManager).not.toHaveBeenCalled();
    expect(getVersionPrefix).not.toHaveBeenCalled();
  });

  it("uses the provided package manager when resolving a missing version prefix", async () => {
    const options = await resolveOptions("", {
      newVersion: "1.2.3",
      packageManager: "yarn",
      repository: "https://github.com/example/project",
    });

    expect(options.newTag).toBe("v1.2.3");
    expect(detectPackageManager).not.toHaveBeenCalled();
    expect(getVersionPrefix).toHaveBeenCalledExactlyOnceWith("yarn", process.cwd());
    expect(readPackageFile).not.toHaveBeenCalled();
    expect(getOriginRemoteUrl).not.toHaveBeenCalled();
  });

  it("detects CRLF line endings in the changelog", async () => {
    const options = await resolveOptions("# Changelog\r\n\r\n## Unreleased", {
      newVersion: "1.2.3",
      newTag: "v1.2.3",
      repository: "https://github.com/example/project",
    });

    expect(options.lineEnding).toBe("\r\n");
    expect(readPackageFile).not.toHaveBeenCalled();
    expect(getOriginRemoteUrl).not.toHaveBeenCalled();
    expect(detectPackageManager).not.toHaveBeenCalled();
    expect(getVersionPrefix).not.toHaveBeenCalled();
  });

  it("uses a provided line ending", async () => {
    const options = await resolveOptions("# Changelog\r\n", {
      newVersion: "1.2.3",
      newTag: "v1.2.3",
      repository: "https://github.com/example/project",
      lineEnding: "\n",
    });

    expect(options.lineEnding).toBe("\n");
    expect(readPackageFile).not.toHaveBeenCalled();
    expect(getOriginRemoteUrl).not.toHaveBeenCalled();
    expect(detectPackageManager).not.toHaveBeenCalled();
    expect(getVersionPrefix).not.toHaveBeenCalled();
  });

  it("uses a provided date string", async () => {
    const options = await resolveOptions("", {
      newVersion: "1.2.3",
      newTag: "v1.2.3",
      repository: "https://github.com/example/project",
      date: "2026-05-06",
    });

    expect(options.date).toBe("2026-05-06");
    expect(readPackageFile).not.toHaveBeenCalled();
    expect(getOriginRemoteUrl).not.toHaveBeenCalled();
    expect(detectPackageManager).not.toHaveBeenCalled();
    expect(getVersionPrefix).not.toHaveBeenCalled();
  });

  it("formats a provided Date", async () => {
    const options = await resolveOptions("", {
      newVersion: "1.2.3",
      newTag: "v1.2.3",
      repository: "https://github.com/example/project",
      date: new Date(2026, 4, 6, 12),
    });

    expect(options.date).toBe("2026-05-06");
    expect(readPackageFile).not.toHaveBeenCalled();
    expect(getOriginRemoteUrl).not.toHaveBeenCalled();
    expect(detectPackageManager).not.toHaveBeenCalled();
    expect(getVersionPrefix).not.toHaveBeenCalled();
  });

  it.runIf("Temporal" in globalThis)("uses a provided Temporal.PlainDate", async () => {
    const options = await resolveOptions("", {
      newVersion: "1.2.3",
      newTag: "v1.2.3",
      repository: "https://github.com/example/project",
      date: Temporal.PlainDate.from("2026-05-06"),
    });

    expect(options.date).toBe("2026-05-06");
    expect(readPackageFile).not.toHaveBeenCalled();
    expect(getOriginRemoteUrl).not.toHaveBeenCalled();
    expect(detectPackageManager).not.toHaveBeenCalled();
    expect(getVersionPrefix).not.toHaveBeenCalled();
  });
});
