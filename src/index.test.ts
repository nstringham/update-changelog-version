import { beforeEach, describe, it, expect, vi } from "vitest";

import { formatDate } from "./format-date.js";
import { getOriginRemoteUrl } from "./git-remote.js";
import { readPackageFile } from "./package-metadata.js";
import updateChangelogVersion from "./index.js";
import { parseGitUrl } from "./git-url.js";

vi.mock(import("./git-remote.js"), () => ({ getOriginRemoteUrl: vi.fn() }));

vi.mock(import("./package-metadata.js"), () => ({ readPackageFile: vi.fn() }));

const todayDate = formatDate(new Date());

const versionPrefix = "v";

describe("Versioning Changelog", () => {
  beforeEach(() => {
    vi.mocked(getOriginRemoteUrl).mockClear();
    vi.mocked(getOriginRemoteUrl).mockResolvedValue(
      parseGitUrl("git@github.com:nstringham/update-changelog-version.git"),
    );
    vi.mocked(readPackageFile).mockClear();
    vi.mocked(readPackageFile).mockResolvedValue({ version: "1.0.0" });
  });

  it.skip("Handles a non-git repo correctly", () => {
    // TODO: Test when the `.git` folder doesn't exist
  });

  it("Correctly adds a new version", async () => {
    vi.mocked(readPackageFile).mockResolvedValue({ version: "1.0.0" });

    const data = await updateChangelogVersion(
      `
# Changelog

## [Unreleased]
- Foo
      `.trim(),
    );

    expect(data.trim()).toBe(
      `
# Changelog

## [Unreleased]

## [1.0.0] - ${todayDate}
- Foo

[unreleased]: https://github.com/nstringham/update-changelog-version/compare/${versionPrefix}1.0.0..HEAD
[1.0.0]: https://github.com/nstringham/update-changelog-version/tree/${versionPrefix}1.0.0
      `.trim(),
    );
  });

  it("Correctly adds a new version when existing unreleased url does not contain a version number", async () => {
    const data = await updateChangelogVersion(
      `
# Changelog

## [Unreleased]
- Foo

[unreleased]: https://github.com/nstringham/update-changelog-version/
      `.trim(),
    );

    expect(data.trim()).toBe(
      `
# Changelog

## [Unreleased]

## [1.0.0] - ${todayDate}
- Foo

[unreleased]: https://github.com/nstringham/update-changelog-version/compare/${versionPrefix}1.0.0..HEAD
[1.0.0]: https://github.com/nstringham/update-changelog-version/tree/${versionPrefix}1.0.0
      `.trim(),
    );
  });

  it("Correctly updates old unreleased headings", async () => {
    vi.mocked(readPackageFile).mockResolvedValue({ version: "2.0.0" });

    const data = await updateChangelogVersion(
      `
# Changelog

## [Unreleased]
- Foo

## [1.0.0] - 2016-10-10
- Bar

[unreleased]: https://github.com/nstringham/update-changelog-version/compare/${versionPrefix}1.0.0..HEAD
[1.0.0]: https://github.com/nstringham/update-changelog-version/tree/${versionPrefix}1.0.0

      `.trim(),
    );

    expect(data.trim()).toBe(
      `
# Changelog

## [Unreleased]

## [2.0.0] - ${todayDate}
- Foo

## [1.0.0] - 2016-10-10
- Bar

[unreleased]: https://github.com/nstringham/update-changelog-version/compare/${versionPrefix}2.0.0..HEAD
[2.0.0]: https://github.com/nstringham/update-changelog-version/compare/${versionPrefix}1.0.0..${versionPrefix}2.0.0
[1.0.0]: https://github.com/nstringham/update-changelog-version/tree/${versionPrefix}1.0.0
      `.trim(),
    );
  });

  describe("gitlab", () => {
    it("Correctly adds a new gitlab version", async () => {
      vi.mocked(getOriginRemoteUrl).mockResolvedValue(
        parseGitUrl("git@gitlab.com:nstringham/update-changelog-version.git"),
      );
      const data = await updateChangelogVersion(
        `
# Changelog

## [Unreleased]
- Foo
        `.trim(),
      );

      expect(data.trim()).toBe(
        `
# Changelog

## [Unreleased]

## [1.0.0] - ${todayDate}
- Foo

[unreleased]: https://gitlab.com/nstringham/update-changelog-version/-/compare/${versionPrefix}1.0.0..HEAD
[1.0.0]: https://gitlab.com/nstringham/update-changelog-version/-/tree/${versionPrefix}1.0.0
        `.trim(),
      );
    });

    it("Correctly updates old unreleased headings with gitlab urls", async () => {
      vi.mocked(readPackageFile).mockResolvedValue({ version: "2.0.0" });

      vi.mocked(getOriginRemoteUrl).mockResolvedValue(
        parseGitUrl("git@gitlab.com:nstringham/update-changelog-version.git"),
      );
      const data = await updateChangelogVersion(
        `
# Changelog

## [Unreleased]
- Foo

## [1.0.0] - 2016-10-10
- Bar

[unreleased]: https://gitlab.com/nstringham/update-changelog-version/-/compare/${versionPrefix}1.0.0..HEAD
[1.0.0]: https://gitlab.com/nstringham/update-changelog-version/-/tree/${versionPrefix}1.0.0
        `.trim(),
      );

      expect(data.trim()).toBe(
        `
# Changelog

## [Unreleased]

## [2.0.0] - ${todayDate}
- Foo

## [1.0.0] - 2016-10-10
- Bar

[unreleased]: https://gitlab.com/nstringham/update-changelog-version/-/compare/${versionPrefix}2.0.0..HEAD
[2.0.0]: https://gitlab.com/nstringham/update-changelog-version/-/compare/${versionPrefix}1.0.0..${versionPrefix}2.0.0
[1.0.0]: https://gitlab.com/nstringham/update-changelog-version/-/tree/${versionPrefix}1.0.0
        `.trim(),
      );
    });
  });

  describe("bitbucket", () => {
    it("Correctly adds a new bitbucket version", async () => {
      vi.mocked(getOriginRemoteUrl).mockResolvedValue(
        parseGitUrl("git@bitbucket.org:nstringham/update-changelog-version.git"),
      );
      const data = await updateChangelogVersion(
        `
# Changelog

## [Unreleased]
- Foo
        `.trim(),
      );

      expect(data.trim()).toBe(
        `
# Changelog

## [Unreleased]

## [1.0.0] - ${todayDate}
- Foo

[unreleased]: https://bitbucket.org/nstringham/update-changelog-version/branches/compare/HEAD%0D${versionPrefix}1.0.0
[1.0.0]: https://bitbucket.org/nstringham/update-changelog-version/src/${versionPrefix}1.0.0
        `.trim(),
      );
    });

    it("Correctly updates old unreleased headings with bitbucket urls", async () => {
      vi.mocked(readPackageFile).mockResolvedValue({ version: "2.0.0" });

      vi.mocked(getOriginRemoteUrl).mockResolvedValue(
        parseGitUrl("git@bitbucket.org:nstringham/update-changelog-version.git"),
      );
      const data = await updateChangelogVersion(
        `
# Changelog

## [Unreleased]
- Foo

## [1.0.0] - 2016-10-10
- Bar

[unreleased]: https://bitbucket.org/nstringham/update-changelog-version/branches/compare/HEAD%0D${versionPrefix}1.0.0
[1.0.0]: https://bitbucket.org/nstringham/update-changelog-version/src/${versionPrefix}1.0.0

        `.trim(),
      );

      expect(data.trim()).toBe(
        `
# Changelog

## [Unreleased]

## [2.0.0] - ${todayDate}
- Foo

## [1.0.0] - 2016-10-10
- Bar

[unreleased]: https://bitbucket.org/nstringham/update-changelog-version/branches/compare/HEAD%0D${versionPrefix}2.0.0
[2.0.0]: https://bitbucket.org/nstringham/update-changelog-version/branches/compare/${versionPrefix}2.0.0%0D${versionPrefix}1.0.0
[1.0.0]: https://bitbucket.org/nstringham/update-changelog-version/src/${versionPrefix}1.0.0
        `.trim(),
      );
    });
  });

  it("Correctly handles empty Unreleased section", async () => {
    const data = await updateChangelogVersion(
      `
# Changelog

## [Unreleased]
      `.trim(),
    );

    expect(data.trim()).toBe(
      `
# Changelog

## [Unreleased]

## [1.0.0] - ${todayDate}

[unreleased]: https://github.com/nstringham/update-changelog-version/compare/${versionPrefix}1.0.0..HEAD
[1.0.0]: https://github.com/nstringham/update-changelog-version/tree/${versionPrefix}1.0.0
      `.trim(),
    );
  });

  it("Correctly skips old versions for links", async () => {
    vi.mocked(readPackageFile).mockResolvedValue({ version: "2.0.0" });

    const data = await updateChangelogVersion(
      `
# Changelog

## [Unreleased]
- Foo

## [1.0.0] - 2016-10-10
- Bar
      `.trim(),
    );

    expect(data.trim()).toBe(
      `
# Changelog

## [Unreleased]

## [2.0.0] - ${todayDate}
- Foo

## [1.0.0] - 2016-10-10
- Bar

[unreleased]: https://github.com/nstringham/update-changelog-version/compare/${versionPrefix}2.0.0..HEAD
[2.0.0]: https://github.com/nstringham/update-changelog-version/tree/${versionPrefix}2.0.0
      `.trim(),
    );
  });

  it("Correctly handles trailing newlines", async () => {
    vi.mocked(readPackageFile).mockResolvedValue({ version: "1.0.0" });

    const data = await updateChangelogVersion(
      `
# Changelog

## [Unreleased]
- Foo
      `.trim() + "\n",
    );

    expect(data).toBe(
      `
# Changelog

## [Unreleased]

## [1.0.0] - ${todayDate}
- Foo

[unreleased]: https://github.com/nstringham/update-changelog-version/compare/${versionPrefix}1.0.0..HEAD
[1.0.0]: https://github.com/nstringham/update-changelog-version/tree/${versionPrefix}1.0.0
    `.trim() + "\n",
    );
  });

  it("Correctly handles CRLF line endings with trailing newline", async () => {
    vi.mocked(readPackageFile).mockResolvedValue({ version: "1.0.0" });

    const data = await updateChangelogVersion(
      `
# Changelog

## [Unreleased]
- Foo
      `
        .trim()
        .replaceAll("\n", "\r\n") + "\r\n",
    );

    expect(data).toBe(
      `
# Changelog

## [Unreleased]

## [1.0.0] - ${todayDate}
- Foo

[unreleased]: https://github.com/nstringham/update-changelog-version/compare/${versionPrefix}1.0.0..HEAD
[1.0.0]: https://github.com/nstringham/update-changelog-version/tree/${versionPrefix}1.0.0
      `
        .trim()
        .replaceAll("\n", "\r\n") + "\r\n",
    );
  });

  it("Correctly handles tag names with dollar signs in them", async () => {
    vi.mocked(readPackageFile).mockResolvedValue({ version: "2.0.0" });

    const data = await updateChangelogVersion(
      `
# Changelog

## [Unreleased]
- Foo

## [1.0.0] - 2016-10-10
- Bar

[unreleased]: https://github.com/nstringham/update-changelog-version/compare/$&1.0.0..HEAD
[1.0.0]: https://github.com/nstringham/update-changelog-version/tree/$&1.0.0

      `.trim(),
      { versionPrefix: "$&" },
    );

    expect(data.trim()).toBe(
      `
# Changelog

## [Unreleased]

## [2.0.0] - ${todayDate}
- Foo

## [1.0.0] - 2016-10-10
- Bar

[unreleased]: https://github.com/nstringham/update-changelog-version/compare/$&2.0.0..HEAD
[2.0.0]: https://github.com/nstringham/update-changelog-version/compare/$&1.0.0..$&2.0.0
[1.0.0]: https://github.com/nstringham/update-changelog-version/tree/$&1.0.0
      `.trim(),
    );
  });

  it("Converts unreleased link to lowercase to match keepachangelog.com", async () => {
    vi.mocked(readPackageFile).mockResolvedValue({ version: "2.0.0" });

    const changelog = await updateChangelogVersion(
      `
# Changelog

## [Unreleased]
- Foo

## [1.0.0] - 2016-10-10
- Bar

[UNRELEASED]: https://github.com/nstringham/update-changelog-version/compare/v1.0.0..HEAD
[1.0.0]: https://github.com/nstringham/update-changelog-version/tree/v1.0.0
    `.trim(),
    );

    expect(changelog.trim()).toBe(
      `
# Changelog

## [Unreleased]

## [2.0.0] - ${todayDate}
- Foo

## [1.0.0] - 2016-10-10
- Bar

[unreleased]: https://github.com/nstringham/update-changelog-version/compare/v2.0.0..HEAD
[2.0.0]: https://github.com/nstringham/update-changelog-version/compare/v1.0.0..v2.0.0
[1.0.0]: https://github.com/nstringham/update-changelog-version/tree/v1.0.0
      `.trim(),
    );
  });

  it("removes unnecessary `[]` from unreleased heading to match keepachangelog.com", async () => {
    vi.mocked(readPackageFile).mockResolvedValue({ version: "2.0.0" });

    const changelog = await updateChangelogVersion(
      `
# Changelog

## [Unreleased][]
- Foo

## [1.0.0][] - 2016-10-10
- Bar

[unreleased]: https://github.com/nstringham/update-changelog-version/compare/v1.0.0..HEAD
[1.0.0]: https://github.com/nstringham/update-changelog-version/tree/v1.0.0
    `.trim(),
    );

    expect(changelog.trim()).toBe(
      `
# Changelog

## [Unreleased]

## [2.0.0] - ${todayDate}
- Foo

## [1.0.0][] - 2016-10-10
- Bar

[unreleased]: https://github.com/nstringham/update-changelog-version/compare/v2.0.0..HEAD
[2.0.0]: https://github.com/nstringham/update-changelog-version/compare/v1.0.0..v2.0.0
[1.0.0]: https://github.com/nstringham/update-changelog-version/tree/v1.0.0
      `.trim(),
    );
  });

  it("Fails if the changelog does not contain an Unreleased heading", async () => {
    vi.mocked(readPackageFile).mockResolvedValue({ version: "2.0.0" });

    const changelog = `
# Changelog

## Not Released
- Foo

## [1.0.0] - 2016-10-10
- Bar

[unreleased]: https://github.com/nstringham/update-changelog-version/compare/v1.0.0..HEAD
[1.0.0]: https://github.com/nstringham/update-changelog-version/tree/v1.0.0
    `.trim();

    await expect(updateChangelogVersion(changelog)).rejects.toThrow(
      'Changelog must contain exactly one "## [Unreleased]" heading',
    );
  });

  it("Fails if the changelog has multiple Unreleased headings", async () => {
    vi.mocked(readPackageFile).mockResolvedValue({ version: "2.0.0" });

    const changelog = `
# Changelog

## [Unreleased]
- Foo

## [Unreleased]
- Bar

[unreleased]: https://github.com/nstringham/update-changelog-version/compare/v1.0.0..HEAD
[1.0.0]: https://github.com/nstringham/update-changelog-version/tree/v1.0.0
    `.trim();

    await expect(updateChangelogVersion(changelog)).rejects.toThrow(
      'Changelog must contain exactly one "## [Unreleased]" heading',
    );
  });
});
