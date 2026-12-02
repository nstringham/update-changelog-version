#!/usr/bin/env node

import { readFile, writeFile } from "node:fs/promises";
import updateChangelogVersion from "./index.js";
import { parseArgs } from "node:util";
import { resolve } from "node:path";
import { readPackageFile } from "./package-metadata.js";

const packageMetadata = await readPackageFile(process.cwd());

const { positionals } = parseArgs({
  args: process.argv.slice(2),
  allowPositionals: true,
  options: {},
});

const fileName = resolve(positionals[0] ?? "CHANGELOG.md");

// Grab the current version of the package.
// When run as part of the `"version"` script
// (for example by `npm release`)
// it will be the _new_ version
const version = packageMetadata.version;

const changelog = await readFile(fileName, "utf8");

const updatedChangelog = await updateChangelogVersion(changelog, { version: version });

await writeFile(fileName, updatedChangelog, "utf8");
