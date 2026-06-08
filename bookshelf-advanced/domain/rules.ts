import { BusinessRule } from '@mcp-rune/mcp-rune/domain'

export const COMPLETED_BOOKS_NEED_RATING = new BusinessRule({
  name: 'completed-books-need-rating',
  description: 'A book marked as `completed` must carry a numeric `rating` (1–5).',
  scope: ['book'],
  severity: 'warning',
  tags: ['workflow'],
  evaluate(record) {
    const status = record.status as string | undefined
    if (status !== 'completed') return { passed: true, message: 'N/A' }
    const rating = record.rating
    if (typeof rating !== 'number') {
      return {
        passed: false,
        message: `Completed book "${record.title ?? record.id}" is missing a rating.`,
        suggestion: 'Set `rating` to an integer 1–5.'
      }
    }
    return { passed: true, message: 'OK' }
  }
})

// Extra rule (vs. the canonical bookshelf example) so this advanced demo
// has something distinctive when domain tools run.
export const BOOKS_NEED_ISBN_OR_NOTE = new BusinessRule({
  name: 'books-need-isbn-or-note',
  description: 'Every book must carry either an ISBN or a personal note.',
  scope: ['book'],
  severity: 'warning',
  tags: ['catalog'],
  evaluate(record) {
    const isbn = record.isbn
    const notes = record.notes
    if ((typeof isbn === 'string' && isbn.length > 0) ||
        (typeof notes === 'string' && notes.length > 0)) {
      return { passed: true, message: 'OK' }
    }
    return {
      passed: false,
      message: `Book "${record.title ?? record.id}" has neither an ISBN nor notes.`,
      suggestion: 'Add an ISBN or a personal note.'
    }
  }
})

export const BOOKSHELF_RULES = [COMPLETED_BOOKS_NEED_RATING, BOOKS_NEED_ISBN_OR_NOTE]
