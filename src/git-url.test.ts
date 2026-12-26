import { describe, it, expect, vi } from "vitest";
import { parseGitUrl } from "./git-url.js";

vi.mock(import("node:url"), async (importOriginal) => {
  const originalModule = await importOriginal();
  return {
    ...originalModule,
    pathToFileURL: (path, options) => originalModule.pathToFileURL(path, { ...options, windows: false }),
  };
});

describe("parseGitUrl", () => {
  it("should allow URLs to use the git protocol", () => {
    const url = parseGitUrl("git://github.com/user/repo.git");
    expect(url).toStrictEqual(new URL("git://github.com/user/repo.git"));
  });

  it("should allow URLs to use the SSH protocol", () => {
    const url = parseGitUrl("ssh://github.com/user/repo.git");
    expect(url).toStrictEqual(new URL("ssh://github.com/user/repo.git"));
  });

  it("should allow URLs to use the SSH protocol with the git prefix", () => {
    const url = parseGitUrl("git+ssh://github.com/user/repo.git");
    expect(url).toStrictEqual(new URL("ssh://github.com/user/repo.git"));
  });

  it("should allow SCP style URLs", () => {
    const url = parseGitUrl("git@github.com:user/repo.git");
    expect(url).toStrictEqual(new URL("ssh://git@github.com/user/repo.git"));
  });

  it("should allow SCP style URLs without a username", () => {
    const url = parseGitUrl("github.com:user/repo.git");
    expect(url).toStrictEqual(new URL("ssh://github.com/user/repo.git"));
  });

  it("should allow SCP style URLs with leading slashes", () => {
    const url = parseGitUrl("git@github.com:/user/repo.git");
    expect(url).toStrictEqual(new URL("ssh://git@github.com/user/repo.git"));
  });

  it("should not treat a url like a SCP style URL when the host name is a valid protocol", () => {
    const url = parseGitUrl("git:user/repo.git");
    expect(url).toStrictEqual(new URL("git:user/repo.git"));
  });

  it("should allow URLs to use the HTTPS protocol", () => {
    const url = parseGitUrl("https://github.com/user/repo.git");
    expect(url).toStrictEqual(new URL("https://github.com/user/repo.git"));
  });

  it("should allow URLs to use the HTTPS protocol with the git prefix", () => {
    const url = parseGitUrl("git+https://github.com/user/repo.git");
    expect(url).toStrictEqual(new URL("https://github.com/user/repo.git"));
  });

  it("should allow URLs to use the HTTPS protocol with the git prefix in ALL CAPS", () => {
    const url = parseGitUrl("GIT+HTTPS://GITHUB.COM/USER/REPO.GIT");
    expect(url).toStrictEqual(new URL("https://github.com/USER/REPO.GIT"));
  });

  it("should allow URLs to use the file protocol", () => {
    const url = parseGitUrl("file:///path/to/repo.git");
    expect(url).toStrictEqual(new URL("file:///path/to/repo.git"));
  });

  it("should allow file paths", () => {
    const url = parseGitUrl("/path/to/repo.git");
    expect(url).toStrictEqual(new URL("file:///path/to/repo.git"));
  });

  it("should not allow URLs to use the FTP protocol", () => {
    expect(() => parseGitUrl("ftp://github.com/user/repo.git")).toThrow();
  });

  it("should not allow URLs without a protocol", () => {
    expect(() => parseGitUrl("github.com/user/repo.git")).toThrow();
  });

  it("should not allow URLs with a plus in the protocol", () => {
    expect(() => parseGitUrl("get+https://github.com/user/repo.git")).toThrow();
  });

  it("should not allow URLs starting with a colon", () => {
    expect(() => parseGitUrl(":user/repo.git")).toThrow();
  });
});
