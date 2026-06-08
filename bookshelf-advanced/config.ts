// =============================================================================
// bookshelf-advanced/config.ts — same seven-chapter walkthrough as
// `bookshelf/config.ts`, but with the advanced knobs actually wired up.
//
//   Chapter 1 · Models       → MODEL_CLASSES (book has an `isbn` attribute)
//   Chapter 2 · Prompts      → promptRegistry + custom PromptContentBuilder
//   Chapter 3 · Tools        → buildToolRegistry() w/ summaryRenderer,
//                              interceptors, defaultConvention
//   Chapter 4 · Apps         → buildAppRegistry() w/ formClasses, kinds,
//                              themeOverrides, exclude
//   Chapter 5 · Data Layer   → buildDataLayer() (in-memory; same shape)
//   Chapter 6 · Model Layer  → buildApiClientFactory() (stub)
//   Chapter 7 · Server wiring → exported mcpConfig
// =============================================================================

import { createInMemoryDataLayer } from '@mcp-rune/mcp-rune/data-layer'
import { createDefaultAppRegistry } from '@mcp-rune/mcp-rune/apps'
import {
  DomainKnowledge,
  DomainRegistry,
  RuleSet,
  WorkflowRegistry
} from '@mcp-rune/mcp-rune/domain'
import { BasePromptRegistry } from '@mcp-rune/mcp-rune/prompts'
import { createServer } from '@mcp-rune/mcp-rune/server'
import {
  DATA_TOOL_CLASSES,
  FORM_STRATEGY_TOOL_CLASSES,
  ToolRegistry
} from '@mcp-rune/mcp-rune/tools'
import type { ApiClient } from '@mcp-rune/mcp-rune/core'
import type { DataLayerFactory, StubFixtures } from '@mcp-rune/mcp-rune/data-layer'

import { BOOKSHELF_CONCEPTS } from './domain/concepts.js'
import { BOOKSHELF_RULES } from './domain/rules.js'
import { Author } from './models/author.js'
import { Book } from './models/book.js'
import { Genre } from './models/genre.js'
import { BookPrompt } from './prompts/book-prompt.js'
import { BookForm } from './forms/book-form.js'
import { customConvention } from './conventions/custom-convention.js'
import { bookSummaryRenderer } from './renderers/book-summary-renderer.js'
import { timingInterceptor } from './interceptors/timing-interceptor.js'
import { isbnKind } from './kinds/isbn-kind.js'

// ─── Chapter 1 · Models ──────────────────────────────────────────────────────
// `Book` carries an additional `isbn` attribute typed `string` with
// `format: 'isbn'` — that discriminator routes the field through the custom
// kind registered in Chapter 4.

const MODEL_CLASSES = { book: Book, author: Author, genre: Genre }

// ─── Chapter 2 · Prompts ─────────────────────────────────────────────────────
// `BookPrompt.promptContent` interleaves hand-authored Markdown blocks with
// `PromptContentBuilder.standard() / .toolUsage() / .attributeReference()`
// — the "bring your own" pattern. See `prompts/book-prompt.ts`.

const promptRegistry = new BasePromptRegistry()
promptRegistry.register('book', BookPrompt, {
  description: Book.description,
  required: true,
  model: 'book'
})

// ─── Chapter 3 · Tools ───────────────────────────────────────────────────────
// Three advanced knobs are active:
//   summaryRenderer    → bookSummaryRenderer (Markdown human / grouped technical)
//   interceptors       → [timingInterceptor] (logs ms-per-tool to stderr)
//   defaultConvention  → customConvention (delegates to jsonApiConvention;
//                        named so the seam is visible in logs)

const domainRegistry = new DomainRegistry({
  knowledge: new DomainKnowledge({ concepts: BOOKSHELF_CONCEPTS }),
  rules: new RuleSet(BOOKSHELF_RULES),
  workflows: new WorkflowRegistry()
})

function buildToolRegistry(deps: {
  dataLayer: DataLayerFactory
  createApiClient: () => ApiClient
}): ToolRegistry {
  return new ToolRegistry({
    toolClasses: { ...DATA_TOOL_CLASSES, ...FORM_STRATEGY_TOOL_CLASSES },
    models: MODEL_CLASSES,
    serverContext: { name: 'Bookshelf Advanced' },
    namespace: 'bookshelf-advanced',
    promptRegistry,
    domainRegistry,
    createApiClient: deps.createApiClient,
    dataLayer: deps.dataLayer,
    summaryRenderer: bookSummaryRenderer,
    interceptors: [timingInterceptor],
    defaultConvention: customConvention
  })
}

// ─── Chapter 4 · Apps ────────────────────────────────────────────────────────
// Four advanced knobs are active:
//   formClasses      → { book: BookForm } — explicit AppFormClass with
//                      grouped fieldsets, demonstrating the opt-out from the
//                      registry's synthesized default form.
//   kinds            → { 'string:isbn': isbnKind } — custom kind for the
//                      `isbn` attribute; descriptor server-side + render
//                      hint inside the iframe.
//   themeOverrides   → CSS variable overrides applied to every app's chrome.
//   exclude          → ['view-selection-app'] — trim one app from the surface.

function buildAppRegistry() {
  return createDefaultAppRegistry({
    modelClasses: MODEL_CLASSES,
    namespace: 'bookshelf-advanced',
    formClasses: { book: BookForm },
    kinds: { 'string:isbn': isbnKind },
    themeOverrides: {
      cssVariables: {
        '--color-accent': '#0a84ff',
        '--color-accent-tint': '#cfe4ff'
      }
    },
    exclude: ['view-selection-app']
  })
}

// ─── Chapter 5 · Data Layer ─────────────────────────────────────────────────
// In-memory, kept identical in shape to `bookshelf/`. Swapping in a real
// `ModelService` + `ApiClient` is documented in `bookshelf-rest/`.

const STARTER_FIXTURES: StubFixtures = {
  book: {
    '1': {
      id: '1',
      title: 'Clean Code',
      author: 'Robert C. Martin',
      isbn: '9780132350884',
      status: 'completed',
      rating: 5
    },
    '2': {
      id: '2',
      title: 'The Pragmatic Programmer',
      author: 'Andrew Hunt and David Thomas',
      isbn: '9780201616224',
      status: 'reading'
    }
  }
}

function buildDataLayer(): DataLayerFactory {
  let nextBookId = Object.keys(STARTER_FIXTURES.book ?? {}).length
  return createInMemoryDataLayer({
    fixtures: STARTER_FIXTURES,
    idGenerator: () => String(++nextBookId)
  })
}

// ─── Chapter 6 · Model Layer ────────────────────────────────────────────────
// `customConvention` (declared in Chapter 3 via `defaultConvention`) is the
// wire-format default for any model that does not declare
// `static api = { convention }`. None of these models do, so all three flow
// through `customConvention` on the way to/from the (stub) ApiClient.

function buildApiClientFactory(): () => ApiClient {
  const stubApiClient = new Proxy({} as ApiClient, {
    get() {
      throw new Error('In-memory DataLayer is active; HTTP ApiClient should not be invoked.')
    }
  })
  return () => stubApiClient
}

// ─── Chapter 7 · Server wiring ──────────────────────────────────────────────

const dataLayer = buildDataLayer()
const createApiClient = buildApiClientFactory()
const toolRegistry = buildToolRegistry({ dataLayer, createApiClient })
const appRegistry = buildAppRegistry()

export const mcpConfig = {
  name: 'bookshelf-advanced-mcp',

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
      name: 'bookshelf-advanced-mcp',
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
