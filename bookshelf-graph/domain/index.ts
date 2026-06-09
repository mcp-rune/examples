import type { DomainModule } from '@mcp-rune/mcp-rune/domain'
import { BOOKSHELF_CONCEPTS } from './concepts.js'
import { BOOKSHELF_RULES } from './rules.js'

export const bookshelfModule: DomainModule = {
  concepts: BOOKSHELF_CONCEPTS,
  rules: BOOKSHELF_RULES
}
