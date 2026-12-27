import { pathToFileURL } from "node:url";

export const GIT_PROTOCOLS = ["git:", "ssh:", "http:", "https:", "file:"] as const;
export type GitProtocol = (typeof GIT_PROTOCOLS)[number];

export function isGitProtocol(protocol: string): protocol is GitProtocol {
  return (GIT_PROTOCOLS as readonly string[]).includes(protocol);
}

export class GitUrl extends URL {
  declare protocol: GitProtocol;

  constructor(url: string | URL) {
    if (!(url instanceof GitUrl)) {
      url = GitUrl.normalize(String(url));
    }
    super(url);
    if (!isGitProtocol(this.protocol)) {
      throw new Error(`Invalid Git protocol: ${this.protocol as string}`);
    }
  }

  static normalize(url: string): string {
    url = normalizeGitPrefix(url);
    url = normalizeScpUrl(url);
    url = normalizeFileUrl(url);
    return url;
  }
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
