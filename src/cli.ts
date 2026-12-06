import { parseArgs, type ParseArgsOptionsConfig } from "node:util";
import type { UpdateChangelogVersionOptions } from "./options.js";
import { isPackageManager } from "./package-manager.js";

export type CliArguments = UpdateChangelogVersionOptions & { fileName?: string };

const optionsConfig: ParseArgsOptionsConfig = {
  "new-version": { type: "string" },
  "version-prefix": { type: "string" },
  "new-tag": { type: "string" },
  "previous-tag": { type: "string" },
  "package-directory": { type: "string" },
  "package-manager": { type: "string" },
  repository: { type: "string" },
  date: { type: "string" },
  "line-ending": { type: "string" },
};

export function parseCliArguments(argv: string[]): CliArguments {
  const { positionals, values } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: optionsConfig,
  });

  const options: CliArguments = {};

  if (positionals.length === 1) {
    options.fileName = positionals[0];
  }

  if (positionals.length > 1) {
    throw new Error("Too many positional arguments");
  }

  for (const [key, value] of Object.entries(values)) {
    if (typeof value !== "string") {
      throw new Error(`expected a string for ${key}`);
    }

    switch (key) {
      case "new-version":
        options.newVersion = value;
        break;
      case "version-prefix":
        options.versionPrefix = value;
        break;
      case "new-tag":
        options.newTag = value;
        break;
      case "previous-tag":
        options.previousTag = value;
        break;
      case "package-directory":
        options.packageDirectory = value;
        break;
      case "package-manager":
        if (!isPackageManager(value)) {
          throw new Error(`Invalid package manager: ${value}`);
        }
        options.packageManager = value;
        break;
      case "repository":
        options.repository = value;
        break;
      case "date":
        options.date = value;
        break;
      case "line-ending":
        if (value.toLowerCase() === "lf" || value === "\n") {
          options.lineEnding = "\n";
        } else if (value.toLowerCase() === "crlf" || value === "\r\n") {
          options.lineEnding = "\r\n";
        } else {
          throw new Error(`Invalid line ending: ${value}`);
        }
        break;
      default:
        throw new Error(`Unknown option: --${key}`);
    }
  }

  return options;
}
