#!/usr/bin/env node

import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import updateChangelogVersion from "./index.js";
import { getHelpText, parseCliArguments } from "./cli.js";

const options = parseCliArguments(process.argv.slice(2));

if (options.help) {
  console.log(getHelpText());
  process.exit(0);
}

if (options.version) {
  const { default: packageJson } = await import("../package.json", { with: { type: "json" } });
  console.log(packageJson.version);
  process.exit(0);
}

const fileName = resolve(options.fileName ?? "CHANGELOG.md");

const changelog = await readFile(fileName, "utf8");

const updatedChangelog = await updateChangelogVersion(changelog, options);

await writeFile(fileName, updatedChangelog, "utf8");
