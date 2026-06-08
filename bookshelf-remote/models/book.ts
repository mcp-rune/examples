import { BaseModel } from '@mcp-rune/mcp-rune/models'
import type { AttributeDefinition } from '@mcp-rune/mcp-rune/models'

export class Book extends BaseModel {
  static override description = 'A book in the library'
  static override api = { endpoint: 'books' }

  static override attributes: Record<string, AttributeDefinition> = {
    title: { type: 'string', required: true, description: 'Book title' },
    author: { type: 'string', required: true, description: 'Author name' },
    status: {
      type: 'enum',
      enumValues: ['unread', 'reading', 'completed'],
      default: 'unread',
      description: 'Reading status'
    },
    rating: {
      type: 'integer',
      description: 'Your rating from 1 to 5',
      validation: { min: 1, max: 5 }
    }
  }

  static get attributesConfig(): Record<string, AttributeDefinition> {
    return this.attributes
  }

  override get displayValue(): string {
    return `${this.data.title} by ${this.data.author}`
  }
}
