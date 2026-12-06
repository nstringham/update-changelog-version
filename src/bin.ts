#!/usr/bin/env node

import { readFile, writeFile } from "node:fs/promises";
import updateChangelogVersion from "./index.js";
import { parseCliArguments } from "./cli.js";
import { resolve } from "node:path";

const options = parseCliArguments(process.argv.slice(2));

const fileName = resolve(options.fileName ?? "CHANGELOG.md");

const changelog = await readFile(fileName, "utf8");

const updatedChangelog = await updateChangelogVersion(changelog, options);

await writeFile(fileName, updatedChangelog, "utf8");
