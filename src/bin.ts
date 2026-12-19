#!/usr/bin/env node

import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { inspect, styleText } from "node:util";
import updateChangelogVersion from "./index.js";
import { getHelpText, parseCliArguments } from "./cli.js";

// node:coverage ignore next -- This code is tested by the end to end tests
if (import.meta.main) {
  try {
    await main();
  } catch (error) {
    displayError(error);
    process.exit(1);
  }
}

// node:coverage ignore next -- This code is tested by the end to end tests
async function main() {
  const options = parseCliArguments(process.argv.slice(2));

  if (options.help) {
    console.log(getHelpText());
    return;
  }

  if (options.version) {
    const { default: packageJson } = await import("../package.json", { with: { type: "json" } });
    console.log("v" + packageJson.version);
    return;
  }

  const fileName = resolve(options.fileName ?? "CHANGELOG.md");

  const changelog = await readFile(fileName, "utf8");

  const updatedChangelog = await updateChangelogVersion(changelog, options);

  await writeFile(fileName, updatedChangelog, "utf8");
}

export function displayError(error: unknown): void {
  if (!(error instanceof Error)) {
    console.error(styleText("red", "Unknown error: ", { stream: process.stderr }) + inspect(error));
    return;
  }

  console.error(styleText("red", error.message, { stream: process.stderr }));

  if (error.cause != null) {
    console.group();
    displayError(error.cause);
    console.groupEnd();
  }
}
