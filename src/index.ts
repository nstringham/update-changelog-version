import { resolveOptions, type ResolvedOptions, type UpdateChangelogVersionOptions } from "./options.js";

export type { UpdateChangelogVersionOptions } from "./options.js";
export { type Repository, type BrowserUrl, InvalidChangesUrlError } from "./repository.js";
export type { PackageManager } from "./package-manager.js";

/**
 * Replaces the "Unreleased" heading with a new version heading including the date and adds a new unreleased section.
 * @argument changelog The changelog markdown
 * @argument options The options object
 * @returns The updated changelog markdown
 */
function insertHeading(changelog: string, options: ResolvedOptions): string {
  const { lineEnding, newVersion, date } = options;

  const regex = /^## \[?Unreleased.*$/gm;

  const matches = changelog.matchAll(regex);

  if ([...matches].length !== 1) {
    throw new Error('Changelog must contain exactly one "## [Unreleased][]" section');
  }

  return changelog.replace(regex, () => `## [Unreleased][]${lineEnding}${lineEnding}## [${newVersion}][] - ${date}`);
}

/**
 * Updates the compare URLs of the changelog. Adds a compare url for the new version and updates the Unreleased URL to show changes since the new version.
 * @param changelog The changelog markdown
 * @param options The options object
 * @returns The updated changelog markdown
 */
async function updateCompareUrls(changelog: string, options: ResolvedOptions): Promise<string> {
  const { newVersion, newTag, previousTag, repository, lineEnding } = options;

  const unreleasedUrl = "[unreleased]: " + repository.getChangesUrl(newTag, null);
  const previousUrl = "[" + newVersion + "]: " + repository.getChangesUrl(previousTag, newTag);

  if (changelog.match(/\[unreleased\]:/i)) {
    return changelog.replace(/\[unreleased\]:.*/i, () => unreleasedUrl + lineEnding + previousUrl);
  }

  if (!changelog.endsWith("\n")) {
    changelog += lineEnding;
  }

  return changelog + lineEnding + unreleasedUrl + lineEnding + previousUrl + lineEnding;
}

/**
 * Update the changelog with the new version and remote repository URLs
 * @param changelog The changelog markdown
 * @param options The options object
 * @return the modified changelog markdown
 */
export default async function updateChangelogVersion(
  changelog: string,
  options: UpdateChangelogVersionOptions = {},
): Promise<string> {
  const resolvedOptions = await resolveOptions(changelog, options);

  changelog = insertHeading(changelog, resolvedOptions);

  changelog = await updateCompareUrls(changelog, resolvedOptions);

  return changelog;
}
