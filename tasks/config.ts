import { createInMemoryDataLayer } from '@mcp-rune/mcp-rune/data-layer'
import { createDefaultAppRegistry } from '@mcp-rune/mcp-rune/apps'
import { BasePromptRegistry } from '@mcp-rune/mcp-rune/prompts'
import { createServer } from '@mcp-rune/mcp-rune/server'
import { DATA_TOOL_CLASSES, ToolRegistry } from '@mcp-rune/mcp-rune/tools'
import type { ApiClient } from '@mcp-rune/mcp-rune/core'

import { Project } from './models/project.js'
import { Tag } from './models/tag.js'
import { Task } from './models/task.js'
import { ProjectPrompt } from './prompts/project-prompt.js'
import { TaskPrompt } from './prompts/task-prompt.js'
import { SEED_FIXTURES } from './fixtures/seed.js'

const MODEL_CLASSES = { project: Project, task: Task, tag: Tag }

const promptRegistry = new BasePromptRegistry()
promptRegistry.register('project', ProjectPrompt, {
  description: Project.description,
  required: true,
  model: 'project'
})
promptRegistry.register('task', TaskPrompt, {
  description: Task.description,
  required: true,
  model: 'task'
})

const fixtures = SEED_FIXTURES

const counters: Record<string, number> = {
  project: Object.keys(fixtures.project ?? {}).length,
  task: Object.keys(fixtures.task ?? {}).length,
  tag: Object.keys(fixtures.tag ?? {}).length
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

// See bookshelf/config.ts for the canonical tutorial-style walkthrough of
// advanced options, and bookshelf-advanced/ for those options actually wired up.
const toolRegistry = new ToolRegistry({
  toolClasses: DATA_TOOL_CLASSES,
  models: MODEL_CLASSES,
  serverContext: { name: 'Tasks' },
  namespace: 'tasks',
  promptRegistry,
  createApiClient: () => stubApiClient,
  dataLayer
})

const appRegistry = createDefaultAppRegistry({
  modelClasses: MODEL_CLASSES,
  namespace: 'tasks'
})

export const mcpConfig = {
  name: 'tasks-mcp',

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
      name: 'tasks-mcp',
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
