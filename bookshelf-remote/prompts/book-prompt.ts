import type { FieldGroup, Section } from '@mcp-rune/mcp-rune/prompts'
import {
  BasePrompt,
  derivePromptSchema,
  PromptContentGenerator
} from '@mcp-rune/mcp-rune/prompts'

import { Book } from '../models/book.js'

export class BookPrompt extends BasePrompt {
  static override strategy = 'hybrid' as const

  static override fieldGroups: Record<string, FieldGroup> = {
    identity: {
      fields: ['title', 'author'],
      context: 'Book Identity',
      required: true,
      description: 'Core information that identifies the book'
    },
    status: {
      fields: ['status', 'rating'],
      context: 'Reading Status',
      required: false,
      description: 'Your reading progress and rating'
    }
  }

  static override sections: Record<string, Section> = {
    identity: {
      title: 'Book Identity',
      description: 'Title and author',
      required: true,
      groups: ['identity']
    },
    status: {
      title: 'Reading Status',
      description: 'Status + rating',
      required: false,
      groups: ['status']
    }
  }

  static {
    const schema = derivePromptSchema(Book, { fieldGroups: this.fieldGroups })
    this.fieldGroups = schema.fieldGroups
    this.fieldDefinitions = schema.fieldDefinitions
  }

  override get promptContent(): string {
    return PromptContentGenerator.for(BookPrompt, 'book')
      .add('# Book Creation Guide\n\nCreate a new book.')
      .standard()
      .toolUsage()
      .attributeReference()
      .build()
  }
}
