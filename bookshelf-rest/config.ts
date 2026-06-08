import { createDefaultAppRegistry } from '@mcp-rune/mcp-rune/apps'
import { BasePromptRegistry } from '@mcp-rune/mcp-rune/prompts'
import { createServer } from '@mcp-rune/mcp-rune/server'
import { DATA_TOOL_CLASSES, ToolRegistry } from '@mcp-rune/mcp-rune/tools'

import { FetchApiClient } from './api/fetch-client.js'
import { Book } from './models/book.js'
import { BookPrompt } from './prompts/book-prompt.js'

const API_BASE_URL = process.env.BOOKSHELF_API_URL ?? 'http://localhost:3001'

const MODEL_CLASSES = { book: Book }

const promptRegistry = new BasePromptRegistry()
promptRegistry.register('book', BookPrompt, {
  description: Book.description,
  required: true,
  model: 'book'
})

// Real HTTP-backed DataLayer: ToolRegistry's default factory wraps
// `ModelService` around the ApiClient we provide. No `dataLayer` override
// — the framework's default path is what we're demonstrating.
//
// See bookshelf/config.ts for the canonical tutorial-style walkthrough of
// advanced options, and bookshelf-advanced/ for those options actually wired up.
const toolRegistry = new ToolRegistry({
  toolClasses: DATA_TOOL_CLASSES,
  models: MODEL_CLASSES,
  serverContext: { name: 'Bookshelf REST' },
  namespace: 'bookshelf',
  promptRegistry,
  createApiClient: () => new FetchApiClient(API_BASE_URL)
})

const appRegistry = createDefaultAppRegistry({
  modelClasses: MODEL_CLASSES,
  namespace: 'bookshelf'
})

export const mcpConfig = {
  name: 'bookshelf-rest-mcp',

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
      name: 'bookshelf-rest-mcp',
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
