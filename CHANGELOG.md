# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.1.0] - 2026-12-26

### Changed

- `update-changelog-version` now throws an error if the new version matches the previous version
- `npm_config_user_agent` is now used to detect what package manager was used to run the version script
- remove `[]` at the end of version heading to match Keep a Changelog
- use lowercase for `[unreleased]` url to match Keep a Changelog

### Fixed

- make unreleased link detection case-insensitive

## [1.0.0] - 2026-12-26

Forked [jesstelford/version-changelog](https://github.com/jesstelford/version-changelog)

### Added

- pnpm support
- yarn berry support
- typescript
- automatic remote repository detection
- CRLF support
- better changelog validation
- CLI options
  - `--help`
  - `--version`
  - `--new-version`
  - `--version-prefix`
  - `--new-tag`
  - `--previous-tag`
  - `--package-directory`
  - `--package-manager`
  - `--repository`
  - `--date`
  - `--line-ending`

### Changed

- use precise comparisons URLs for GitHub and Gitlab

[unreleased]: https://github.com/nstringham/update-changelog-version/compare/v1.1.0..HEAD
[1.1.0]: https://github.com/nstringham/update-changelog-version/compare/v1.0.0..v1.1.0
[1.0.0]: https://github.com/nstringham/update-changelog-version/compare/v0.0.0..v1.0.0
