# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.1.0] - 2026-12-03

### Added

- Maico WS ventilation unit over local Modbus TCP: ventilation level, operating mode, boost, summer mode, target temperature, temperatures, humidity, airflows, filter days and fault.
- Scene triggers (ventilation level changed, fault detected, filter change due), scene actions (set the level, boost, refresh) and a dashboard widget.
- Descriptions, texts and documentation in English, French, German and Spanish.

### Changed

- The integration only declares the `local` transport.
- SDK `@gladysassistant/integration-sdk` checked: 0.16.1 is already the latest version.

### Removed

- The demonstration devices, the weather example and their manifest entries, tests and documentation of the template.

[Unreleased]: https://github.com/gboulvin/gladys-maico-ventilation/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-maico-ventilation/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-maico-ventilation/releases/tag/v1.1.0
