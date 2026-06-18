import { Pool } from 'pg'

import { createInMemoryDataLayer } from '@mcp-rune/mcp-rune/data-layer'
import { createDefaultAppRegistry } from '@mcp-rune/mcp-rune/apps'
import { DomainRegistry, InMemoryDomainAdapter } from '@mcp-rune/mcp-rune/domain'
import { BasePromptRegistry } from '@mcp-rune/mcp-rune/prompts'
import { createServer } from '@mcp-rune/mcp-rune/server'
import { vectorStorage } from '@mcp-rune/mcp-rune/runtime'
import { createPgvectorAdapter } from '@mcp-rune/mcp-rune/runtime/vendor/pgvector'
import { assertMigrationsCurrent } from '@mcp-rune/mcp-rune/db/migrations'
import {
  DATA_TOOL_CLASSES,
  FORM_STRATEGY_TOOL_CLASSES,
  ToolRegistry
} from '@mcp-rune/mcp-rune/tools'
import type { ApiClient } from '@mcp-rune/mcp-rune/core'

import { bookshelfModule } from './domain/index.js'
import { generateGraphFixtures } from './fixtures/generate-books.js'
import { Author } from './models/author.js'
import { Book } from './models/book.js'
import { Genre } from './models/genre.js'
import { BookPrompt } from './prompts/book-prompt.js'

const DATABASE_URL = process.env.DATABASE_URL ?? 'postgres://bookshelf:bookshelf@localhost:5432/bookshelf'
const GRAPH_SIZE = Number(process.env.BOOKSHELF_GRAPH_SIZE ?? 500)

const MODEL_CLASSES = { book: Book, author: Author, genre: Genre }

const promptRegistry = new BasePromptRegistry()
promptRegistry.register('book', BookPrompt, {
  description: Book.description,
  required: true,
  model: 'book'
})

// pgvector wiring — backs `analysis_memories` (vectors) and `ingested_records`
// (raw rows). Migrations are applied by `npm run migrate` (see scripts/migrate.ts).
// Fail fast if the database is behind, instead of letting a missing column
// surface as a cryptic SQL error mid-request. This example always provisions
// vector storage, so it requires the `core` and `analysis` migrations.
const pool = new Pool({ connectionString: DATABASE_URL })
await assertMigrationsCurrent(pool, { features: ['core', 'analysis'] })
vectorStorage.initVectorStorage({ adapter: createPgvectorAdapter({ pool }) })

const fixtures = generateGraphFixtures(GRAPH_SIZE)
const counters: Record<string, number> = {
  book: Object.keys(fixtures.book ?? {}).length,
  author: Object.keys(fixtures.author ?? {}).length,
  genre: Object.keys(fixtures.genre ?? {}).length
}
const dataLayer = createInMemoryDataLayer({
  fixtures,
  idGenerator: (model: string) => String(++counters[model]!)
})

const stubApiClient = new Proxy({} as ApiClient, {
  get() {
    throw new Error('In-memory DataLayer is active; HTTP ApiClient should not be invoked.')
  }
})

const domainRegistry = new DomainRegistry({
  adapter: new InMemoryDomainAdapter(bookshelfModule)
})

// See bookshelf/config.ts for the canonical tutorial-style walkthrough of
// advanced options, and bookshelf-advanced/ for those options actually wired up.
const toolRegistry = new ToolRegistry({
  toolClasses: { ...DATA_TOOL_CLASSES, ...FORM_STRATEGY_TOOL_CLASSES },
  models: MODEL_CLASSES,
  serverContext: { name: 'Bookshelf Graph' },
  namespace: 'bookshelf',
  promptRegistry,
  domainRegistry,
  createApiClient: () => stubApiClient,
  dataLayer
})

const appRegistry = createDefaultAppRegistry({
  modelClasses: MODEL_CLASSES,
  namespace: 'bookshelf'
})

export const mcpConfig = {
  name: 'bookshelf-graph-mcp',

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
      name: 'bookshelf-graph-mcp',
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
