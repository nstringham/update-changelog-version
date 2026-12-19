import { describe, it, expect, vi } from "vitest";
import { cliOptions, getHelpText, parseCliArguments } from "./cli.js";
import { readFile } from "node:fs/promises";

vi.mock("node:util", async () => {
  const originalModule = await vi.importActual("node:util");
  return { ...originalModule, styleText: (style: string | string[], text: string) => text };
});

describe("parseCliArguments", () => {
  it("should parse no arguments", () => {
    expect(parseCliArguments([])).toStrictEqual({});
  });

  it("should parse only the file name", () => {
    expect(parseCliArguments(["CHANGELOG.md"])).toStrictEqual({ fileName: "CHANGELOG.md" });
  });

  it("should parse every named argument", () => {
    expect(
      parseCliArguments([
        "--new-version",
        "2.0.0",
        "--version-prefix",
        "v",
        "--new-tag",
        "v2.0.0",
        "--previous-tag",
        "v1.0.0",
        "--package-directory",
        "/path/to/package",
        "--package-manager",
        "pnpm",
        "--repository",
        "https://github.com/nstringham/google-calendar-event-fetcher",
        "--date",
        "2027-08-09",
        "--line-ending",
        "LF",
      ]),
    ).toStrictEqual({
      newVersion: "2.0.0",
      versionPrefix: "v",
      newTag: "v2.0.0",
      previousTag: "v1.0.0",
      packageDirectory: "/path/to/package",
      packageManager: "pnpm",
      repository: "https://github.com/nstringham/google-calendar-event-fetcher",
      date: "2027-08-09",
      lineEnding: "\n",
    });
  });

  it("should parse full flag names", () => {
    expect(parseCliArguments(["--help", "--version"])).toStrictEqual({
      help: true,
      version: true,
    });
  });

  it("should parse short flag names", () => {
    expect(parseCliArguments(["-h", "-v"])).toStrictEqual({
      help: true,
      version: true,
    });
  });

  it("should parse file name before a named argument", () => {
    expect(parseCliArguments(["CHANGELOG.md", "--new-version", "1.0.0"])).toStrictEqual({
      fileName: "CHANGELOG.md",
      newVersion: "1.0.0",
    });
  });

  it("should parse file name after a named argument", () => {
    expect(parseCliArguments(["--new-version", "1.0.0", "CHANGELOG.md"])).toStrictEqual({
      fileName: "CHANGELOG.md",
      newVersion: "1.0.0",
    });
  });

  it("should reject multiple positional arguments", () => {
    expect(() => parseCliArguments(["CHANGELOG.md", "README.md"])).toThrow();
  });

  it("should reject unknown named arguments", () => {
    expect(() => parseCliArguments(["--unknown", "value"])).toThrow();
  });

  it("should reject named arguments without a value", () => {
    expect(() => parseCliArguments(["--new-version"])).toThrow();
  });

  it("should transform LF and CRLF into \\n and \\n\\r", () => {
    expect(parseCliArguments(["--line-ending", "LF"])).toStrictEqual({
      lineEnding: "\n",
    });
    expect(parseCliArguments(["--line-ending", "lf"])).toStrictEqual({
      lineEnding: "\n",
    });
    expect(parseCliArguments(["--line-ending", "CRLF"])).toStrictEqual({
      lineEnding: "\r\n",
    });
    expect(parseCliArguments(["--line-ending", "crlf"])).toStrictEqual({
      lineEnding: "\r\n",
    });
  });

  it("should reject invalid line endings", () => {
    expect(() => parseCliArguments(["--line-ending", "CR"])).toThrow();
  });

  it("should reject invalid package managers", () => {
    expect(() => parseCliArguments(["--package-manager", "pip"])).toThrow();
  });
});

describe("getHelpText", () => {
  it("should contain example usage", () => {
    const helpText = getHelpText();

    expect(helpText).toContain("update-changelog-version [filename] [options]");
  });

  it("should not have any lines longer than 80 characters", () => {
    const helpText = getHelpText();

    for (const line of helpText.split("\n")) {
      expect(line.length).toBeLessThanOrEqual(80);
    }
  });

  it("should document every command and option", () => {
    const helpText = getHelpText();

    for (const { name } of cliOptions) {
      expect(helpText).toContain(`--${name}`);
    }
  });
});

describe("README.md", () => {
  it("should document CLI usage", async () => {
    const readme = await readFile("README.md", "utf8");
    const usage = readme.substring(readme.indexOf("## CLI Usage"));
    expect(usage.replaceAll("\r\n", "\n")).toBe(getHelpMarkdown());
  });
});

function getHelpMarkdown(): string {
  const commands = cliOptions.filter((option) => option.type === "command");
  const options = cliOptions.filter((option) => option.type === "option");

  return (
    "## CLI Usage\n" +
    "\n" +
    "```sh\n" +
    "update-changelog-version [filename] [options] # Adds a new version to the specified changelog file with compare URLs\n" +
    commands.map(({ name, description }) => `update-changelog-version --${name} # ${description}\n`).join("") +
    "```\n" +
    "\n" +
    "### Options\n" +
    "\n" +
    options
      .map(
        ({ name, placeholder, description, defaultDescription }) =>
          `#### \`--${name} ${placeholder}\`\n\n- **Description:** ${description}\n- **Default:** ${defaultDescription}\n`,
      )
      .join("\n")
  );
}
