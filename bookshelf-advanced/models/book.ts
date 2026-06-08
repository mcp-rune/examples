import { BaseModel } from '@mcp-rune/mcp-rune/models'
import type { AttributeDefinition, AssociationConfig } from '@mcp-rune/mcp-rune/models'
import { jsonApiConvention } from '@mcp-rune/mcp-rune/api-conventions'

export class Book extends BaseModel {
  static override description = 'A book in the library'
  static override api = { endpoint: 'books', convention: jsonApiConvention }

  static override associations: AssociationConfig = {
    belongsTo: {
      author: { target_model: 'author' },
      genre: { target_model: 'genre' }
    }
  }

  static override attributes: Record<string, AttributeDefinition> = {
    title: {
      type: 'string',
      required: true,
      description: 'Book title'
    },
    author: {
      type: 'string',
      description: 'Author name (denormalized; canonical is author_id)'
    },
    // The `format: 'isbn'` discriminator routes this attribute through the
    // custom kind registered in Chapter 4 (`kinds/isbn-kind.ts`). The
    // descriptor half (label, htmlInputType, validate) applies server-side;
    // the optional `render` hint applies inside the iframe.
    isbn: {
      type: 'string',
      format: 'isbn',
      description: 'ISBN-10 or ISBN-13 identifier'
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
