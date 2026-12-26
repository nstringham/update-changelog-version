import { parseGitUrl, type GitUrl } from "./git-url.js";
import { runCommand } from "./run-command.js";

/**
 * Gets the URL of the git remote origin
 * @param cwd The directory to discover git remotes in
 * @returns The URL of the git remote origin
 */
export async function getOriginRemoteUrl(cwd: string): Promise<GitUrl> {
  const remoteUrl = await runCommand("git config --get remote.origin.url", cwd);

  if (!remoteUrl) {
    throw new Error(
      "Unable to determine origin URL for adding to changelog - ensure you have initialized a git repository",
    );
  }

  return parseGitUrl(remoteUrl);
}
