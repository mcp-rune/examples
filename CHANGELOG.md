# Changelog

All notable changes to the `mcp-rune-examples` repository will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Dependencies

- Bump `@mcp-rune/mcp-rune` from `^0.105.1` to `^0.107.0` across every example (`bookshelf`, `bookshelf-advanced`, `bookshelf-graph`, `bookshelf-remote`, `bookshelf-rest`, `tasks`). Adopts the framework's epic #348 architectural batch (0.106 → 0.107): a typed error taxonomy at the DataLayer seam, record-level semantic search and edge-graph path queries, registry-level search config, and automatic boot validation — alongside several deliberate pre-1.0 BREAKING clean-ups. Every example still typechecks (`npx tsc --noEmit`); the only source change required is the pgvector adapter subpath rename (see Changed).
- Bump `@mcp-rune/mcp-rune` from `^0.107.0` to `^0.108.0` across every example. 0.108.0 serves protocol revisions 2026-07-28 and 2025-11-25 per request on MCP SDK 2.x, with no session. Each `createServer` callback takes the `McpServerRequest` and spreads it into `createServer`, and every entry point awaits `start()`.

### Security

- `bookshelf-rest`'s API introspects every bearer token with its own client and answers `401` unless the token is active and its `aud` names the API; it checked no token before. The MCP server runs over HTTP in OAuth mode with `oauth.backend` naming the API, so tools reach it with a token exchanged for the API's audience, never the client's own; `FetchApiClient` sends that token as `Authorization: Bearer`. `docker-compose.yml` starts Keycloak with the realm import in `keycloak/`, and `demo.env` holds its local-only demo settings. The stdio entry point and `npm run dev` are gone: start the API with `npm run api` and the server with `npm start`.
- `bookshelf-remote`'s README called token mode static-token auth; token mode authenticates no client, and the README says so. Its "Upgrading to OAuth2" section builds `OAuthService` with `authServerUrl` and a `backend`, which `HttpServer` in OAuth mode requires, and points at `bookshelf-rest`.

### Changed

- `bookshelf-rest` no longer sets `namespace` on its `ToolRegistry`, which prefixed every API path with `/bookshelf`, so every data tool answered `404`.
- `bookshelf-remote`'s `npm start` reads `.env`, as its Quick Start says.
- `bookshelf/config.ts` no longer lists `apiUrl`, `createApiClient`, `dataLayer` and `defaultShaper` as app registry options: the apps use the `ToolRegistry`'s data layer.
- pgvector adapter import path `@mcp-rune/mcp-rune/runtime/vendor/pgvector` → `@mcp-rune/mcp-rune/runtime/integrations/pgvector` in `bookshelf-graph` (`config.ts`, `scripts/ingest.ts`). The framework renamed its `vendor` folder to `integrations`, because the folder holds integration facades and a first-party pgvector adapter, not vendored source.

### Fixed

- `tasks`: `Project` and `Tag` declare a `search` lookup (`endpoint`, `fields`, `queryParam`), so the server lists `pick_model_app` and `multi_pick_model_app`, which its README and `prompts/task-prompt.ts` name. `TasksDataLayer`, a subclass of `InMemoryDataLayer` in `config.ts`, keeps the records whose `name` contains the typed text, since the stock adapter ignores every GET parameter but the page. The `ToolRegistry` adds `FORM_STRATEGY_TOOL_CLASSES`, as `bookshelf` does, so `get_prompt_guide`, `validate_form` and `get_form_summary` are listed. The README says the apps are listed only to a client that declares the MCP Apps extension.
- Comments in `bookshelf-advanced/kinds/isbn-kind.ts` and `bookshelf/config.ts` name the framework's public exports instead of paths into its source, and this changelog no longer cites one.

## [0.1.0] - 2026-06-09

### Dependencies

- Bump `@mcp-rune/mcp-rune` from `^0.97.0` to `^0.102.2` across every example (`bookshelf`, `bookshelf-advanced`, `bookshelf-graph`, `bookshelf-remote`, `bookshelf-rest`, `tasks`). 0.98 → 0.102 introduces a `DomainModule`-based configuration shape and moves the pgvector backend behind an explicit adapter (see Changed).
- Bump `@mcp-rune/mcp-rune` from `^0.94.0` to `^0.97.0` across every example. The 0.95 → 0.97 breaking changes (FilterSchema rename, ValidationResult split, model-definitions home move, base-tool re-export removals) do not touch our example code: every project still typechecks (`npx tsc --noEmit`) and boots over its respective transport.

### Added

- `domain/index.ts` barrel in `bookshelf/`, `bookshelf-advanced/`, and `bookshelf-graph/` exporting a `DomainModule` (`{ concepts, rules }`) for the new `InMemoryDomainAdapter` shape.
- `bookshelf-advanced/` — new example template that wires up the advanced `@mcp-rune/mcp-rune` configuration knobs end-to-end: custom `FormSummaryRenderer`, `ToolInterceptor` (per-tool timing), `defaultConvention` override, explicit `AppFormClass` with grouped fieldsets, custom kind (`string:isbn`), `themeOverrides`, and `exclude: ['view-selection-app']`.
- "Bring your own `PromptContentBuilder`" demonstration in `bookshelf/prompts/book-prompt.ts` — the form strategy reads only `promptInstance.promptContent`, so any string-producing technique works (fluent builder, hand-written template, project-local helper).

### Changed

- `DomainRegistry` construction now takes a single `adapter` option (`new DomainRegistry({ adapter: new InMemoryDomainAdapter(bookshelfModule) })`) instead of separate `knowledge`/`rules`/`workflows` instances. Touches `bookshelf/config.ts`, `bookshelf-advanced/config.ts`, and `bookshelf-graph/config.ts`.
- `vectorStorage.initVectorStorage` now requires an explicit adapter: `initVectorStorage({ adapter: createPgvectorAdapter({ pool }) })` in `bookshelf-graph/config.ts` and `bookshelf-graph/scripts/ingest.ts`. The `{ pool }` shorthand no longer exists upstream.
- `bookshelf/config.ts` restructured into a seven-chapter tutorial walkthrough (Models → Prompts → Tools → Apps → Data Layer → Model Layer → Server wiring) that mirrors the framework's own folder layout. Each chapter declares its own builder so dependency-order composition is explicit and adding a new advanced option in chapter K is a one-place edit.
- Each chapter carries an adjacent commented "advanced options" block listing every public knob in that layer (`summaryRenderer`, `interceptors`, `apiExtensions`, `defaultConvention`, `formClasses`, `promptClasses`, `kinds`, `themeOverrides`, `exclude`, `searchGroups`, …) with one-line explanations.
- `bookshelf-graph/`, `bookshelf-remote/`, `bookshelf-rest/`, `tasks/` configs now carry a pointer comment above `new ToolRegistry({...})` directing readers to `bookshelf/` (canonical walkthrough) and `bookshelf-advanced/` (knobs wired up).

### Fixed

- Models with `associations.belongsTo` now declare `api: { endpoint, convention: jsonApiConvention }`. The latest `@mcp-rune/mcp-rune` requires a convention to derive association field definitions; without it, prompt-schema derivation throws at server boot. Affects `bookshelf/models/book.ts`, `bookshelf-graph/models/book.ts`, `bookshelf-advanced/models/book.ts`, and `tasks/models/task.ts`.

[Unreleased]: https://github.com/mcp-rune/examples/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/mcp-rune/examples/compare/05b267c...v0.1.0
