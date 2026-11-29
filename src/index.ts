#!/usr/bin/env node

import gitRemote from "./git-remote.js";
import { detectPackageManager, getVersionPrefix } from "./package-manager.js";
import { formatDate } from "./format-date.js";
import { Bitbucket, GitHub, GitLab } from "./repository.js";

/**
 * Replaces the "Unreleased" heading with a new version heading including the date.
 * @argument data The changelog markdown
 * @argument versionString The new version
 * @returns The updated changelog markdown
 */
function insertHeading(data: string, versionString: string): string {
  return data.replace(/(## \[Unreleased\].*)/g, "$1\n\n## [" + versionString + "][] - " + formatDate(new Date()));
}

type RepositoryVersionUrls = {
  unreleased: string;
  previous: string;
};

/**
 * Gets the GitHub URLs for the unreleased and previous versions.
 * @param data The changelog markdown
 * @param newVersion The new version
 * @param prefix The version prefix
 * @returns The GitHub URLs for the unreleased and previous versions
 */
function getGithubVersionUrls(data: string, newVersion: string, prefix: string): RepositoryVersionUrls {
  let repository: GitHub | undefined;
  let previousVersion: string | undefined;
  let previousLink: string;

  // Try get previous version and remote from unreleased tag if it exists
  const match = /\[Unreleased\]: (.*)\/compare\/(.*)\.\.\.HEAD/g.exec(data);

  if (match) {
    repository = GitHub.fromUrl(match[1]);
    previousVersion = match[2];
  }

  if (!repository) {
    repository = GitHub.fromUrl(gitRemote(process.cwd()));
  }

  previousLink = "[" + newVersion + "]: " + repository.getChangesUrl(previousVersion ?? null, prefix + newVersion);

  return {
    unreleased: "[Unreleased]: " + repository.getChangesUrl(prefix + newVersion, null),
    previous: previousLink,
  };
}

/**
 * Gets the Bitbucket URLs for the unreleased and previous versions.
 * @param data The changelog markdown
 * @param newVersion The new version
 * @param prefix The version prefix
 * @returns The Bitbucket URLs for the unreleased and previous versions
 */
function getBitbucketVersionUrls(data: string, newVersion: string, prefix: string): RepositoryVersionUrls {
  let repository: Bitbucket | undefined;
  let previousVersion: string | undefined;
  let previousLink: string;

  // Try get previous version and remote from unreleased tag if it exists
  const match = /\[Unreleased\]: (.*)\/branches\/compare\/HEAD%0D(.*)/g.exec(data);

  if (match) {
    repository = Bitbucket.fromUrl(match[1]);
    previousVersion = match[2];
  }

  if (!repository) {
    repository = Bitbucket.fromUrl(gitRemote(process.cwd()));
  }

  previousLink = "[" + newVersion + "]: " + repository.getChangesUrl(previousVersion ?? null, prefix + newVersion);

  return {
    unreleased: "[Unreleased]: " + repository.getChangesUrl(prefix + newVersion, null),
    previous: previousLink,
  };
}

/**
 * Gets the GitLab URLs for the unreleased and previous versions.
 * @param data The changelog markdown
 * @param newVersion The new version
 * @param prefix The version prefix
 * @returns The GitLab URLs for the unreleased and previous versions
 */
function getGitlabVersionUrls(data: string, newVersion: string, prefix: string): RepositoryVersionUrls {
  let repository: GitLab | undefined;
  let previousVersion: string | undefined;
  let previousLink: string;

  // Try get previous version and remote from unreleased tag if it exists
  const match = /\[Unreleased\]: (.*)\/compare\/(.*)...HEAD/g.exec(data);

  if (match) {
    repository = GitLab.fromUrl(match[1]);
    previousVersion = match[2];
  }

  if (!repository) {
    repository = GitLab.fromUrl(gitRemote(process.cwd()));
  }

  previousLink = "[" + newVersion + "]: " + repository.getChangesUrl(previousVersion ?? null, prefix + newVersion);

  return {
    unreleased: "[Unreleased]: " + repository.getChangesUrl(prefix + newVersion, null),
    previous: previousLink,
  };
}

const UriFunctions = {
  github: getGithubVersionUrls,
  bitbucket: getBitbucketVersionUrls,
  gitlab: getGitlabVersionUrls,
} as const;

type Remote = keyof typeof UriFunctions;

/**
 * Updates the urls of the changelog for the given version and remote repository
 * @param data The changelog markdown
 * @param versionString The new version
 * @param remote The remote repository type
 * @returns The updated changelog markdown
 */
async function updateCompareUri(data: string, versionString: string, remote: Remote): Promise<string> {
  const packageManager = await detectPackageManager(process.cwd());
  const prefix = getVersionPrefix(packageManager, process.cwd());
  const uris = UriFunctions[remote](data, versionString, prefix);

  if (data.match(/\[Unreleased\]:/)) {
    return data.replace(/\[Unreleased\]:.*/, uris.unreleased + "\n" + uris.previous);
  }

  return data + "\n\n" + uris.unreleased + "\n" + uris.previous;
}

/**
 * Update the changelog with the new version and remote repository URLs
 * @param data the changelog markdown
 * @param version The version and remote repository type
 * @return the modified changelog markdown
 */
export default async function versionChangelog(
  data: string,
  { version, remote }: { version: string; remote?: Remote },
): Promise<string> {
  // Add the heading for the new version number
  data = insertHeading(data, version);

  // Update the [Unreleased] URI
  // and add the new version URI
  data = await updateCompareUri(data, version, remote ?? "github");

  return data;
}
