/**
 * One-shot ingest: walks every Book in the in-memory fixtures and feeds it
 * through `analysis_ingest` so the GraphRAG summary strategies have
 * embeddings + edges to query. Run after `npm run migrate`.
 */

import { Pool } from 'pg'
import { vectorStorage } from '@mcp-rune/mcp-rune/runtime'
import { createPgvectorAdapter } from '@mcp-rune/mcp-rune/runtime/integrations/pgvector'
import { generateGraphFixtures } from '../fixtures/generate-books.js'

const DATABASE_URL =
  process.env.DATABASE_URL ?? 'postgres://bookshelf:bookshelf@localhost:5432/bookshelf'
const GRAPH_SIZE = Number(process.env.BOOKSHELF_GRAPH_SIZE ?? 500)

async function main(): Promise<void> {
  const pool = new Pool({ connectionString: DATABASE_URL })
  vectorStorage.initVectorStorage({ adapter: createPgvectorAdapter({ pool }) })

  const fixtures = generateGraphFixtures(GRAPH_SIZE)
  const books = Object.values(fixtures.book ?? {}) as Record<string, unknown>[]
  console.log(`Ingesting ${books.length} books…`)

  // NOTE: programmatic ingest API surface varies by mcp-rune version.
  // The simplest correct path is to call the `analysis_ingest` tool through
  // the running MCP server (Inspector or Claude Desktop). This script is a
  // placeholder for the planned scripted-ingest API; see the README's
  // "Ingesting via the MCP server" section for the working alternative.
  console.log(
    'Programmatic ingest is not yet wired in this template. ' +
      'Use the MCP Inspector or Claude Desktop to call analysis_ingest against the running server.'
  )

  await pool.end()
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
