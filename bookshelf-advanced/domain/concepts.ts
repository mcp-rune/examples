import { DomainConcept } from '@mcp-rune/mcp-rune/domain'

export const CATALOGUE_CONCEPT = new DomainConcept({
  name: 'catalogue',
  title: 'Book → Author × Genre',
  description: 'A fully cataloged book is connected to both an author and a genre.',
  models: ['book', 'author', 'genre'],
  tags: ['catalog', 'completeness']
})

export const BOOKSHELF_CONCEPTS = [CATALOGUE_CONCEPT]
