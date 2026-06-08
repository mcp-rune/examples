import type { FieldGroup, Section } from '@mcp-rune/mcp-rune/prompts'
import {
  BasePrompt,
  derivePromptSchema,
  PromptContentBuilder
} from '@mcp-rune/mcp-rune/prompts'

import { Book } from '../models/book.js'

export class BookPrompt extends BasePrompt {
  static override formStrategy = 'hybrid' as const

  static override fieldGroups: Record<string, FieldGroup> = {
    identity: {
      fields: ['title', 'author'],
      context: 'Book Identity',
      required: true,
      description: 'Core information that identifies the book'
    },
    status: {
      fields: ['status', 'rating', 'notes'],
      context: 'Reading Status',
      required: false,
      description: 'Your reading progress and impressions'
    }
  }

  static override sections: Record<string, Section> = {
    identity: {
      title: 'Book Identity',
      description: 'Core book information',
      required: true,
      groups: ['identity'],
      content: {
        intro: 'Every book needs a title and author.',
        notes: ['Title and author are required fields']
      }
    },
    status: {
      title: 'Reading Status',
      description: 'Track your reading progress',
      required: false,
      groups: ['status'],
      content: {
        intro: 'Optionally track your reading status and impressions.',
        notes: ['Rating must be between 1 and 5']
      }
    }
  }

  // Derive field definitions FROM model — model is the single source of truth
  static {
    const schema = derivePromptSchema(Book, { fieldGroups: this.fieldGroups })
    this.fieldGroups = schema.fieldGroups
    this.fieldDefinitions = schema.fieldDefinitions
  }

  override get promptContent(): string {
    return PromptContentBuilder.for(BookPrompt, 'book')
      .add('# Book Creation Guide\n\nCreate a new book in your library.')
      .standard()
      .toolUsage()
      .attributeReference()
      .build()
  }
}
