#!/usr/bin/env node

import { readFile, writeFile } from "node:fs/promises";
import updateChangelogVersion from "./index.js";
import { parseArgs } from "node:util";
import { resolve } from "node:path";

const { positionals } = parseArgs({
  args: process.argv.slice(2),
  allowPositionals: true,
  options: {},
});

const fileName = resolve(positionals[0] ?? "CHANGELOG.md");

const changelog = await readFile(fileName, "utf8");

const updatedChangelog = await updateChangelogVersion(changelog);

await writeFile(fileName, updatedChangelog, "utf8");
