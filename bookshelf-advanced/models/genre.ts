import { BaseModel } from '@mcp-rune/mcp-rune/models'
import type { AttributeDefinition } from '@mcp-rune/mcp-rune/models'

export class Genre extends BaseModel {
  static override description = 'A book genre'
  static override api = { endpoint: 'genres' }

  static override attributes: Record<string, AttributeDefinition> = {
    name: {
      type: 'string',
      required: true,
      description: 'Genre name'
    },
    slug: {
      type: 'string',
      required: true,
      description: 'URL-safe slug'
    }
  }

  static get attributesConfig(): Record<string, AttributeDefinition> {
    return this.attributes
  }

  override get displayValue(): string {
    return String(this.data.name)
  }
}
