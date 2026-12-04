import { getOriginRemoteUrl } from "./git-remote.js";
import { detectPackageManager, getVersionPrefix } from "./package-manager.js";
import { formatDate } from "./format-date.js";
import { type Repository, parseRepositoryUrl } from "./repository.js";

/**
 * Replaces the "Unreleased" heading with a new version heading including the date.
 * @argument data The changelog markdown
 * @argument versionString The new version
 * @returns The updated changelog markdown
 */
function insertHeading(data: string, versionString: string): string {
  const lineEnding = data.includes("\r\n") ? "\r\n" : "\n";
  return data.replace(
    /(## \[Unreleased\].*)/g,
    "$1" + lineEnding + lineEnding + "## [" + versionString + "][] - " + formatDate(new Date()),
  );
}

type RepositoryVersionUrls = {
  unreleased: string;
  previous: string;
};

/**
 * Gets the repository URLs for the unreleased and previous versions.
 * @param data The changelog markdown
 * @param newVersion The new version
 * @param prefix The version prefix
 * @returns The repository URLs for the unreleased and previous versions
 */
async function getRepositoryVersionUrls(
  data: string,
  newVersion: string,
  prefix: string,
): Promise<RepositoryVersionUrls> {
  let repository: Repository | undefined;
  let previousVersion: string | null;

  // Try get previous version and remote from unreleased tag if it exists
  const match = data.match(/\[Unreleased\]: (?<url>https:\/\/\S+)/);
  if (match !== null) {
    repository = parseRepositoryUrl(match.groups!.url);
    previousVersion = repository.parseChangesUrl(match.groups!.url).base;
  } else {
    previousVersion = null;
  }

  repository ??= parseRepositoryUrl(await getOriginRemoteUrl(process.cwd()));

  return {
    unreleased: "[Unreleased]: " + repository.getChangesUrl(prefix + newVersion, null),
    previous: "[" + newVersion + "]: " + repository.getChangesUrl(previousVersion, prefix + newVersion),
  };
}

/**
 * Updates the urls of the changelog for the given version and remote repository
 * @param data The changelog markdown
 * @param versionString The new version
 * @returns The updated changelog markdown
 */
async function updateCompareUri(data: string, versionString: string): Promise<string> {
  const packageManager = await detectPackageManager(process.cwd());
  const prefix = await getVersionPrefix(packageManager, process.cwd());
  const uris = await getRepositoryVersionUrls(data, versionString, prefix);

  const lineEnding = data.includes("\r\n") ? "\r\n" : "\n";

  if (data.match(/\[Unreleased\]:/)) {
    return data.replace(/\[Unreleased\]:.*/, uris.unreleased + lineEnding + uris.previous);
  }

  if (!data.endsWith("\n")) {
    data += lineEnding;
  }

  return data + lineEnding + uris.unreleased + lineEnding + uris.previous + lineEnding;
}

/**
 * Update the changelog with the new version and remote repository URLs
 * @param data the changelog markdown
 * @param version The version and remote repository type
 * @return the modified changelog markdown
 */
export default async function updateChangelogVersion(data: string, { version }: { version: string }): Promise<string> {
  // Add the heading for the new version number
  data = insertHeading(data, version);

  // Update the [Unreleased] URI
  // and add the new version URI
  data = await updateCompareUri(data, version);

  return data;
}
