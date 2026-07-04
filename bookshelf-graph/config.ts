import { Pool } from 'pg'

import { createInMemoryDataLayer } from '@mcp-rune/mcp-rune/data-layer'
import { createDefaultAppRegistry } from '@mcp-rune/mcp-rune/apps'
import { DomainRegistry, InMemoryDomainAdapter } from '@mcp-rune/mcp-rune/domain'
import { BasePromptRegistry } from '@mcp-rune/mcp-rune/prompts'
import { createServer } from '@mcp-rune/mcp-rune/server'
import { logger, vectorStorage } from '@mcp-rune/mcp-rune/runtime'
import { createPgvectorAdapter } from '@mcp-rune/mcp-rune/runtime/integrations/pgvector'
import { assertMigrationsCurrent } from '@mcp-rune/mcp-rune/db/migrations'
import {
  DATA_TOOL_CLASSES,
  FORM_STRATEGY_TOOL_CLASSES,
  ToolRegistry
} from '@mcp-rune/mcp-rune/tools'
import { frameworkConfigSchema, loadConfig, type ApiClient } from '@mcp-rune/mcp-rune/core'

import { bookshelfModule } from './domain/index.js'
import { generateGraphFixtures } from './fixtures/generate-books.js'
import { Author } from './models/author.js'
import { Book } from './models/book.js'
import { Genre } from './models/genre.js'
import { BookPrompt } from './prompts/book-prompt.js'

// Single declarative config: this example's app vars plus mcp-rune's logging +
// runtime fragment. Spreading frameworkConfigSchema routes LOG_*/NODE_ENV
// through the same loadConfig (validated, masked) and feeds configureLogging,
// instead of the logger reading process.env behind your back.
const config = loadConfig({
  ...frameworkConfigSchema,
  database: {
    url: {
      env: 'DATABASE_URL',
      default: 'postgres://bookshelf:bookshelf@localhost:5432/bookshelf',
      sensitive: true,
      doc: 'PostgreSQL connection string (pgvector)'
    }
  },
  graph: {
    size: {
      env: 'BOOKSHELF_GRAPH_SIZE',
      type: 'integer',
      default: 500,
      doc: 'Number of books in the generated graph dataset'
    }
  }
}) as unknown as {
  logging: {
    level: string
    format?: 'text' | 'json'
    fileFormat?: 'text' | 'json'
    fileEnabled: boolean
  }
  runtime: { environment: string }
  database: { url: string }
  graph: { size: number }
}

logger.configureLogging({
  ...config.logging,
  production: config.runtime.environment === 'production'
})

const DATABASE_URL = config.database.url
const GRAPH_SIZE = config.graph.size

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
