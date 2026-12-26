# Update Changelog Version

Add a version & URL to your `CHANGELOG.md`.

## Quick Start

Install using npm or your favorite package manager

```sh
npm install --save-dev update-changelog-version
```

Add this to your `package.json`:

```json
{
  "scripts": {
    "version": "update-changelog-version CHANGELOG.md && git add CHANGELOG.md"
  }
}
```

Now whenever you execute `npm version`, your `CHANGELOG.md` will be given the correct version info and added to the release commit.

## Example Usage

Given the following `./CHANGELOG.md`

```md
# Changelog

## [Unreleased][]

- These aren’t the droids you’re looking for

## [1.0.0][] - 2016-10-11

- Reticulated the splines

[Unreleased]: https://github.com/your/repository/compare/v1.0.0..HEAD
[1.0.0]: https://github.com/your/repository/tree/v1.0.0
```

And `package.json`

```json
{
  "version": "2.0.0",
  "repository": "git+https://github.com/your/repository.git"
}
```

Executing the versioning script

```sh
npx update-changelog-version ./CHANGELOG.md
```

Will return success (`0`) and update `CHANGELOG.md` to:

```md
# Changelog

## [Unreleased][]

## [2.0.0][] - <today's date>

- These aren’t the droids you’re looking for

## [1.0.0][] - 2016-10-11

- Reticulated the splines

[Unreleased]: https://github.com/your/repository/compare/v2.0.0..HEAD
[2.0.0]: https://github.com/your/repository/compare/v1.0.0..v2.0.0
[1.0.0]: https://github.com/your/repository/tree/v1.0.0
```

See the [end-to-end tests](e2e/fixtures) for more usage examples.

## Changelog format

This tool assumes a particular format for your changelog,
keeping in style with https://keepachangelog.com:

```markdown
<some intro text>
## [Unreleased][]
<unreleased notes>
## [<version number>][]
<release notes>
```

Where `<version number>` is the most recently previously released version of your package.

## CLI Usage

```sh
update-changelog-version [filename] [options] # Adds a new version to the specified changelog file with compare URLs
update-changelog-version --version # Displays what version of update-changelog-version is installed
update-changelog-version --help # Displays this help message
```

### Options

#### `--new-version <major.minor.patch>`

- **Description:** The new version to set in the changelog
- **Default:** The "version" field in package.json

#### `--version-prefix <prefix>`

- **Description:** The prefix used for version tags in git
- **Default:** Auto-detected from package manager (typically "v")

#### `--new-tag <prefix><major.minor.patch>`

- **Description:** The name of the git tag for the new version
- **Default:** version-prefix + new-version

#### `--previous-tag <prefix><major.minor.patch>`

- **Description:** The name of the git tag for the version before the new one
- **Default:** The tag from the compare URL for previously unreleased changes

#### `--package-directory <directory>`

- **Description:** The directory containing the package.json file
- **Default:** The current working directory

#### `--package-manager <npm|yarn|pnpm>`

- **Description:** The package manager to use
- **Default:** Auto-detected from package.json or lock files

#### `--repository <url>`

- **Description:** The URL of the public git repository used to view diffs between versions
- **Default:** Auto-detected from the changelog file, package.json, or git

#### `--date <date>`

- **Description:** The date that the new version is released
- **Default:** The current date

#### `--line-ending <lf|crlf>`

- **Description:** The line ending to use in the changelog file
- **Default:** Auto-detected from the changelog file
