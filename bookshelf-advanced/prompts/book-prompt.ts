import type { FieldGroup, Section } from '@mcp-rune/mcp-rune/prompts'
import {
  BasePrompt,
  derivePromptSchema,
  PromptContentBuilder
} from '@mcp-rune/mcp-rune/prompts'

import { Book } from '../models/book.js'

/**
 * BookPrompt for the *advanced* example: demonstrates that the form strategy
 * is fully decoupled from how `promptContent` is built. The fluent
 * `PromptContentBuilder` chain below interleaves hand-authored Markdown with
 * the framework's standard sections — the same shape a project could ship as
 * a project-local helper. Returning a fully hand-written template literal
 * would also work; the strategy only reads `promptInstance.promptContent`.
 */
export class BookPrompt extends BasePrompt {
  static override formStrategy = 'hybrid' as const

  static override fieldGroups: Record<string, FieldGroup> = {
    identity: {
      fields: ['title', 'author', 'isbn'],
      context: 'Book Identity',
      required: true,
      description: 'Core information that identifies the book'
    },
    status: {
      fields: ['status', 'rating', 'notes'],
      context: 'Reading Status',
      required: false,
      description: 'Reading progress and impressions'
    }
  }

  static override sections: Record<string, Section> = {
    identity: {
      title: 'Book Identity',
      description: 'Title, author, ISBN.',
      required: true,
      groups: ['identity']
    },
    status: {
      title: 'Reading Status',
      description: 'Reading progress and notes.',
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
    return PromptContentBuilder.for(BookPrompt, 'book')
      .add('# Book Creation Guide (advanced)\n')
      .add(
        'This guide is composed by interleaving hand-authored Markdown with the ' +
        'framework\'s standard documentation sections. The form strategy does not ' +
        'care which technique you use — it only reads the string this getter returns.\n'
      )
      .standard()
      .add(
        '\n## ISBN field\n\n' +
        'The `isbn` attribute is routed through a custom kind registered in ' +
        '`kinds/isbn-kind.ts`. ISBN-10 and ISBN-13 are both accepted; hyphens are ignored.\n'
      )
      .toolUsage()
      .attributeReference()
      .build()
  }
}
