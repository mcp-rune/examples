# Changelog

All notable changes to the `mcp-rune-examples` repository will be documented in
this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Dependencies

- Bump `@mcp-rune/mcp-rune` from `^0.105.1` to `^0.107.0` across every example (`bookshelf`, `bookshelf-advanced`, `bookshelf-graph`, `bookshelf-remote`, `bookshelf-rest`, `tasks`). Adopts the framework's epic #348 architectural batch (0.106 → 0.107): a typed error taxonomy at the DataLayer seam, record-level semantic search and edge-graph path queries, registry-level search config, and automatic boot validation — alongside several deliberate pre-1.0 BREAKING clean-ups. Every example still typechecks (`npx tsc --noEmit`); the only source change required is the pgvector adapter subpath rename (see Changed).

### Changed

- pgvector adapter import path `@mcp-rune/mcp-rune/runtime/vendor/pgvector` → `@mcp-rune/mcp-rune/runtime/integrations/pgvector` in `bookshelf-graph` (`config.ts`, `scripts/ingest.ts`). Framework ADR 0005 renamed `src/runtime/vendor/` → `integrations/`, because the folder holds integration facades and a first-party pgvector adapter, not vendored source.

## [0.1.0] - 2026-06-09

### Dependencies

- Bump `@mcp-rune/mcp-rune` from `^0.97.0` to `^0.102.2` across every example
  (`bookshelf`, `bookshelf-advanced`, `bookshelf-graph`, `bookshelf-remote`,
  `bookshelf-rest`, `tasks`). 0.98 → 0.102 introduces a `DomainModule`-based
  configuration shape and moves the pgvector backend behind an explicit
  adapter (see Changed).
- Bump `@mcp-rune/mcp-rune` from `^0.94.0` to `^0.97.0` across every example.
  The 0.95 → 0.97 breaking changes (FilterSchema rename, ValidationResult
  split, model-definitions home move, base-tool re-export removals) do not
  touch our example code: every project still typechecks
  (`npx tsc --noEmit`) and boots over its respective transport.

### Added

- `domain/index.ts` barrel in `bookshelf/`, `bookshelf-advanced/`, and
  `bookshelf-graph/` exporting a `DomainModule` (`{ concepts, rules }`) for
  the new `InMemoryDomainAdapter` shape.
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

- `DomainRegistry` construction now takes a single `adapter` option
  (`new DomainRegistry({ adapter: new InMemoryDomainAdapter(bookshelfModule) })`)
  instead of separate `knowledge`/`rules`/`workflows` instances. Touches
  `bookshelf/config.ts`, `bookshelf-advanced/config.ts`, and
  `bookshelf-graph/config.ts`.
- `vectorStorage.initVectorStorage` now requires an explicit adapter:
  `initVectorStorage({ adapter: createPgvectorAdapter({ pool }) })` in
  `bookshelf-graph/config.ts` and `bookshelf-graph/scripts/ingest.ts`. The
  `{ pool }` shorthand no longer exists upstream.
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

[Unreleased]: https://github.com/mcp-rune/examples/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/mcp-rune/examples/compare/05b267c...v0.1.0
