import { InMemoryDataLayer } from '@mcp-rune/mcp-rune/data-layer'
import { createDefaultAppRegistry } from '@mcp-rune/mcp-rune/apps'
import { BasePromptRegistry } from '@mcp-rune/mcp-rune/prompts'
import { createServer, type McpServerRequest } from '@mcp-rune/mcp-rune/server'
import { DATA_TOOL_CLASSES, FORM_STRATEGY_TOOL_CLASSES, ToolRegistry } from '@mcp-rune/mcp-rune/tools'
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
// The pickers send the typed text to the lookup endpoint as the `name`
// parameter, and the stock in-memory adapter drops every GET parameter but
// the page; this keeps the records whose name contains the text, as a backend would.
class TasksDataLayer extends InMemoryDataLayer {
  override async dispatch(
    method: string,
    url: string,
    payload?: Record<string, unknown>,
    params?: Record<string, unknown>
  ): Promise<Record<string, unknown>> {
    const text = typeof params?.name === 'string' ? params.name.toLowerCase() : ''
    if (!text) return super.dispatch(method, url, payload, params)
    const all = await super.dispatch(method, url, payload, { ...params, page: 1, per_page: 10_000 })
    if (!Array.isArray(all.data)) return all
    const hits = (all.data as Record<string, unknown>[]).filter((record) =>
      String(record.name ?? '').toLowerCase().includes(text)
    )
    const perPage = Number(params?.per_page ?? 20)
    return {
      data: hits.slice(0, perPage),
      meta: {
        page: 1,
        per_page: perPage,
        total: hits.length,
        total_pages: Math.max(1, Math.ceil(hits.length / perPage))
      }
    }
  }
}

const store = new TasksDataLayer({
  models: MODEL_CLASSES,
  fixtures,
  idGenerator: (model: string) => String(++counters[model]!)
})
const dataLayer = () => store

const stubApiClient = new Proxy({} as ApiClient, {
  get() {
    throw new Error('In-memory DataLayer is active; HTTP ApiClient should not be invoked.')
  }
})

// See bookshelf/config.ts for the canonical tutorial-style walkthrough of
// advanced options, and bookshelf-advanced/ for those options actually wired up.
const toolRegistry = new ToolRegistry({
  toolClasses: { ...DATA_TOOL_CLASSES, ...FORM_STRATEGY_TOOL_CLASSES },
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

  createServer(request: McpServerRequest) {
    return createServer({
      name: 'tasks-mcp',
      version: '1.0.0',
      ...request,
      toolRegistry,
      promptRegistry,
      appRegistry
    })
  }
}
