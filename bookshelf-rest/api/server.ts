import express from 'express'
import { createBook, deleteBook, getBook, listBooks, updateBook } from './store.js'

const PORT = Number(process.env.PORT ?? 3001)

const app = express()
app.use(express.json())

app.get('/books', (req, res) => {
  const page = Number(req.query.page ?? 1)
  const perPage = Number(req.query.per_page ?? 50)
  const all = listBooks()
  const start = (page - 1) * perPage
  const data = all.slice(start, start + perPage)
  res.json({ data, total: all.length })
})

app.get('/books/:id', (req, res) => {
  const book = getBook(req.params.id)
  if (!book) {
    res.status(404).json({ error: 'not_found' })
    return
  }
  res.json(book)
})

app.post('/books', (req, res) => {
  const attrs = req.body as Record<string, unknown>
  if (typeof attrs.title !== 'string' || typeof attrs.author !== 'string') {
    res.status(422).json({ error: 'validation_error', message: 'title and author are required' })
    return
  }
  const created = createBook(attrs as Parameters<typeof createBook>[0])
  res.status(201).json(created)
})

app.patch('/books/:id', (req, res) => {
  const updated = updateBook(req.params.id, req.body as Record<string, unknown>)
  if (!updated) {
    res.status(404).json({ error: 'not_found' })
    return
  }
  res.json(updated)
})

app.delete('/books/:id', (req, res) => {
  if (!deleteBook(req.params.id)) {
    res.status(404).json({ error: 'not_found' })
    return
  }
  res.status(204).send()
})

app.listen(PORT, () => {
  console.log(`bookshelf-rest API listening on http://localhost:${PORT}`)
})
