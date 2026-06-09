// =============================================================================
// bookshelf/config.ts — the canonical, tutorial-shaped mcp-rune example.
//
// This file is organized as a walkthrough of the framework's layers, in the
// order a reader would meet them while learning mcp-rune. Each chapter has:
//   (a) the active wiring for this example, and
//   (b) an adjacent commented-out "advanced options" block listing every
//       public knob in that layer.
//
//   Chapter 1 · Models       → MODEL_CLASSES
//   Chapter 2 · Prompts      → promptRegistry
//   Chapter 3 · Tools        → buildToolRegistry()
//   Chapter 4 · Apps         → buildAppRegistry()
//   Chapter 5 · Data Layer   → buildDataLayer() (+ fixtures)
//   Chapter 6 · Model Layer  → buildApiClientFactory()
//   Chapter 7 · Server wiring → exported mcpConfig (consumed by server.ts)
//
// Each chapter declares a builder; Chapter 7 composes them in dependency
// order. Goal: appending option N+1 in chapter K should be one edit in one
// place. See `bookshelf-advanced/` for a sibling example that turns these
// knobs on.
// =============================================================================

import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'

import { createInMemoryDataLayer, loadFixturesFromJson } from '@mcp-rune/mcp-rune/data-layer'
import { createDefaultAppRegistry } from '@mcp-rune/mcp-rune/apps'
import { DomainRegistry, InMemoryDomainAdapter } from '@mcp-rune/mcp-rune/domain'
import { BasePromptRegistry } from '@mcp-rune/mcp-rune/prompts'
import { createServer } from '@mcp-rune/mcp-rune/server'
import {
  DATA_TOOL_CLASSES,
  FORM_STRATEGY_TOOL_CLASSES,
  ToolRegistry
} from '@mcp-rune/mcp-rune/tools'
import type { ApiClient } from '@mcp-rune/mcp-rune/core'
import type { DataLayerFactory, StubFixtures } from '@mcp-rune/mcp-rune/data-layer'

import { bookshelfModule } from './domain/index.js'
import { generateBookFixtures, generateGraphFixtures } from './fixtures/generate-books.js'
import { Author } from './models/author.js'
import { Book } from './models/book.js'
import { Genre } from './models/genre.js'
import { BookPrompt } from './prompts/book-prompt.js'

// ─── Chapter 1 · Models ──────────────────────────────────────────────────────
// What lives here: the model classes (`BaseModel` subclasses) the rest of the
// framework reasons about. Each model declares `attributes`, `associations`,
// `api.endpoint`, and optionally `api.convention`. Adding a new model is two
// edits: import it, append it to MODEL_CLASSES.

const MODEL_CLASSES = { book: Book, author: Author, genre: Genre }

// Advanced model-side knobs (declared on each model class, not here):
//   static api = { endpoint, convention?: BaseConvention }
//   static attributes = { foo: { type, kind?, format?, validation?, prompt_visible?, … } }
//   static associations = { belongsTo: {...}, hasMany: {...} }
//   `prompt_visible: false` keeps an attribute out of the default form
//   synthesis (see Chapter 4 · `formClasses`) and out of `PromptContentBuilder`.

// ─── Chapter 2 · Prompts ─────────────────────────────────────────────────────
// What lives here: the registry of `BasePrompt` subclasses. Each prompt owns
// its `promptContent` getter — the string returned to LLMs by
// `get_prompt_guide`. The form strategy (`stateless` / `hybrid` / `stateful`)
// only reads `promptInstance.promptContent`, so authors are free to compose
// that string however they like: via `PromptContentBuilder.for(...).build()`
// (easiest), via a project-local helper, or as a hand-written template
// literal. See `prompts/book-prompt.ts` for the "bring your own" pattern.

const promptRegistry = new BasePromptRegistry()
promptRegistry.register('book', BookPrompt, {
  description: Book.description,
  required: true,
  model: 'book'
})

// Advanced prompt-side knobs:
//   promptRegistry.register('author', AuthorPrompt, { description, required, model })
//   Per-prompt: static formStrategy = 'stateless' | 'hybrid' | 'stateful'
//   Per-prompt: static fieldGroups, static sections (stateful flow)
//   Per-prompt: get promptContent() — any string works; PromptContentBuilder
//               is decoupled from the form strategy.

// ─── Chapter 3 · Tools ───────────────────────────────────────────────────────
// What lives here: every MCP tool the server exposes. `ToolRegistry` is the
// composition root: bundled tool classes (DATA_TOOL_CLASSES,
// FORM_STRATEGY_TOOL_CLASSES) merge with any custom ones, and the registry
// wires in the prompt registry, the domain registry, the data-layer factory,
// and an `ApiClient` factory for auth-gated tools.

// Domain registry: cross-entity concepts + business rules drive the GraphRAG
// summary strategies (concept-touch, rule-violation). The bookshelf ships
// `reading-pipeline` and `catalogue` concepts plus two rules.
const domainRegistry = new DomainRegistry({
  adapter: new InMemoryDomainAdapter(bookshelfModule)
})

// Advanced domain adapter options:
//   Swap InMemoryDomainAdapter for a remote adapter once a seeding mechanism exists.
//   Multiple modules can be combined: new InMemoryDomainAdapter([moduleA, moduleB])

function buildToolRegistry(deps: {
  dataLayer: DataLayerFactory
  createApiClient: () => ApiClient
}): ToolRegistry {
  return new ToolRegistry({
    toolClasses: { ...DATA_TOOL_CLASSES, ...FORM_STRATEGY_TOOL_CLASSES },
    models: MODEL_CLASSES,
    serverContext: { name: 'Bookshelf' },
    namespace: 'bookshelf',
    promptRegistry,
    domainRegistry,
    createApiClient: deps.createApiClient,
    dataLayer: deps.dataLayer
  })
}

// Advanced ToolRegistry options (see src/mcp/tools/tool-registry.ts):
//   summaryRenderer:    FormSummaryRenderer — swap `get_form_summary` output
//                       (Markdown / JSON / i18n …) without subclassing a
//                       strategy. See `bookshelf-advanced/renderers/`.
//   interceptors:       ToolInterceptor[] — wrap every handler (timing,
//                       metrics, audit). Built-in logging + error-catch run
//                       outside this list. See `bookshelf-advanced/interceptors/`.
//   apiExtensions:      ApiExtensionMap — opt-in extensions contributing tools
//                       and `ModelService` mixin methods. See
//                       `docs/guides/api-extensions.md`.
//   defaultConvention:  BaseConvention — server-wide wire format applied to
//                       any model that does not declare `api.convention`. See
//                       Chapter 6 (the convention is conceptually a model-layer
//                       concern but threaded through this registry).
//   vectorStorageEnabled: boolean — gates tools with
//                       `requiresVectorStorage: true`.
//   logger:             ToolLogger — replace the framework logger.

// ─── Chapter 4 · Apps ────────────────────────────────────────────────────────
// What lives here: the interactive UI widgets (list, detail, form, picker,
// search, multi-pick, view-selection). `createDefaultAppRegistry` wires all of
// them in one call.

function buildAppRegistry() {
  return createDefaultAppRegistry({
    modelClasses: MODEL_CLASSES,
    namespace: 'bookshelf'
  })
}

// Advanced DefaultAppRegistryOptions (see src/mcp/apps/lib/create-default-registry.ts):
//   formClasses:    Record<string, AppFormClass> — explicit per-model
//                   `AppFormClass`. When a model is missing, the registry
//                   synthesizes a default from `ModelClass.attributes`
//                   (skipping `prompt_visible: false`). See
//                   `bookshelf-advanced/forms/book-form.ts`.
//   promptClasses:  Record<string, PromptClass> — per-model PromptClass used
//                   for form defaults.
//   exclude:        DefaultAppName[] — trim the surface (e.g. drop
//                   `view-selection-app` when not needed).
//   themeOverrides: { cssVariables?, css? } — per-deployment theming.
//                   Example: { cssVariables: { '--acc': '#0a84ff' } }
//   kinds:          Record<string, KindExtension> — custom or overridden
//                   kinds, keyed by `"kind"` or `"kind:format"`. See
//                   `bookshelf-advanced/kinds/isbn-kind.ts`.
//   searchGroups:   Record<string, SearchGroup> — AppRegistry-level search
//                   routing.
//   defaultShaper:  SearchRequestShaper — shape outbound search requests.
//   headerIcon:     string — SVG data URI for the app chrome header icon.
//   apiUrl,
//   createApiClient,
//   dataLayer:      same shapes as Chapters 3/5; pass here when the apps
//                   should run against a different backend than the tools.

// ─── Chapter 5 · Data Layer ─────────────────────────────────────────────────
// What lives here: the DataLayer factory. The default `ModelService` adapter
// talks HTTP through the `ApiClient` from Chapter 6; this example swaps in
// `createInMemoryDataLayer` so the quickstart runs without a backend.
//
// The dataset shape is selectable via `BOOKSHELF_DATASET`:
//   unset    → 3 hand-picked seed books (the default 10-minute quickstart).
//   "large"  → 5,000 procedurally-generated books with deliberate signal for
//              each summary strategy. See docs/guides/analysis-quickstart-guide.md.
//   "json"   → the same 5,000-book dataset loaded from
//              fixtures/books.5000.json, demonstrating `loadFixturesFromJson`.
//   "graph"  → 500 books + author + genre collections with proper FKs.

const STARTER_FIXTURES: StubFixtures = {
  book: {
    '1': {
      id: '1',
      title: 'Clean Code',
      author: 'Robert C. Martin',
      status: 'completed',
      rating: 5
    },
    '2': {
      id: '2',
      title: 'The Pragmatic Programmer',
      author: 'Andrew Hunt and David Thomas',
      status: 'reading'
    },
    '3': {
      id: '3',
      title: 'Design Patterns',
      author: 'Erich Gamma et al.',
      status: 'unread'
    }
  }
}

function resolveFixtures(): StubFixtures {
  const mode = (process.env.BOOKSHELF_DATASET ?? '').toLowerCase()
  if (mode === 'large') return generateBookFixtures(5000)
  if (mode === 'graph') return generateGraphFixtures(500)
  if (mode === 'json') {
    const here = dirname(fileURLToPath(import.meta.url))
    return loadFixturesFromJson(resolve(here, 'fixtures/books.5000.json'))
  }
  return STARTER_FIXTURES
}

function buildDataLayer(): DataLayerFactory {
  const fixtures = resolveFixtures()
  // idGenerator starts after the seeded record count so newly-created books
  // don't overwrite pre-seeded ones (default generator starts at 1).
  let nextBookId = Object.keys(fixtures.book ?? {}).length
  return createInMemoryDataLayer({
    fixtures,
    idGenerator: () => String(++nextBookId)
  })
}

// Advanced data-layer options:
//   Swap `createInMemoryDataLayer` for `ModelService` + a real `ApiClient`
//   to talk to a live backend. See docs/guides/data-layer-guide.md
//   ("Swapping the Adapter").
//   `loadFixturesFromJson(path)` is the same shape as `StubFixtures`; useful
//   for committing larger seed datasets to the repo.

// ─── Chapter 6 · Model Layer ────────────────────────────────────────────────
// What lives here: how each model is shaped onto the wire. The `ApiClient`
// factory is invoked per authenticated tool invocation. The
// `defaultConvention` knob (declared on ToolRegistry in Chapter 3) sets the
// fallback wire format for any model that does not declare `api.convention`.

function buildApiClientFactory(): () => ApiClient {
  // The in-memory DataLayer never touches an ApiClient, but ToolRegistry
  // still requires a factory for auth-gated tools. The Proxy surfaces a clear
  // error if anything accidentally tries to make an HTTP call.
  const stubApiClient = new Proxy({} as ApiClient, {
    get() {
      throw new Error('In-memory DataLayer is active; HTTP ApiClient should not be invoked.')
    }
  })
  return () => stubApiClient
}

// Advanced model-layer options:
//   createApiClient: (token) => createApiClient(token, { apiUrl, … })
//     — invoked per auth-gated tool call with the bearer token. See
//     `bookshelf-rest/api/fetch-client.ts` for a real fetch-based example.
//   Per-model `static api = { endpoint, convention: jsonApiConvention }`
//     overrides the server-wide default convention for that model.
//   Conventions ship from `@mcp-rune/mcp-rune/api-conventions`:
//   `defaultConvention`, `jsonApiConvention` — or extend `BaseConvention`.

// ─── Chapter 7 · Server wiring ──────────────────────────────────────────────
// What lives here: dependency-order composition of the chapter builders, plus
// the exported `mcpConfig` consumed by `server.ts` (which instantiates
// `StdioServer`).

const dataLayer = buildDataLayer()
const createApiClient = buildApiClientFactory()
const toolRegistry = buildToolRegistry({ dataLayer, createApiClient })
const appRegistry = buildAppRegistry()

export const mcpConfig = {
  name: 'bookshelf-mcp',

  createServer({
    sessionId,
    transport,
    getAccessToken
  }: {
    sessionId: string
    transport: string
    getAccessToken: () => Promise<string>
  }) {
    return createServer({
      name: 'bookshelf-mcp',
      version: '1.0.0',
      sessionId,
      transport,
      toolRegistry,
      promptRegistry,
      appRegistry,
      getAccessToken
    })
  }
}
