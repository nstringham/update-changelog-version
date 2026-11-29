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

export class GitHub implements Repository {
  readonly owner: string;
  readonly repo: string;

  constructor(owner: string, repo: string) {
    this.owner = owner;
    this.repo = repo;
  }

  static fromUrl(url: string): GitHub {
    const normalizedUrl = url.replace(/\.git\/?(?:#.*)?$/, "");
    const match = normalizedUrl?.match(/github\.com(?::[0-9]+)?(?:\/|:\/?)(?<owner>[^/]+)\/(?<repo>[^/]+)/);
    if (match?.groups?.owner === undefined || match?.groups?.repo === undefined) {
      throw new InvalidRepositoryUrlError(`Invalid GitHub URL: ${url}`);
    }
    return new GitHub(match.groups.owner, match.groups.repo);
  }

  getRepositoryUrl(): BrowserUrl {
    return `https://github.com/${this.owner}/${this.repo}`;
  }

  getChangesUrl(base: string | null, compare: string | null): BrowserUrl {
    compare ??= "HEAD";

    if (base === null) {
      return `https://github.com/${this.owner}/${this.repo}/tree/${compare}`;
    }

    return `https://github.com/${this.owner}/${this.repo}/compare/${base}...${compare}`;
  }

  parseChangesUrl(url: string): { base: string | null; compare: string | null } {
    const baseUrl = this.getRepositoryUrl();
    if (!url.startsWith(baseUrl)) {
      throw new InvalidChangesUrlError(`${url} is not the same repository as ${baseUrl}`);
    }

    const subRepositoryLocation = url.slice(baseUrl.length);

    const treeMatch = subRepositoryLocation.match(/^\/tree\/(?<compare>[^/]+)$/);
    if (treeMatch?.groups?.compare) {
      return {
        base: null,
        compare: treeMatch.groups.compare,
      };
    }

    const compareMatch = subRepositoryLocation.match(/^\/compare\/(?<base>.+)\.\.\.(?<compare>.+)$/);
    if (compareMatch?.groups?.base && compareMatch?.groups?.compare) {
      return {
        base: compareMatch.groups.base,
        compare: compareMatch.groups.compare === "HEAD" ? null : compareMatch.groups.compare,
      };
    }

    throw new InvalidChangesUrlError(`Invalid changes url: ${url}`);
  }
}

export class Bitbucket implements Repository {
  readonly workspace: string;
  readonly repo: string;

  constructor(workspace: string, repo: string) {
    this.workspace = workspace;
    this.repo = repo;
  }

  static fromUrl(url: string): Bitbucket {
    const normalizedUrl = url.replace(/\.git\/?(?:#.*)?$/, "");
    const match = normalizedUrl?.match(/bitbucket\.org(?::[0-9]+)?(?:\/|:\/?)(?<workspace>[^/]+)\/(?<repo>[^/]+)/);
    if (match?.groups?.workspace === undefined || match?.groups?.repo === undefined) {
      throw new InvalidRepositoryUrlError(`Invalid Bitbucket URL: ${url}`);
    }
    return new Bitbucket(match.groups.workspace, match.groups.repo);
  }

  getRepositoryUrl(): BrowserUrl {
    return `https://bitbucket.org/${this.workspace}/${this.repo}`;
  }

  getChangesUrl(base: string | null, compare: string | null): BrowserUrl {
    compare ??= "HEAD";

    if (base === null) {
      return `https://bitbucket.org/${this.workspace}/${this.repo}/commits/tag/${compare}`;
    }

    return `https://bitbucket.org/${this.workspace}/${this.repo}/branches/compare/${compare}%0D${base}`;
  }

  parseChangesUrl(url: string): { base: string | null; compare: string | null } {
    const baseUrl = this.getRepositoryUrl();
    if (!url.startsWith(baseUrl)) {
      throw new InvalidChangesUrlError(`${url} is not the same repository as ${baseUrl}`);
    }

    const subRepositoryLocation = url.slice(baseUrl.length);

    const tagMatch = subRepositoryLocation.match(/^\/commits\/tag\/(?<compare>[^/]+)$/);
    if (tagMatch?.groups?.compare) {
      return {
        base: null,
        compare: tagMatch.groups.compare,
      };
    }

    const compareMatch = subRepositoryLocation.match(/^\/branches\/compare\/(?<compare>.+)%0D(?<base>.+)$/);
    if (compareMatch?.groups?.base && compareMatch?.groups?.compare) {
      return {
        base: compareMatch.groups.base,
        compare: compareMatch.groups.compare === "HEAD" ? null : compareMatch.groups.compare,
      };
    }

    throw new InvalidChangesUrlError(`Invalid changes url: ${url}`);
  }
}

export class GitLab implements Repository {
  readonly namespace: string;
  readonly project: string;

  constructor(group: string, project: string) {
    this.namespace = group;
    this.project = project;
  }

  static fromUrl(url: string): GitLab {
    const normalizedUrl = url.replace(/\.git\/?(?:#.*)?$/, "");
    const match = normalizedUrl?.match(
      /gitlab\.com(?::[0-9]+)?(?:\/|:\/?)(?<namespace>[^/-][^/]*(?:\/[^/-][^/]*)*)\/(?<project>[^/-][^/]*)/,
    );
    if (match?.groups?.namespace === undefined || match?.groups?.project === undefined) {
      throw new InvalidRepositoryUrlError(`Invalid GitLab URL: ${url}`);
    }
    return new GitLab(match.groups.namespace, match.groups.project);
  }

  getRepositoryUrl(): BrowserUrl {
    return `https://gitlab.com/${this.namespace}/${this.project}`;
  }

  getChangesUrl(base: string | null, compare: string | null): BrowserUrl {
    compare ??= "HEAD";

    if (base === null) {
      return `https://gitlab.com/${this.namespace}/${this.project}/-/tree/${compare}`;
    }

    return `https://gitlab.com/${this.namespace}/${this.project}/-/compare/${base}...${compare}`;
  }

  parseChangesUrl(url: string): { base: string | null; compare: string | null } {
    const baseUrl = this.getRepositoryUrl();
    if (!url.startsWith(baseUrl)) {
      throw new InvalidChangesUrlError(`${url} is not the same repository as ${baseUrl}`);
    }

    const subRepositoryLocation = url.slice(baseUrl.length);

    const treeMatch = subRepositoryLocation.match(/^\/-\/tree\/(?<compare>[^/]+)$/);
    if (treeMatch?.groups?.compare) {
      return {
        base: null,
        compare: treeMatch.groups.compare,
      };
    }

    const compareMatch = subRepositoryLocation.match(/^\/-\/compare\/(?<base>.+)\.\.\.(?<compare>.+)$/);
    if (compareMatch?.groups?.base && compareMatch?.groups?.compare) {
      return {
        base: compareMatch.groups.base,
        compare: compareMatch.groups.compare === "HEAD" ? null : compareMatch.groups.compare,
      };
    }

    throw new InvalidChangesUrlError(`Invalid changes url: ${url}`);
  }
}

export interface RepositoryUrlParser {
  /**
   * Builds a repository instance from a repository URL.
   * @returns A repository instance for the given URL if it is valid for the given repository host.
   * @throws {InvalidRepositoryUrlError} If the URL is not valid for the given repository host.
   */
  fromUrl(url: string): Repository;
}

export const repositoryUrlParsers: RepositoryUrlParser[] = [GitHub, Bitbucket, GitLab];

export function parseRepositoryUrl(url: string): Repository {
  for (const parser of repositoryUrlParsers) {
    try {
      return parser.fromUrl(url);
    } catch (error) {
      if (error instanceof InvalidRepositoryUrlError) {
        continue;
      } else {
        throw error;
      }
    }
  }
  throw new InvalidRepositoryUrlError(`Invalid repository URL: ${url}`);
}
