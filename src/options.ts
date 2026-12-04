import { formatDate } from "./format-date.js";
import { getOriginRemoteUrl } from "./git-remote.js";
import { LazyPromise, type MaybePromise } from "./lazy-promise.js";
import { detectPackageManager, getVersionPrefix, type PackageManager } from "./package-manager.js";
import { readPackageFile, type PackageMetadata } from "./package-metadata.js";
import { parseRepositoryUrl, type Repository } from "./repository.js";

/** The options object passed into {@link updateChangelogVersion} */
export type UpdateChangelogVersionOptions = {
  /** The version being released */
  newVersion?: string;

  /** The prefix that is added to the version number to create the git tag */
  versionPrefix?: string;

  /** The git tag of the version being released */
  newTag?: string;

  /** The git tag of the version to compare changes against or null to compare to the initial commit */
  previousTag?: string | null;

  /** The directory containing the package.json file */
  packageDirectory?: string;

  /** The package manager to use for detecting the version prefix */
  packageManager?: PackageManager;

  /** The URL of the repository to use for generating changelog comparison links */
  repositoryUrl?: string;

  /** A {@link Repository} object to use for generating changelog comparison links */
  repository?: Repository;

  /** The current date to use for the new version heading */
  date?: Date | Temporal.PlainDate | string;

  /** The line ending to use for new lines added to the changelog */
  lineEnding?: "\n" | "\r\n";
};

export type ResolvedOptions = {
  newVersion: string;
  newTag: string;
  previousTag: string | null;
  repository: Repository;
  date: string;
  lineEnding: "\n" | "\r\n";
};

/**
 * Fills in missing options with information gathered from various files
 * @param changelog The changelog markdown
 * @param options The partial options object
 * @return The full options object with all required fields populated
 */
export async function resolveOptions(
  changelog: string,
  options: UpdateChangelogVersionOptions,
): Promise<ResolvedOptions> {
  let { previousTag, packageDirectory, date, lineEnding } = options;

  const previouslyUnreleasedUrl = changelog.match(/\[Unreleased\]: (?<url>https:\/\/\S+)/)?.groups!.url;

  packageDirectory ??= process.cwd();

  const packageMetadata = new LazyPromise(() => readPackageFile(packageDirectory));

  const [repository, { newVersion, newTag }] = await Promise.all([
    getRepository(previouslyUnreleasedUrl, { ...options, packageDirectory }, packageMetadata),
    getNewVersionTag({ ...options, packageDirectory }, packageMetadata),
  ]);

  if (previousTag === undefined) {
    if (previouslyUnreleasedUrl !== undefined) {
      previousTag = repository.parseChangesUrl(previouslyUnreleasedUrl).base;
    } else {
      previousTag = null;
    }
  }

  date ??= new Date();
  date = normalizeDate(date);

  lineEnding ??= findLineEnding(changelog);

  return { newVersion, newTag, previousTag, repository, date, lineEnding };
}

async function getRepository(
  previouslyUnreleasedUrl: string | undefined,
  options: UpdateChangelogVersionOptions & { packageDirectory: string },
  packageMetadata: MaybePromise<PackageMetadata>,
): Promise<Repository> {
  if (
    options.repository !== undefined &&
    options.repositoryUrl !== undefined &&
    options.repositoryUrl !== options.repository.getRepositoryUrl()
  ) {
    throw new Error("repository and repositoryUrl must match if they are both specified");
  }
  if (options.repository !== undefined) {
    return options.repository;
  }
  if (options.repositoryUrl !== undefined) {
    return parseRepositoryUrl(options.repositoryUrl);
  }
  if (previouslyUnreleasedUrl !== undefined) {
    return parseRepositoryUrl(previouslyUnreleasedUrl);
  }
  const { repository, homepage } = await packageMetadata;
  if (repository !== undefined) {
    return parseRepositoryUrl(repository);
  }
  if (homepage !== undefined) {
    try {
      return parseRepositoryUrl(homepage);
    } catch {
      // ignore non-git homepages
    }
  }
  return parseRepositoryUrl(await getOriginRemoteUrl(options.packageDirectory));
}

async function getNewVersionTag(
  options: UpdateChangelogVersionOptions & { packageDirectory: string },
  packageMetadata: MaybePromise<PackageMetadata>,
): Promise<Pick<ResolvedOptions, "newVersion" | "newTag">> {
  let { newVersion, versionPrefix, newTag, packageManager, packageDirectory } = options;

  newVersion ??= (await packageMetadata).version;

  if (versionPrefix !== undefined && newTag !== undefined && newTag !== versionPrefix + newVersion) {
    throw new Error("newTag must match versionPrefix + newVersion if newTag and versionPrefix are both specified");
  }

  if (newTag === undefined) {
    if (versionPrefix === undefined) {
      packageManager ??= await detectPackageManager(packageDirectory, await packageMetadata);
      versionPrefix = await getVersionPrefix(packageManager, packageDirectory);
    }
    newTag = versionPrefix + newVersion;
  }

  return { newVersion, newTag };
}

function normalizeDate(date: Date | Temporal.PlainDate | string): string {
  if (typeof date === "string") {
    return date;
  }
  if (date instanceof Date) {
    return formatDate(date);
  }
  return date.toString();
}

function findLineEnding(changelog: string): "\n" | "\r\n" {
  if (changelog.includes("\r\n")) {
    return "\r\n";
  } else {
    return "\n";
  }
}
