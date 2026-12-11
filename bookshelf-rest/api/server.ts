import express from 'express'
import { createBook, deleteBook, getBook, listBooks, updateBook } from './store.js'

function env(name: string): string {
  const value = process.env[name]
  if (!value) throw new Error(`${name} is not set; npm run api reads it from demo.env`)
  return value
}

const PORT = Number(process.env.API_PORT ?? 3001)
const AUTH_SERVER_URL = env('AUTH_SERVER_URL')
const API_AUDIENCE = env('API_AUDIENCE')
const API_CLIENT_ID = env('API_CLIENT_ID')
const API_CLIENT_SECRET = env('API_CLIENT_SECRET')

let introspectionEndpoint: string | undefined

async function getIntrospectionEndpoint(): Promise<string> {
  if (!introspectionEndpoint) {
    const res = await fetch(`${AUTH_SERVER_URL}/.well-known/openid-configuration`)
    if (!res.ok) throw new Error(`Discovery at ${AUTH_SERVER_URL} answered ${res.status}`)
    const metadata = (await res.json()) as { introspection_endpoint: string }
    introspectionEndpoint = metadata.introspection_endpoint
  }
  return introspectionEndpoint
}

async function isIssuedForThisApi(token: string): Promise<boolean> {
  const res = await fetch(await getIntrospectionEndpoint(), {
    method: 'POST',
    headers: {
      Authorization: `Basic ${Buffer.from(`${API_CLIENT_ID}:${API_CLIENT_SECRET}`).toString('base64')}`
    },
    body: new URLSearchParams({ token })
  })
  if (!res.ok) throw new Error(`Introspection answered ${res.status}`)
  const { active, aud } = (await res.json()) as { active: boolean; aud?: string | string[] }
  return active === true && [aud ?? []].flat().includes(API_AUDIENCE)
}

const app = express()
app.use(express.json())

app.use(async (req, res, next) => {
  const token = req.headers.authorization?.match(/^Bearer (.+)$/i)?.[1]
  let issuedForThisApi = false
  if (token) {
    try {
      issuedForThisApi = await isIssuedForThisApi(token)
    } catch {
      res.status(503).set('Retry-After', '30').json({ error: 'temporarily_unavailable' })
      return
    }
  }
  if (!issuedForThisApi) {
    res.status(401).set('WWW-Authenticate', 'Bearer error="invalid_token"').json({ error: 'invalid_token' })
    return
  }
  next()
})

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
