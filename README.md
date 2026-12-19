# Update Changelog Version

Add a version & URL to your `CHANGELOG.md`.

Add this to your `package.json`:

```json
{
  "scripts": {
    "version": "update-changelog-version CHANGELOG.md && git add CHANGELOG.md"
  }
}
```

Now whenever you execute `npm version`, your `CHANGELOG.md` will be given the correct version info and added to the release commit.

## Usage

Given the following `./CHANGELOG.md`

```md
# Changelog

## [Unreleased][]

- These aren’t the droids you’re looking for

## [1.0.0][] - 2016-10-11

- Reticulated the splines
```

And `package.json`

```json
{
  "version": "2.0.0"
}
```

Executing the versioning script

```bash
update-changelog-version ./CHANGELOG.md
```

Will return success (`0`) and update `CHANGELOG.md` to:

```md
# Changelog

## [Unreleased][]

## [2.0.0][] - <today's date>

- These aren’t the droids you’re looking for

## [1.0.0][] - 2016-10-11

- Reticulated the splines

[Unreleased]: <GitHub URL>/compare/v2.0.0..HEAD
[2.0.0]: <GitHub URL>/compare/v1.0.0..v2.0.0
[1.0.0]: <GitHub URL>/tree/v1.0.0
```

See the [end-to-end tests](/e2e/fixtures) for more usage examples.

## Changelog format

This tool assumes a particular format for your changelog,
keeping in style with http://keepachangelog.com:

```markdown
<some intro text>
## [Unreleased][]
<optional unreleased notes>
## [<version number>][]
<required release notes>
```

Where `<version number>` is the more recently previous release of this module.

## CLI Syntax

The cli takes one optional parameter: the relative or absolute path to the changelog filename. If it is omitted, `CHANGELOG.md` in the current working directory will be used.

```
npx update-changelog-version [filename]
```
