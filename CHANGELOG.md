# Changelog

All notable changes to the `mcp-rune-examples` repository will be documented in
this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Added

- `bookshelf-advanced/` — new example template that wires up the advanced
  `@mcp-rune/mcp-rune` configuration knobs end-to-end: custom
  `FormSummaryRenderer`, `ToolInterceptor` (per-tool timing), `defaultConvention`
  override, explicit `AppFormClass` with grouped fieldsets, custom kind
  (`string:isbn`), `themeOverrides`, and `exclude: ['view-selection-app']`.
- "Bring your own `PromptContentBuilder`" demonstration in
  `bookshelf/prompts/book-prompt.ts` — the form strategy reads only
  `promptInstance.promptContent`, so any string-producing technique works
  (fluent builder, hand-written template, project-local helper).

### Changed

- `bookshelf/config.ts` restructured into a seven-chapter tutorial walkthrough
  (Models → Prompts → Tools → Apps → Data Layer → Model Layer → Server wiring)
  that mirrors the framework's own folder layout. Each chapter declares its
  own builder so dependency-order composition is explicit and adding a new
  advanced option in chapter K is a one-place edit.
- Each chapter carries an adjacent commented "advanced options" block listing
  every public knob in that layer (`summaryRenderer`, `interceptors`,
  `apiExtensions`, `defaultConvention`, `formClasses`, `promptClasses`,
  `kinds`, `themeOverrides`, `exclude`, `searchGroups`, …) with one-line
  explanations.
- `bookshelf-graph/`, `bookshelf-remote/`, `bookshelf-rest/`, `tasks/` configs
  now carry a pointer comment above `new ToolRegistry({...})` directing
  readers to `bookshelf/` (canonical walkthrough) and `bookshelf-advanced/`
  (knobs wired up).

### Fixed

- Models with `associations.belongsTo` now declare
  `api: { endpoint, convention: jsonApiConvention }`. The latest
  `@mcp-rune/mcp-rune` requires a convention to derive association field
  definitions; without it, prompt-schema derivation throws at server boot.
  Affects `bookshelf/models/book.ts`, `bookshelf-graph/models/book.ts`,
  `bookshelf-advanced/models/book.ts`, and `tasks/models/task.ts`.

[Unreleased]: https://github.com/mcp-rune/examples/compare/05b267c...HEAD
