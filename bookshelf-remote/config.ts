import { createInMemoryDataLayer } from '@mcp-rune/mcp-rune/data-layer'
import { createDefaultAppRegistry } from '@mcp-rune/mcp-rune/apps'
import { BasePromptRegistry } from '@mcp-rune/mcp-rune/prompts'
import { createServer } from '@mcp-rune/mcp-rune/server'
import { DATA_TOOL_CLASSES, ToolRegistry } from '@mcp-rune/mcp-rune/tools'
import type { ApiClient } from '@mcp-rune/mcp-rune/core'
import type { StubFixtures } from '@mcp-rune/mcp-rune/data-layer'

import { Book } from './models/book.js'
import { BookPrompt } from './prompts/book-prompt.js'

const MODEL_CLASSES = { book: Book }

const promptRegistry = new BasePromptRegistry()
promptRegistry.register('book', BookPrompt, {
  description: Book.description,
  required: true,
  model: 'book'
})

const fixtures: StubFixtures = {
  book: {
    '1': { id: '1', title: 'Clean Code', author: 'Robert C. Martin', status: 'completed', rating: 5 },
    '2': { id: '2', title: 'The Pragmatic Programmer', author: 'Andrew Hunt and David Thomas', status: 'reading' },
    '3': { id: '3', title: 'Design Patterns', author: 'Erich Gamma et al.', status: 'unread' }
  }
}

let nextId = Object.keys(fixtures.book ?? {}).length
const dataLayer = createInMemoryDataLayer({
  fixtures,
  idGenerator: () => String(++nextId)
})

const stubApiClient = new Proxy({} as ApiClient, {
  get() {
    throw new Error('In-memory DataLayer is active; HTTP ApiClient should not be invoked.')
  }
})

// See bookshelf/config.ts for the canonical tutorial-style walkthrough of
// advanced options, and bookshelf-advanced/ for those options actually wired up.
const toolRegistry = new ToolRegistry({
  toolClasses: DATA_TOOL_CLASSES,
  models: MODEL_CLASSES,
  serverContext: { name: 'Bookshelf Remote' },
  namespace: 'bookshelf',
  promptRegistry,
  createApiClient: () => stubApiClient,
  dataLayer
})

const appRegistry = createDefaultAppRegistry({
  modelClasses: MODEL_CLASSES,
  namespace: 'bookshelf'
})

export const mcpConfig = {
  name: 'bookshelf-remote-mcp',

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
      name: 'bookshelf-remote-mcp',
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
