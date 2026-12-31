import { searchConfig } from '@mcp-rune/mcp-rune/api-extensions/search'
import { BaseModel } from '@mcp-rune/mcp-rune/models'
import type { AttributeDefinition } from '@mcp-rune/mcp-rune/models'

export class Tag extends BaseModel {
  static override description = 'A label that can be applied to many tasks'
  static override api = { endpoint: 'tags' }

  static override extensions = {
    search: searchConfig({
      query: { endpoint: 'tags', method: 'GET', queryParam: 'name' },
      lookup: { fields: ['name'] }
    })
  }

  static override attributes: Record<string, AttributeDefinition> = {
    name: {
      type: 'string',
      required: true,
      description: 'Short, lowercase label',
      examples: ['urgent', 'frontend', 'blocked', 'review']
    },
    color: {
      type: 'enum',
      enumValues: ['red', 'orange', 'yellow', 'green', 'blue', 'purple', 'gray'],
      default: 'gray',
      description: 'Display color in clients that render tags'
    }
  }

  static get attributesConfig(): Record<string, AttributeDefinition> {
    return this.attributes
  }

  override get displayValue(): string {
    return String(this.data.name)
  }
}
