import { describe, it, expect, vi } from "vitest";
import { GitUrl } from "./git-url.js";

vi.mock(import("node:url"), async (importOriginal) => {
  const originalModule = await importOriginal();
  return {
    ...originalModule,
    pathToFileURL: (path, options) => originalModule.pathToFileURL(path, { ...options, windows: false }),
  };
});

describe("GitUrl", () => {
  describe("constructor", () => {
    it("should allow URLs to use the git protocol", () => {
      const url = new GitUrl("git://github.com/user/repo.git");
      expect(url.href).toBe("git://github.com/user/repo.git");
    });

    it("should allow URLs to use the SSH protocol", () => {
      const url = new GitUrl("ssh://github.com/user/repo.git");
      expect(url.href).toBe("ssh://github.com/user/repo.git");
    });

    it("should allow URLs to use the SSH protocol with the git prefix", () => {
      const url = new GitUrl("git+ssh://github.com/user/repo.git");
      expect(url.href).toBe("ssh://github.com/user/repo.git");
    });

    it("should allow SCP style URLs", () => {
      const url = new GitUrl("git@github.com:user/repo.git");
      expect(url.href).toBe("ssh://git@github.com/user/repo.git");
    });

    it("should allow SCP style URLs without a username", () => {
      const url = new GitUrl("github.com:user/repo.git");
      expect(url.href).toBe("ssh://github.com/user/repo.git");
    });

    it("should allow SCP style URLs with leading slashes", () => {
      const url = new GitUrl("git@github.com:/user/repo.git");
      expect(url.href).toBe("ssh://git@github.com/user/repo.git");
    });

    it("should not treat a url like a SCP style URL when the host name is a valid protocol", () => {
      const url = new GitUrl("git:user/repo.git");
      expect(url.href).toBe("git:user/repo.git");
    });

    it("should allow URLs to use the HTTPS protocol", () => {
      const url = new GitUrl("https://github.com/user/repo.git");
      expect(url.href).toBe("https://github.com/user/repo.git");
    });

    it("should allow URLs to use the HTTPS protocol with the git prefix", () => {
      const url = new GitUrl("git+https://github.com/user/repo.git");
      expect(url.href).toBe("https://github.com/user/repo.git");
    });

    it("should allow URLs to use the HTTPS protocol with the git prefix in ALL CAPS", () => {
      const url = new GitUrl("GIT+HTTPS://GITHUB.COM/USER/REPO.GIT");
      expect(url.href).toBe("https://github.com/USER/REPO.GIT");
    });

    it("should allow URLs to use the file protocol", () => {
      const url = new GitUrl("file:///path/to/repo.git");
      expect(url.href).toBe("file:///path/to/repo.git");
    });

    it("should allow file paths", () => {
      const url = new GitUrl("/path/to/repo.git");
      expect(url.href).toBe("file:///path/to/repo.git");
    });

    it("should not allow URLs to use the FTP protocol", () => {
      expect(() => new GitUrl("ftp://github.com/user/repo.git")).toThrow();
    });

    it("should not allow URLs without a protocol", () => {
      expect(() => new GitUrl("github.com/user/repo.git")).toThrow();
    });

    it("should not allow URLs with a plus in the protocol", () => {
      expect(() => new GitUrl("get+https://github.com/user/repo.git")).toThrow();
    });

    it("should not allow URLs starting with a colon", () => {
      expect(() => new GitUrl(":user/repo.git")).toThrow();
    });
  });
});
