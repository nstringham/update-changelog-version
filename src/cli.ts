import { parseArgs, styleText } from "node:util";
import { isPackageManager } from "./package-manager.js";

type CliOption = {
  type: "option";
  name: string;
  field: string;
  placeholder: string;
  description: string;
  defaultDescription: string;
  transform?: (value: string) => string;
};

type CliCommand = {
  type: "command";
  name: string;
  field: string;
  description: string;
  shorthand: string;
};

export const cliOptions = [
  {
    type: "command",
    name: "version",
    field: "version",
    description: "Displays what version of update-changelog-version is installed",
    shorthand: "v",
  },
  {
    type: "command",
    name: "help",
    field: "help",
    description: "Displays this help message",
    shorthand: "h",
  },
  {
    type: "option",
    name: "new-version",
    field: "newVersion",
    placeholder: "<major.minor.patch>",
    description: "The new version to set in the changelog",
    defaultDescription: 'The "version" field in package.json',
  },
  {
    type: "option",
    name: "version-prefix",
    field: "versionPrefix",
    placeholder: "<prefix>",
    description: "The prefix used for version tags in git",
    defaultDescription: 'Auto-detected from package manager (typically "v")',
  },
  {
    type: "option",
    name: "new-tag",
    field: "newTag",
    placeholder: "<prefix><major.minor.patch>",
    description: "The name of the git tag for the new version",
    defaultDescription: "version-prefix + new-version",
  },
  {
    type: "option",
    name: "previous-tag",
    field: "previousTag",
    placeholder: "<prefix><major.minor.patch>",
    description: "The name of the git tag for the version before the new one",
    defaultDescription: "The tag from the compare URL for previously unreleased changes",
  },
  {
    type: "option",
    name: "package-directory",
    field: "packageDirectory",
    placeholder: "<directory>",
    description: "The directory containing the package.json file",
    defaultDescription: "The current working directory",
  },
  {
    type: "option",
    name: "package-manager",
    field: "packageManager",
    placeholder: "<npm|yarn|pnpm>",
    description: "The package manager to use",
    defaultDescription: "Auto-detected from user agent, package.json, or lock files",
    transform(value) {
      if (!isPackageManager(value)) {
        throw new Error(`Invalid package manager: ${value}`);
      }
      return value;
    },
  },
  {
    type: "option",
    name: "repository",
    field: "repository",
    placeholder: "<url>",
    description: "The URL of the public git repository used to view diffs between versions",
    defaultDescription: "Auto-detected from the changelog file, package.json, or git",
  },
  {
    type: "option",
    name: "date",
    field: "date",
    placeholder: "<date>",
    description: "The date that the new version is released",
    defaultDescription: "The current date",
  },
  {
    type: "option",
    name: "line-ending",
    field: "lineEnding",
    placeholder: "<lf|crlf>",
    description: "The line ending to use in the changelog file",
    defaultDescription: "Auto-detected from the changelog file",
    transform(value) {
      if (value.toLowerCase() === "lf" || value === "\n") {
        return "\n";
      } else if (value.toLowerCase() === "crlf" || value === "\r\n") {
        return "\r\n";
      } else {
        throw new Error(`Invalid line ending: ${value}`);
      }
    },
  },
] as const satisfies (CliOption | CliCommand)[];

export type CliArguments = { fileName?: string } & {
  [Option in (typeof cliOptions)[number] as Option["field"]]?: Option extends CliOption
    ? Option extends { transform: (value: never) => unknown }
      ? ReturnType<Option["transform"]>
      : string
    : Option extends CliCommand
      ? boolean
      : unknown;
};

export function parseCliArguments(argv: string[]): CliArguments {
  const { positionals, values } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: Object.fromEntries(
      cliOptions.map((option) => [
        option.name,
        option.type === "command" ? { type: "boolean", short: option.shorthand } : { type: "string" },
      ]),
    ),
  });

  if (positionals.length > 1) {
    throw new Error("Too many positional arguments");
  }

  const options: CliArguments = Object.fromEntries(
    Object.entries(values).map(([key, value]): [keyof CliArguments, CliArguments[keyof CliArguments]] => {
      const cliOption = cliOptions.find((option) => option.name === key);
      // node:coverage ignore if -- this condition should be unreachable because parseArgs should only return configured options
      if (cliOption === undefined) {
        throw new Error(`Unknown option: --${key}`);
      }

      if (cliOption.type === "command") {
        // node:coverage ignore if -- this condition should be unreachable because parseArgs was configured to return a boolean for commands
        if (typeof value !== "boolean") {
          throw new Error(`expected a boolean for ${key}`);
        }
        return [cliOption.field, value];
      } else {
        // node:coverage ignore if -- this condition should be unreachable because parseArgs was configured to return a string for options
        if (typeof value !== "string") {
          throw new Error(`expected a string for ${key}`);
        }
        return [cliOption.field, "transform" in cliOption ? cliOption.transform(value) : value];
      }
    }),
  );

  if (positionals.length === 1) {
    options.fileName = positionals[0];
  }

  return options;
}

export function getHelpText(): string {
  const commands = cliOptions.filter((option) => option.type === "command");
  const options = cliOptions.filter((option) => option.type === "option");

  return (
    "\n" +
    styleText(["bold", "underline"], "Update Changelog Version\n") +
    "\n" +
    styleText("bold", "Usage:\n") +
    "\n" +
    "  update-changelog-version [filename] [options]\n        Adds a new version to the specified changelog file with compare URLs\n" +
    "\n" +
    commands
      .map(({ name, description }) => `  update-changelog-version --${name}\n        ${description}`)
      .join("\n\n") +
    "\n\n" +
    styleText("bold", "Options:\n") +
    "\n" +
    options
      .map(
        ({ name, placeholder, description, defaultDescription }) =>
          `  --${name} ${styleText("dim", placeholder)}\n        ${description}\n        Default: ${defaultDescription}`,
      )
      .join("\n\n")
  );
}
