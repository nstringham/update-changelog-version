import { describe, it, expect } from "vitest";
import { Bitbucket, GitHub, GitLab, InvalidRepositoryUrlError, parseRepositoryUrl } from "./repository.js";
import { parseGitUrl } from "./git-url.js";

describe("Repository", () => {
  describe("parseChangesUrl", () => {
    it("should be the inverse of getChangesUrl", () => {
      const changeUrls = [
        "https://github.com/nstringham/google-calendar-event-fetcher/tree/HEAD",
        "https://github.com/nstringham/google-calendar-event-fetcher/tree/v0.0.1",
        "https://github.com/nstringham/google-calendar-event-fetcher/compare/v0.1.0..v0.2.0",
        "https://github.com/nstringham/google-calendar-event-fetcher/compare/v0.3.0..HEAD",
        "https://bitbucket.org/fargo3d/public/src/HEAD",
        "https://bitbucket.org/fargo3d/public/src/1.3",
        "https://bitbucket.org/fargo3d/public/branches/compare/2.0%0D1.3",
        "https://bitbucket.org/fargo3d/public/branches/compare/HEAD%0D2.0",
        "https://gitlab.com/inkscape/inkscape/-/tree/HEAD",
        "https://gitlab.com/inkscape/inkscape/-/tree/INKSCAPE_1_0",
        "https://gitlab.com/inkscape/inkscape/-/compare/INKSCAPE_1_0_2..INKSCAPE_1_2_1",
        "https://gitlab.com/inkscape/inkscape/-/compare/INKSCAPE_1_4_4..HEAD",
      ];

      for (const changeUrl of changeUrls) {
        const repository = parseRepositoryUrl(changeUrl);
        const { base, compare } = repository.parseChangesUrl(changeUrl);
        expect(repository.getChangesUrl(base, compare)).toBe(changeUrl);
      }
    });
  });
});

describe("GitHub", () => {
  describe("fromUrl", () => {
    it("should support git://*", () => {
      const gitUrl = parseGitUrl("git://github.com/jamesor/mongoose-versioner");
      expect(GitHub.fromUrl(gitUrl).getRepositoryUrl()).toBe("https://github.com/jamesor/mongoose-versioner");
    });

    it("should support git://*.git", () => {
      const gitUrl = parseGitUrl("git://github.com/treygriffith/cellar.git");
      expect(GitHub.fromUrl(gitUrl).getRepositoryUrl()).toBe("https://github.com/treygriffith/cellar");
    });

    it("should support https://*", () => {
      const gitUrl = parseGitUrl("https://github.com/Empeeric/i18n-node");
      expect(GitHub.fromUrl(gitUrl).getRepositoryUrl()).toBe("https://github.com/Empeeric/i18n-node");
    });

    it("should support https://*.git", () => {
      const gitUrl = parseGitUrl("https://jpillora@github.com/banchee/tranquil.git");
      expect(GitHub.fromUrl(gitUrl).getRepositoryUrl()).toBe("https://github.com/banchee/tranquil");
    });

    it("should preserve dots in repository names", () => {
      const gitUrl = parseGitUrl("https://github.com/my.team/my.repo.git");
      expect(GitHub.fromUrl(gitUrl).getRepositoryUrl()).toBe("https://github.com/my.team/my.repo");
    });

    it("should allow trailing slash after .git", () => {
      const gitUrl = parseGitUrl("https://github.com/nstringham/update-changelog-version.git/");
      expect(GitHub.fromUrl(gitUrl).getRepositoryUrl()).toBe("https://github.com/nstringham/update-changelog-version");
    });

    it("should throw error on failure", () => {
      const gitUrl = parseGitUrl("git://github.com/justgord/.git");
      expect(() => GitHub.fromUrl(gitUrl)).toThrow("Invalid GitHub URL");
    });

    it("should throw error for non-github URLs", () => {
      const gitUrl = parseGitUrl("https://gitlab.com/nstringham/update-changelog-version");
      expect(() => GitHub.fromUrl(gitUrl)).toThrow("Invalid GitHub URL");
    });

    it("should parse git@github.com:bcoe/thumbd.git", () => {
      const gitUrl = parseGitUrl("git@github.com:bcoe/thumbd.git");
      expect(GitHub.fromUrl(gitUrl).getRepositoryUrl()).toBe("https://github.com/bcoe/thumbd");
    });

    it("should parse git@github.com:/bcoe/thumbd.git", () => {
      const gitUrl = parseGitUrl("git@github.com:/bcoe/thumbd.git");
      expect(GitHub.fromUrl(gitUrl).getRepositoryUrl()).toBe("https://github.com/bcoe/thumbd");
    });

    it("should parse git@github.com:bcoe/thumbd.git#2.7.0", () => {
      const gitUrl = parseGitUrl("git@github.com:bcoe/thumbd.git#2.7.0");
      expect(GitHub.fromUrl(gitUrl).getRepositoryUrl()).toBe("https://github.com/bcoe/thumbd");
    });

    it("should parse git+https://github.com/bcoe/thumbd.git", () => {
      const gitUrl = parseGitUrl("git+https://github.com/bcoe/thumbd.git");
      expect(GitHub.fromUrl(gitUrl).getRepositoryUrl()).toBe("https://github.com/bcoe/thumbd");
    });

    it("should parse git+ssh://github.com/bcoe/thumbd.git", () => {
      const gitUrl = parseGitUrl("git+ssh://github.com/bcoe/thumbd.git");
      expect(GitHub.fromUrl(gitUrl).getRepositoryUrl()).toBe("https://github.com/bcoe/thumbd");
    });

    it("should parse https://EastCloud@github.com/EastCloud/node-websockets.git", () => {
      const gitUrl = parseGitUrl("https://EastCloud@github.com/EastCloud/node-websockets.git");
      expect(GitHub.fromUrl(gitUrl).getRepositoryUrl()).toBe("https://github.com/EastCloud/node-websockets");
    });

    it("should parse ssh://git@ssh.github.com:443/nstringham/update-changelog-version.git", () => {
      const gitUrl = parseGitUrl("ssh://git@ssh.github.com:443/nstringham/update-changelog-version.git");
      expect(GitHub.fromUrl(gitUrl).getRepositoryUrl()).toBe("https://github.com/nstringham/update-changelog-version");
    });

    it("should preserve leading digits in owner names", () => {
      const gitUrl = parseGitUrl("git@github.com:123team/project.git");
      expect(GitHub.fromUrl(gitUrl).getRepositoryUrl()).toBe("https://github.com/123team/project");
    });

    it("should parse https://github.com/nstringham/update-changelog-version/tree/v1.0.0", () => {
      const url = parseGitUrl("https://github.com/nstringham/update-changelog-version/tree/v1.0.0");
      expect(GitHub.fromUrl(url).getRepositoryUrl()).toBe("https://github.com/nstringham/update-changelog-version");
    });

    it("should parse https://github.com/nstringham/update-changelog-version/compare/v1.0.0..HEAD", () => {
      const url = parseGitUrl("https://github.com/nstringham/update-changelog-version/compare/v1.0.0..HEAD");
      expect(GitHub.fromUrl(url).getRepositoryUrl()).toBe("https://github.com/nstringham/update-changelog-version");
    });

    it("should parse ignore url fragments", () => {
      const url = parseGitUrl("https://github.com/nstringham/update-changelog-version#readme");
      expect(GitHub.fromUrl(url).getRepositoryUrl()).toBe("https://github.com/nstringham/update-changelog-version");
    });
  });

  describe("getChangesUrl", () => {
    it("should return a tree url when the base is null", () => {
      const github = new GitHub("nstringham", "update-changelog-version");
      expect(github.getChangesUrl(null, "v1.0.0")).toBe(
        "https://github.com/nstringham/update-changelog-version/tree/v1.0.0",
      );
    });

    it("should compare to HEAD when compare is null", () => {
      const github = new GitHub("nstringham", "update-changelog-version");
      expect(github.getChangesUrl("v1.0.0", null)).toBe(
        "https://github.com/nstringham/update-changelog-version/compare/v1.0.0..HEAD",
      );
    });

    it("should compare compare to base when both base and compare are not null", () => {
      const github = new GitHub("nstringham", "update-changelog-version");
      expect(github.getChangesUrl("v1.0.0", "v1.0.1")).toBe(
        "https://github.com/nstringham/update-changelog-version/compare/v1.0.0..v1.0.1",
      );
    });
  });

  describe("parseChangesUrl", () => {
    it("should parse a base url as no base and no compare", () => {
      const github = new GitHub("nstringham", "update-changelog-version");
      expect(github.parseChangesUrl("https://github.com/nstringham/update-changelog-version")).toStrictEqual({
        base: null,
        compare: null,
      });
    });

    it("should parse a tree url into a compare with no base", () => {
      const github = new GitHub("nstringham", "update-changelog-version");
      expect(
        github.parseChangesUrl("https://github.com/nstringham/update-changelog-version/tree/v1.0.0"),
      ).toStrictEqual({
        base: null,
        compare: "v1.0.0",
      });
    });

    it("should parse a tree url of HEAD into no base and no compare", () => {
      const github = new GitHub("nstringham", "update-changelog-version");
      expect(github.parseChangesUrl("https://github.com/nstringham/update-changelog-version/tree/HEAD")).toStrictEqual({
        base: null,
        compare: null,
      });
    });

    it("should parse a compare url where the compare is HEAD", () => {
      const github = new GitHub("nstringham", "update-changelog-version");
      expect(
        github.parseChangesUrl("https://github.com/nstringham/update-changelog-version/compare/v1.0.0..HEAD"),
      ).toStrictEqual({
        base: "v1.0.0",
        compare: null,
      });
    });

    it("should parse a compare url where the compare is not HEAD", () => {
      const github = new GitHub("nstringham", "update-changelog-version");
      expect(
        github.parseChangesUrl("https://github.com/nstringham/update-changelog-version/compare/v1.0.0..v1.0.1"),
      ).toStrictEqual({
        base: "v1.0.0",
        compare: "v1.0.1",
      });
    });

    it("should parse a legacy three-dot compare url", () => {
      const github = new GitHub("nstringham", "update-changelog-version");
      expect(
        github.parseChangesUrl("https://github.com/nstringham/update-changelog-version/compare/v1.0.0...HEAD"),
      ).toStrictEqual({
        base: "v1.0.0",
        compare: null,
      });
    });

    it("should parse a tree url where the ref contains a slash", () => {
      const github = new GitHub("nstringham", "update-changelog-version");
      expect(
        github.parseChangesUrl("https://github.com/nstringham/update-changelog-version/tree/release/v1.0.0"),
      ).toStrictEqual({
        base: null,
        compare: "release/v1.0.0",
      });
    });

    it("should throw an error when the URL does not belong to the repository", () => {
      const github = new GitHub("nstringham", "update-changelog-version");
      expect(() => github.parseChangesUrl("https://github.com/other/repo/tree/v1.0.0")).toThrow(
        "is not the same repository as",
      );
    });

    it("should throw an error when the URL is not a tree or compare URL", () => {
      const github = new GitHub("nstringham", "update-changelog-version");
      expect(() => github.parseChangesUrl("https://github.com/nstringham/update-changelog-version/releases")).toThrow(
        "Invalid changes url:",
      );
    });

    it("should refuse to parse extremely long urls", () => {
      const github = new GitHub("nstringham", "update-changelog-version");
      const url = "https://github.com/nstringham/update-changelog-version/" + "a".repeat(1000);
      expect(() => github.parseChangesUrl(url)).toThrow("Changes URL must not be longer than 1000 characters");
    });
  });
});

describe("Bitbucket", () => {
  describe("fromUrl", () => {
    it("should support git://*", () => {
      const gitUrl = parseGitUrl("git@bitbucket.org:alex-e-leon/node-bitbucket-url-from-git.git");
      expect(Bitbucket.fromUrl(gitUrl).getRepositoryUrl()).toBe(
        "https://bitbucket.org/alex-e-leon/node-bitbucket-url-from-git",
      );
    });

    it("should support git://*.git", () => {
      const gitUrl = parseGitUrl("git://bitbucket.org/alex-e-leon/node-bitbucket-url-from-git.git");
      expect(Bitbucket.fromUrl(gitUrl).getRepositoryUrl()).toBe(
        "https://bitbucket.org/alex-e-leon/node-bitbucket-url-from-git",
      );
    });

    it("should support https://*", () => {
      const gitUrl = parseGitUrl("https://bitbucket.org/alex-e-leon/node-bitbucket-url-from-git");
      expect(Bitbucket.fromUrl(gitUrl).getRepositoryUrl()).toBe(
        "https://bitbucket.org/alex-e-leon/node-bitbucket-url-from-git",
      );
    });

    it("should support https://*.git", () => {
      const gitUrl = parseGitUrl("https://alex@bitbucket.org/alex-e-leon/node-bitbucket-url-from-git.git");
      expect(Bitbucket.fromUrl(gitUrl).getRepositoryUrl()).toBe(
        "https://bitbucket.org/alex-e-leon/node-bitbucket-url-from-git",
      );
    });

    it("should preserve dots in repository names", () => {
      const gitUrl = parseGitUrl("https://bitbucket.org/my.team/my.repo.git");
      expect(Bitbucket.fromUrl(gitUrl).getRepositoryUrl()).toBe("https://bitbucket.org/my.team/my.repo");
    });

    it("should allow trailing slash after .git", () => {
      const gitUrl = parseGitUrl("https://bitbucket.org/nstringham/update-changelog-version.git/");
      expect(Bitbucket.fromUrl(gitUrl).getRepositoryUrl()).toBe(
        "https://bitbucket.org/nstringham/update-changelog-version",
      );
    });

    it("should throw error on failure", () => {
      const gitUrl = parseGitUrl("git://bitbucket.org/alex-e-leon/.git");
      expect(() => Bitbucket.fromUrl(gitUrl)).toThrow("Invalid Bitbucket URL");
    });

    it("should throw error for non-bitbucket URLs", () => {
      const gitUrl = parseGitUrl("https://github.com/nstringham/update-changelog-version");
      expect(() => Bitbucket.fromUrl(gitUrl)).toThrow("Invalid Bitbucket URL");
    });

    it("should parse git@bitbucket.org:/alex-e-leon/node-bitbucket-url-from-git.git", () => {
      const gitUrl = parseGitUrl("git@bitbucket.org:/alex-e-leon/node-bitbucket-url-from-git.git");
      expect(Bitbucket.fromUrl(gitUrl).getRepositoryUrl()).toBe(
        "https://bitbucket.org/alex-e-leon/node-bitbucket-url-from-git",
      );
    });

    it("should parse git@bitbucket.org:bcoe/thumbd.git#2.7.0", () => {
      const gitUrl = parseGitUrl("git@bitbucket.org:alex-e-leon/node-bitbucket-url-from-git.git#2.7.0");
      expect(Bitbucket.fromUrl(gitUrl).getRepositoryUrl()).toBe(
        "https://bitbucket.org/alex-e-leon/node-bitbucket-url-from-git",
      );
    });

    it("should parse git+https://bitbucket.org/alex-e-leon/node-bitbucket-url-from-git.git", () => {
      const gitUrl = parseGitUrl("git+https://bitbucket.org/alex-e-leon/node-bitbucket-url-from-git.git");
      expect(Bitbucket.fromUrl(gitUrl).getRepositoryUrl()).toBe(
        "https://bitbucket.org/alex-e-leon/node-bitbucket-url-from-git",
      );
    });

    it("should parse git+ssh://bitbucket.org/alex-e-leon/node-bitbucket-url-from-git.git", () => {
      const gitUrl = parseGitUrl("git+ssh://bitbucket.org/alex-e-leon/node-bitbucket-url-from-git.git");
      expect(Bitbucket.fromUrl(gitUrl).getRepositoryUrl()).toBe(
        "https://bitbucket.org/alex-e-leon/node-bitbucket-url-from-git",
      );
    });

    it("should parse git+ssh://altssh.bitbucket.org:433/alex-e-leon/node-bitbucket-url-from-git.git", () => {
      const gitUrl = parseGitUrl("git+ssh://altssh.bitbucket.org:433/alex-e-leon/node-bitbucket-url-from-git.git");
      expect(Bitbucket.fromUrl(gitUrl).getRepositoryUrl()).toBe(
        "https://bitbucket.org/alex-e-leon/node-bitbucket-url-from-git",
      );
    });

    it("should preserve leading digits in workspace names", () => {
      const gitUrl = parseGitUrl("git@bitbucket.org:123team/project.git");
      expect(Bitbucket.fromUrl(gitUrl).getRepositoryUrl()).toBe("https://bitbucket.org/123team/project");
    });

    it("should parse git@altssh.bitbucket.org:nstringham/update-changelog-version.git", () => {
      const gitUrl = parseGitUrl("git@altssh.bitbucket.org:nstringham/update-changelog-version.git");
      expect(Bitbucket.fromUrl(gitUrl).getRepositoryUrl()).toBe(
        "https://bitbucket.org/nstringham/update-changelog-version",
      );
    });

    it("should parse https://bitbucket.org/nstringham/update-changelog-version", () => {
      const url = parseGitUrl("https://bitbucket.org/nstringham/update-changelog-version");
      expect(Bitbucket.fromUrl(url).getRepositoryUrl()).toBe(
        "https://bitbucket.org/nstringham/update-changelog-version",
      );
    });

    it("should parse ignore url fragments", () => {
      const url = parseGitUrl("https://bitbucket.org/nstringham/update-changelog-version#readme");
      expect(Bitbucket.fromUrl(url).getRepositoryUrl()).toBe(
        "https://bitbucket.org/nstringham/update-changelog-version",
      );
    });
  });

  describe("getChangesUrl", () => {
    it("should return a tag url when the base is null", () => {
      const bitbucket = new Bitbucket("nstringham", "update-changelog-version");
      expect(bitbucket.getChangesUrl(null, "v1.0.0")).toBe(
        "https://bitbucket.org/nstringham/update-changelog-version/src/v1.0.0",
      );
    });

    it("should compare to HEAD when compare is null", () => {
      const bitbucket = new Bitbucket("nstringham", "update-changelog-version");
      expect(bitbucket.getChangesUrl("v1.0.0", null)).toBe(
        "https://bitbucket.org/nstringham/update-changelog-version/branches/compare/HEAD%0Dv1.0.0",
      );
    });

    it("should compare compare to base when both base and compare are not null", () => {
      const bitbucket = new Bitbucket("nstringham", "update-changelog-version");
      expect(bitbucket.getChangesUrl("v1.0.0", "v1.0.1")).toBe(
        "https://bitbucket.org/nstringham/update-changelog-version/branches/compare/v1.0.1%0Dv1.0.0",
      );
    });
  });

  describe("parseChangesUrl", () => {
    it("should parse a base url as no base and no compare", () => {
      const bitbucket = new Bitbucket("nstringham", "update-changelog-version");
      expect(bitbucket.parseChangesUrl("https://bitbucket.org/nstringham/update-changelog-version")).toStrictEqual({
        base: null,
        compare: null,
      });
    });

    it("should parse a src url into a compare with no base", () => {
      const bitbucket = new Bitbucket("nstringham", "update-changelog-version");
      expect(
        bitbucket.parseChangesUrl("https://bitbucket.org/nstringham/update-changelog-version/src/v1.0.0"),
      ).toStrictEqual({
        base: null,
        compare: "v1.0.0",
      });
    });

    it("should parse a src url of HEAD into no base and no compare", () => {
      const bitbucket = new Bitbucket("nstringham", "update-changelog-version");
      expect(
        bitbucket.parseChangesUrl("https://bitbucket.org/nstringham/update-changelog-version/src/HEAD"),
      ).toStrictEqual({
        base: null,
        compare: null,
      });
    });

    it("should parse a compare url where the compare is HEAD", () => {
      const bitbucket = new Bitbucket("nstringham", "update-changelog-version");
      expect(
        bitbucket.parseChangesUrl(
          "https://bitbucket.org/nstringham/update-changelog-version/branches/compare/HEAD%0Dv1.0.0",
        ),
      ).toStrictEqual({
        base: "v1.0.0",
        compare: null,
      });
    });

    it("should parse a compare url where the compare is not HEAD", () => {
      const bitbucket = new Bitbucket("nstringham", "update-changelog-version");
      expect(
        bitbucket.parseChangesUrl(
          "https://bitbucket.org/nstringham/update-changelog-version/branches/compare/v1.0.1%0Dv1.0.0",
        ),
      ).toStrictEqual({
        base: "v1.0.0",
        compare: "v1.0.1",
      });
    });

    it("should parse a tag url where the ref contains a slash", () => {
      const bitbucket = new Bitbucket("nstringham", "update-changelog-version");
      expect(
        bitbucket.parseChangesUrl("https://bitbucket.org/nstringham/update-changelog-version/src/release/v1.0.0"),
      ).toStrictEqual({
        base: null,
        compare: "release/v1.0.0",
      });
    });

    it("should throw an error when the URL does not belong to the repository", () => {
      const bitbucket = new Bitbucket("nstringham", "update-changelog-version");
      expect(() => bitbucket.parseChangesUrl("https://bitbucket.org/other/repo/src/v1.0.0")).toThrow(
        "is not the same repository as",
      );
    });

    it("should throw an error when the URL is not a src or compare URL", () => {
      const bitbucket = new Bitbucket("nstringham", "update-changelog-version");
      expect(() =>
        bitbucket.parseChangesUrl("https://bitbucket.org/nstringham/update-changelog-version/pipelines"),
      ).toThrow("Invalid changes url:");
    });

    it("should refuse to parse extremely long urls", () => {
      const bitbucket = new Bitbucket("nstringham", "update-changelog-version");
      const url = "https://bitbucket.org/nstringham/update-changelog-version/" + "a".repeat(1000);
      expect(() => bitbucket.parseChangesUrl(url)).toThrow("Changes URL must not be longer than 1000 characters");
    });
  });
});

describe("GitLab", () => {
  describe("fromUrl", () => {
    it("should parse git://gitlab.com/*", () => {
      const gitUrl = parseGitUrl("git://gitlab.com/gitlab-org/gitlab-vscode-extension.git");
      expect(GitLab.fromUrl(gitUrl).getRepositoryUrl()).toBe("https://gitlab.com/gitlab-org/gitlab-vscode-extension");
    });

    it("should parse git@gitlab.com:*", () => {
      const gitUrl = parseGitUrl("git@gitlab.com:gitlab-org/gitlab-vscode-extension.git");
      expect(GitLab.fromUrl(gitUrl).getRepositoryUrl()).toBe("https://gitlab.com/gitlab-org/gitlab-vscode-extension");
    });

    it("should parse https://gitlab.com/*", () => {
      const gitUrl = parseGitUrl("https://gitlab.com/gitlab-org/gitlab-vscode-extension");
      expect(GitLab.fromUrl(gitUrl).getRepositoryUrl()).toBe("https://gitlab.com/gitlab-org/gitlab-vscode-extension");
    });

    it("should parse http://gitlab.com/*", () => {
      const gitUrl = parseGitUrl("http://gitlab.com/gitlab-org/gitlab-vscode-extension.git");
      expect(GitLab.fromUrl(gitUrl).getRepositoryUrl()).toBe("https://gitlab.com/gitlab-org/gitlab-vscode-extension");
    });

    it("should parse git+https://gitlab.com/*", () => {
      const gitUrl = parseGitUrl("git+https://gitlab.com/gitlab-org/gitlab-vscode-extension.git");
      expect(GitLab.fromUrl(gitUrl).getRepositoryUrl()).toBe("https://gitlab.com/gitlab-org/gitlab-vscode-extension");
    });

    it("should parse https://username@gitlab.com/*", () => {
      const gitUrl = parseGitUrl("https://username@gitlab.com/gitlab-org/gitlab-vscode-extension.git");
      expect(GitLab.fromUrl(gitUrl).getRepositoryUrl()).toBe("https://gitlab.com/gitlab-org/gitlab-vscode-extension");
    });

    it("should parse git@gitlab.com:*", () => {
      const gitUrl = parseGitUrl("git@gitlab.com:gitlab-org/gitlab-vscode-extension.git");
      expect(GitLab.fromUrl(gitUrl).getRepositoryUrl()).toBe("https://gitlab.com/gitlab-org/gitlab-vscode-extension");
    });

    it("should parse gitlab.com:*", () => {
      const gitUrl = parseGitUrl("gitlab.com:gitlab-org/gitlab-vscode-extension.git");
      expect(GitLab.fromUrl(gitUrl).getRepositoryUrl()).toBe("https://gitlab.com/gitlab-org/gitlab-vscode-extension");
    });

    it("should parse git@gitlab.com:*", () => {
      const gitUrl = parseGitUrl("git@gitlab.com:gitlab-org/gitlab-vscode-extension");
      expect(GitLab.fromUrl(gitUrl).getRepositoryUrl()).toBe("https://gitlab.com/gitlab-org/gitlab-vscode-extension");
    });

    it("should parse git@gitlab.com:*", () => {
      const gitUrl = parseGitUrl("git@gitlab.com:gitlab-org/gitlab-vscode-extension.git");
      expect(GitLab.fromUrl(gitUrl).getRepositoryUrl()).toBe("https://gitlab.com/gitlab-org/gitlab-vscode-extension");
    });

    it("should throw error on failure", () => {
      const gitUrl = parseGitUrl("https://gitlab.com/nstringham.git");
      expect(() => GitLab.fromUrl(gitUrl)).toThrow("Invalid GitLab URL");
    });

    it("should throw error for non-gitlab URLs", () => {
      const gitUrl = parseGitUrl("https://github.com/nstringham/update-changelog-version");
      expect(() => GitLab.fromUrl(gitUrl)).toThrow("Invalid GitLab URL");
    });

    it("should parse nested namespaces in ssh url", () => {
      const gitUrl = parseGitUrl("git@gitlab.com:gitlab-org/gitlab-services/design.gitlab.com.git");
      expect(GitLab.fromUrl(gitUrl).getRepositoryUrl()).toBe(
        "https://gitlab.com/gitlab-org/gitlab-services/design.gitlab.com",
      );
    });

    it("should parse nested namespaces in https url", () => {
      const gitUrl = parseGitUrl("https://gitlab.com/gitlab-org/gitlab-services/design.gitlab.com.git");
      expect(GitLab.fromUrl(gitUrl).getRepositoryUrl()).toBe(
        "https://gitlab.com/gitlab-org/gitlab-services/design.gitlab.com",
      );
    });

    it("should parse web url", () => {
      const url = parseGitUrl("https://gitlab.com/gitlab-org/gitlab-vscode-extension");
      expect(GitLab.fromUrl(url).getRepositoryUrl()).toBe("https://gitlab.com/gitlab-org/gitlab-vscode-extension");
    });

    it("should parse nested namespaces in web url", () => {
      const url = parseGitUrl("https://gitlab.com/gitlab-org/gitlab-services/design.gitlab.com/-/environments");
      expect(GitLab.fromUrl(url).getRepositoryUrl()).toBe(
        "https://gitlab.com/gitlab-org/gitlab-services/design.gitlab.com",
      );
    });

    it("should parse ignore url fragments", () => {
      const url = parseGitUrl("https://gitlab.com/gitlab-org/gitlab-vscode-extension/#troubleshooting");
      expect(GitLab.fromUrl(url).getRepositoryUrl()).toBe("https://gitlab.com/gitlab-org/gitlab-vscode-extension");
    });
  });

  describe("getChangesUrl", () => {
    it("should return a tree url when the base is null", () => {
      const gitlab = new GitLab("nstringham", "update-changelog-version");
      expect(gitlab.getChangesUrl(null, "v1.0.0")).toBe(
        "https://gitlab.com/nstringham/update-changelog-version/-/tree/v1.0.0",
      );
    });

    it("should compare to HEAD when compare is null", () => {
      const gitlab = new GitLab("nstringham", "update-changelog-version");
      expect(gitlab.getChangesUrl("v1.0.0", null)).toBe(
        "https://gitlab.com/nstringham/update-changelog-version/-/compare/v1.0.0..HEAD",
      );
    });

    it("should compare compare to base when both base and compare are not null", () => {
      const gitlab = new GitLab("nstringham", "update-changelog-version");
      expect(gitlab.getChangesUrl("v1.0.0", "v1.0.1")).toBe(
        "https://gitlab.com/nstringham/update-changelog-version/-/compare/v1.0.0..v1.0.1",
      );
    });
  });

  describe("parseChangesUrl", () => {
    it("should parse a base url as no base and no compare", () => {
      const gitlab = new GitLab("nstringham", "update-changelog-version");
      expect(gitlab.parseChangesUrl("https://gitlab.com/nstringham/update-changelog-version")).toStrictEqual({
        base: null,
        compare: null,
      });
    });

    it("should parse a tree url into a compare with no base", () => {
      const gitlab = new GitLab("nstringham", "update-changelog-version");
      expect(
        gitlab.parseChangesUrl("https://gitlab.com/nstringham/update-changelog-version/-/tree/v1.0.0"),
      ).toStrictEqual({
        base: null,
        compare: "v1.0.0",
      });
    });

    it("should parse a tree url of HEAD into no base and no compare", () => {
      const gitlab = new GitLab("nstringham", "update-changelog-version");
      expect(
        gitlab.parseChangesUrl("https://gitlab.com/nstringham/update-changelog-version/-/tree/HEAD"),
      ).toStrictEqual({
        base: null,
        compare: null,
      });
    });

    it("should parse a compare url where the compare is HEAD", () => {
      const gitlab = new GitLab("nstringham", "update-changelog-version");
      expect(
        gitlab.parseChangesUrl("https://gitlab.com/nstringham/update-changelog-version/-/compare/v1.0.0..HEAD"),
      ).toStrictEqual({
        base: "v1.0.0",
        compare: null,
      });
    });

    it("should parse a compare url where the compare is not HEAD", () => {
      const gitlab = new GitLab("nstringham", "update-changelog-version");
      expect(
        gitlab.parseChangesUrl("https://gitlab.com/nstringham/update-changelog-version/-/compare/v1.0.0..v1.0.1"),
      ).toStrictEqual({
        base: "v1.0.0",
        compare: "v1.0.1",
      });
    });

    it("should parse a legacy three-dot compare url", () => {
      const gitlab = new GitLab("nstringham", "update-changelog-version");
      expect(
        gitlab.parseChangesUrl("https://gitlab.com/nstringham/update-changelog-version/-/compare/v1.0.0...HEAD"),
      ).toStrictEqual({
        base: "v1.0.0",
        compare: null,
      });
    });

    it("should parse a tree url where the ref contains a slash", () => {
      const gitlab = new GitLab("nstringham", "update-changelog-version");
      expect(
        gitlab.parseChangesUrl("https://gitlab.com/nstringham/update-changelog-version/-/tree/release/v1.0.0"),
      ).toStrictEqual({
        base: null,
        compare: "release/v1.0.0",
      });
    });

    it("should throw an error when the URL does not belong to the repository", () => {
      const gitlab = new GitLab("nstringham", "update-changelog-version");
      expect(() => gitlab.parseChangesUrl("https://gitlab.com/other/repo/-/tree/v1.0.0")).toThrow(
        "is not the same repository as",
      );
    });

    it("should throw an error when the URL is not a tree or compare URL", () => {
      const gitlab = new GitLab("nstringham", "update-changelog-version");
      expect(() => gitlab.parseChangesUrl("https://gitlab.com/nstringham/update-changelog-version/-/issues")).toThrow(
        "Invalid changes url:",
      );
    });

    it("should refuse to parse extremely long urls", () => {
      const gitlab = new GitLab("nstringham", "update-changelog-version");
      const url = "https://gitlab.com/nstringham/update-changelog-version/" + "a".repeat(1000);
      expect(() => gitlab.parseChangesUrl(url)).toThrow("Changes URL must not be longer than 1000 characters");
    });
  });
});

describe("parseRepositoryUrl", () => {
  it("should parse GitHub URLs", () => {
    const url = "https://github.com/nstringham/update-changelog-version";
    expect(parseRepositoryUrl(url).getRepositoryUrl()).toBe(url);
  });

  it("should parse Bitbucket URLs", () => {
    const url = "https://bitbucket.org/nstringham/update-changelog-version";
    expect(parseRepositoryUrl(url).getRepositoryUrl()).toBe(url);
  });

  it("should parse GitLab URLs", () => {
    const url = "https://gitlab.com/nstringham/update-changelog-version";
    expect(parseRepositoryUrl(url).getRepositoryUrl()).toBe(url);
  });

  it("should throw for invalid URLs", () => {
    expect(() => parseRepositoryUrl("https://example.com/owner/repo")).toThrow("Invalid repository URL");
  });

  it("should not absorb unexpected errors", () => {
    // @ts-expect-error Intentionally passing invalid argument
    expect(() => parseRepositoryUrl(undefined)).toThrow(
      new InvalidRepositoryUrlError('Invalid git URL: "undefined"', {
        cause: expect.objectContaining({ message: expect.stringContaining("Cannot read properties of undefined") }),
      }),
    );
  });
});
