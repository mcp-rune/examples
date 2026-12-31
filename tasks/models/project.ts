import { searchConfig } from '@mcp-rune/mcp-rune/api-extensions/search'
import { BaseModel } from '@mcp-rune/mcp-rune/models'
import type { AttributeDefinition } from '@mcp-rune/mcp-rune/models'

export class Project extends BaseModel {
  static override description = 'A project that groups related tasks'
  static override api = { endpoint: 'projects' }

  static override extensions = {
    search: searchConfig({
      query: { endpoint: 'projects', method: 'GET', queryParam: 'name' },
      lookup: { fields: ['name'] }
    })
  }

  static override attributes: Record<string, AttributeDefinition> = {
    name: {
      type: 'string',
      required: true,
      description: 'Project name',
      examples: ['Q3 launch', 'Design system', 'Migration to Postgres']
    },
    description: {
      type: 'text',
      description: 'What this project is about and what success looks like'
    },
    status: {
      type: 'enum',
      enumValues: ['active', 'archived'],
      default: 'active',
      description: 'Active projects appear in the picker; archived projects are hidden but findable'
    }
  }

  static get attributesConfig(): Record<string, AttributeDefinition> {
    return this.attributes
  }

  override get displayValue(): string {
    return String(this.data.name)
  }
}
