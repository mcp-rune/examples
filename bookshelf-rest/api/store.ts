export interface BookRecord {
  id: string
  title: string
  author: string
  status?: 'unread' | 'reading' | 'completed'
  rating?: number
  notes?: string
}

const initial: BookRecord[] = [
  { id: '1', title: 'Clean Code', author: 'Robert C. Martin', status: 'completed', rating: 5 },
  { id: '2', title: 'The Pragmatic Programmer', author: 'Andrew Hunt and David Thomas', status: 'reading' },
  { id: '3', title: 'Design Patterns', author: 'Erich Gamma et al.', status: 'unread' }
]

const store = new Map<string, BookRecord>(initial.map((b) => [b.id, b]))
let nextId = initial.length + 1

export function listBooks(): BookRecord[] {
  return [...store.values()]
}

export function getBook(id: string): BookRecord | undefined {
  return store.get(id)
}

export function createBook(attrs: Omit<BookRecord, 'id'>): BookRecord {
  const id = String(nextId++)
  const record: BookRecord = { id, ...attrs }
  store.set(id, record)
  return record
}

export function updateBook(id: string, attrs: Partial<Omit<BookRecord, 'id'>>): BookRecord | undefined {
  const existing = store.get(id)
  if (!existing) return undefined
  const updated = { ...existing, ...attrs, id }
  store.set(id, updated)
  return updated
}

export function deleteBook(id: string): boolean {
  return store.delete(id)
}
