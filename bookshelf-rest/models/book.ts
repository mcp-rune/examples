import { BaseModel } from '@mcp-rune/mcp-rune/models'
import type { AttributeDefinition } from '@mcp-rune/mcp-rune/models'
import { flatRestConvention } from '../conventions/flat-rest-convention.js'

export class Book extends BaseModel {
  static override description = 'A book in the library'
  static override api = { endpoint: 'books', convention: flatRestConvention }

  static override attributes: Record<string, AttributeDefinition> = {
    title: {
      type: 'string',
      required: true,
      description: 'Book title',
      examples: ['Clean Code', 'Design Patterns', 'The Pragmatic Programmer']
    },
    author: {
      type: 'string',
      required: true,
      description: 'Author name',
      examples: ['Robert C. Martin', 'Kent Beck']
    },
    status: {
      type: 'enum',
      enumValues: ['unread', 'reading', 'completed'],
      default: 'unread',
      description: 'Current reading status'
    },
    rating: {
      type: 'integer',
      description: 'Your rating from 1 to 5',
      validation: { min: 1, max: 5 }
    },
    notes: {
      type: 'text',
      description: 'Personal notes about the book'
    }
  }

  static get attributesConfig(): Record<string, AttributeDefinition> {
    return this.attributes
  }

  override get displayValue(): string {
    return `${this.data.title} by ${this.data.author}`
  }
}
