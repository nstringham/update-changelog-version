import { GitUrl } from "./git-url.js";

export type BrowserUrl = `https://${string}`;

export interface Repository {
  /**
   * Gets the URL of a website to view the repository
   */
  getRepositoryUrl(): BrowserUrl;

  /**
   * Gets the URL of a webpage comparing two git versions
   * @param base the tag at the start of the changes to display or null to display all changes before the compare
   * @param compare the tag at the end of the changes to display or null to display all changes after the base
   */
  getChangesUrl(base: string | null, compare: string | null): BrowserUrl;

  /**
   * Parses the URL of a webpage comparing two git versions.
   * This is the inverse of {@link getChangesUrl}.
   * @param url the URL of the webpage to parse
   * @returns the base and compare tags, or null for an unspecified tag
   * @throws {InvalidChangesUrlError} if the URL is not a valid changes URL for this repository
   */
  parseChangesUrl(url: string): { base: string | null; compare: string | null };
}

export class InvalidChangesUrlError extends Error {}

export class InvalidRepositoryUrlError extends Error {}

function normalizeRepositoryUrl(url: string | URL): GitUrl {
  const gitUrl = new GitUrl(url);

  gitUrl.username = "";
  gitUrl.password = "";
  gitUrl.hash = "";
  gitUrl.search = "";

  if (gitUrl.pathname.endsWith("/")) {
    gitUrl.pathname = gitUrl.pathname.slice(0, -1);
  }

  if (gitUrl.pathname.endsWith(".git")) {
    gitUrl.pathname = gitUrl.pathname.slice(0, -4);
  }

  return gitUrl;
}

export class GitHub implements Repository {
  readonly owner: string;
  readonly repo: string;

  constructor(owner: string, repo: string) {
    this.owner = owner;
    this.repo = repo;
  }

  static hostMatches(url: GitUrl): boolean {
    return url.hostname === "github.com" || url.hostname === "ssh.github.com" || url.hostname === "www.github.com";
  }

  static fromUrl(url: GitUrl): GitHub {
    url = normalizeRepositoryUrl(url);
    if (!GitHub.hostMatches(url)) {
      throw new InvalidRepositoryUrlError(`Invalid GitHub URL: ${url.href} Host should be github.com`);
    }
    const match = url.pathname.match(/^\/(?<owner>[^/]+)\/(?<repo>[^/]+)/);
    if (match === null) {
      throw new InvalidRepositoryUrlError(`Invalid GitHub URL: ${url.href}`);
    }
    return new GitHub(match.groups!.owner, match.groups!.repo);
  }

  getRepositoryUrl(): BrowserUrl {
    return `https://github.com/${this.owner}/${this.repo}`;
  }

  getChangesUrl(base: string | null, compare: string | null): BrowserUrl {
    compare ??= "HEAD";

    if (base == null) {
      return `https://github.com/${this.owner}/${this.repo}/tree/${compare}`;
    }

    return `https://github.com/${this.owner}/${this.repo}/compare/${base}..${compare}`;
  }

  parseChangesUrl(url: string): { base: string | null; compare: string | null } {
    const baseUrl = this.getRepositoryUrl();
    if (!url.startsWith(baseUrl)) {
      throw new InvalidChangesUrlError(`${url} is not the same repository as ${baseUrl}`);
    }

    const subRepositoryLocation = url.slice(baseUrl.length);

    if (subRepositoryLocation.length > 1000) {
      throw new InvalidChangesUrlError(`Changes URL must not be longer than 1000 characters`);
    }

    const match =
      subRepositoryLocation.match(/^\/?$/) ??
      subRepositoryLocation.match(/^\/tree\/(?<compare>.+)\/?$/) ??
      subRepositoryLocation.match(/^\/compare\/(?<base>.+?)\.\.\.?(?<compare>.+)$/);

    if (match === null) {
      throw new InvalidChangesUrlError(`Invalid changes url: ${url}`);
    }

    return {
      base: match.groups?.base ?? null,
      compare: match.groups?.compare === "HEAD" ? null : (match.groups?.compare ?? null),
    };
  }
}

export class Bitbucket implements Repository {
  readonly workspace: string;
  readonly repo: string;

  constructor(workspace: string, repo: string) {
    this.workspace = workspace;
    this.repo = repo;
  }

  static hostMatches(url: GitUrl): boolean {
    return (
      url.hostname === "bitbucket.org" ||
      url.hostname === "www.bitbucket.org" ||
      url.hostname === "altssh.bitbucket.org"
    );
  }

  static fromUrl(url: GitUrl): Bitbucket {
    url = normalizeRepositoryUrl(url);
    if (!Bitbucket.hostMatches(url)) {
      throw new InvalidRepositoryUrlError(`Invalid Bitbucket URL: ${url.href} Host should be bitbucket.org`);
    }
    const match = url.pathname.match(/^\/(?<workspace>[^/]+)\/(?<repo>[^/]+)/);
    if (match === null) {
      throw new InvalidRepositoryUrlError(`Invalid Bitbucket URL: ${url.href}`);
    }
    return new Bitbucket(match.groups!.workspace, match.groups!.repo);
  }

  getRepositoryUrl(): BrowserUrl {
    return `https://bitbucket.org/${this.workspace}/${this.repo}`;
  }

  getChangesUrl(base: string | null, compare: string | null): BrowserUrl {
    compare ??= "HEAD";

    if (base == null) {
      return `https://bitbucket.org/${this.workspace}/${this.repo}/src/${compare}`;
    }

    return `https://bitbucket.org/${this.workspace}/${this.repo}/branches/compare/${compare}%0D${base}`;
  }

  parseChangesUrl(url: string): { base: string | null; compare: string | null } {
    const baseUrl = this.getRepositoryUrl();
    if (!url.startsWith(baseUrl)) {
      throw new InvalidChangesUrlError(`${url} is not the same repository as ${baseUrl}`);
    }

    const subRepositoryLocation = url.slice(baseUrl.length);

    if (subRepositoryLocation.length > 1000) {
      throw new InvalidChangesUrlError(`Changes URL must not be longer than 1000 characters`);
    }

    const match =
      subRepositoryLocation.match(/^\/?$/) ??
      subRepositoryLocation.match(/^\/src\/(?<compare>.+)\/?$/) ??
      subRepositoryLocation.match(/^\/branches\/compare\/(?<compare>.+)%0D(?<base>.+)$/);

    if (match == null) {
      throw new InvalidChangesUrlError(`Invalid changes url: ${url}`);
    }

    return {
      base: match.groups?.base ?? null,
      compare: match.groups?.compare === "HEAD" ? null : (match.groups?.compare ?? null),
    };
  }
}

export class GitLab implements Repository {
  readonly namespace: string;
  readonly project: string;

  constructor(group: string, project: string) {
    this.namespace = group;
    this.project = project;
  }

  static hostMatches(url: GitUrl): boolean {
    return url.hostname === "gitlab.com" || url.hostname === "www.gitlab.com" || url.hostname === "altssh.gitlab.com";
  }

  static fromUrl(url: GitUrl): GitLab {
    url = normalizeRepositoryUrl(url);
    if (!GitLab.hostMatches(url)) {
      throw new InvalidRepositoryUrlError(`Invalid GitLab URL: ${url.href} Host should be gitlab.com`);
    }
    const match = url.pathname.match(/^\/(?<namespace>[^/-][^/]*(?:\/[^/-][^/]*)*)\/(?<project>[^/-][^/]*)/);
    if (match === null) {
      throw new InvalidRepositoryUrlError(`Invalid GitLab URL: ${url.href}`);
    }
    return new GitLab(match.groups!.namespace, match.groups!.project);
  }

  getRepositoryUrl(): BrowserUrl {
    return `https://gitlab.com/${this.namespace}/${this.project}`;
  }

  getChangesUrl(base: string | null, compare: string | null): BrowserUrl {
    compare ??= "HEAD";

    if (base == null) {
      return `https://gitlab.com/${this.namespace}/${this.project}/-/tree/${compare}`;
    }

    return `https://gitlab.com/${this.namespace}/${this.project}/-/compare/${base}..${compare}`;
  }

  parseChangesUrl(url: string): { base: string | null; compare: string | null } {
    const baseUrl = this.getRepositoryUrl();
    if (!url.startsWith(baseUrl)) {
      throw new InvalidChangesUrlError(`${url} is not the same repository as ${baseUrl}`);
    }

    const subRepositoryLocation = url.slice(baseUrl.length);

    if (subRepositoryLocation.length > 1000) {
      throw new InvalidChangesUrlError(`Changes URL must not be longer than 1000 characters`);
    }

    const match =
      subRepositoryLocation.match(/^\/?$/) ??
      subRepositoryLocation.match(/^\/-\/tree\/(?<compare>.+)\/?$/) ??
      subRepositoryLocation.match(/^\/-\/compare\/(?<base>.+?)\.\.\.?(?<compare>.+)$/);

    if (match === null) {
      throw new InvalidChangesUrlError(`Invalid changes url: ${url}`);
    }

    return {
      base: match.groups?.base ?? null,
      compare: match.groups?.compare === "HEAD" ? null : (match.groups?.compare ?? null),
    };
  }
}

export interface RepositoryUrlParser {
  /** The name of the repository host parsed by the parser */
  get name(): string;

  /**
   * Checks if the given url is from a host that this repository parser can parse.
   * @returns `true` if the url is from a host that is supported by this parser.
   */
  hostMatches(url: GitUrl): boolean;

  /**
   * Builds a repository instance from a repository URL.
   * @returns A repository instance for the given URL if it is valid for the given repository host.
   * @throws {InvalidRepositoryUrlError} If the URL is not valid for the given repository host.
   */
  fromUrl(url: GitUrl): Repository;
}

export const repositoryUrlParsers: RepositoryUrlParser[] = [GitHub, Bitbucket, GitLab];

export function parseRepositoryUrl(url: string | URL): Repository {
  let gitUrl: GitUrl;
  if (url instanceof GitUrl) {
    gitUrl = url;
  } else {
    try {
      gitUrl = new GitUrl(url);
    } catch (error) {
      throw new InvalidRepositoryUrlError(`Invalid git URL: "${String(url)}"`, { cause: error });
    }
  }

  for (const parser of repositoryUrlParsers) {
    if (parser.hostMatches(gitUrl)) {
      return parser.fromUrl(gitUrl);
    }
  }

  const supportedHostNames = repositoryUrlParsers.map((parser) => parser.name).join(", ");
  throw new InvalidRepositoryUrlError(
    `Invalid repository URL: "${String(url)}" Supported hosts: ${supportedHostNames}`,
  );
}
