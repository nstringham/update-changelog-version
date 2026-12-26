import { pathToFileURL } from "node:url";

export const GIT_PROTOCOLS = ["git:", "ssh:", "http:", "https:", "file:"] as const;
export type GitProtocol = (typeof GIT_PROTOCOLS)[number];

export function isGitProtocol(protocol: string): protocol is GitProtocol {
  return (GIT_PROTOCOLS as readonly string[]).includes(protocol);
}

export type GitUrl = URL & { protocol: GitProtocol };

export function isGitUrl(url: unknown): url is GitUrl {
  return url instanceof URL && isGitProtocol(url.protocol);
}

export function parseGitUrl(url: string): GitUrl {
  url = normalizeGitPrefix(url);
  url = normalizeScpUrl(url);
  url = normalizeFileUrl(url);
  const gitUrl = new URL(url);
  if (!isGitUrl(gitUrl)) {
    throw new Error(`Invalid Git protocol: ${gitUrl.protocol}`);
  }
  return gitUrl;
}

function normalizeGitPrefix(url: string): string {
  if (/^git\+\w+:\/\//i.test(url)) {
    return url.substring(4);
  }
  return url;
}

function normalizeScpUrl(url: string): string {
  const firstColonIndex = url.indexOf(":");

  if (firstColonIndex === -1) {
    return url;
  }

  const beforeColon = url.substring(0, firstColonIndex);
  const afterColon = url.substring(firstColonIndex + 1);

  if (afterColon.startsWith("//") || isGitProtocol(beforeColon + ":")) {
    return url;
  }

  if (/^([a-zA-Z0-9._-]+@)?[a-zA-Z0-9._-]+$/.test(beforeColon)) {
    const path = afterColon.startsWith("/") ? afterColon.substring(1) : afterColon;
    return `ssh://${beforeColon}/${path}`;
  }

  return url;
}

function normalizeFileUrl(url: string): string {
  if (url.startsWith("/")) {
    return pathToFileURL(url).href;
  }
  return url;
}
