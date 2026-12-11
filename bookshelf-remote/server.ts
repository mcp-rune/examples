import { HttpServer } from '@mcp-rune/mcp-rune/server'
import { mcpConfig } from './config.js'

const PORT = Number(process.env.PORT ?? 4100)
const BASE_URL = process.env.BASE_URL ?? `http://localhost:${PORT}`
const ACCESS_TOKEN = process.env.HTTP_ACCESS_TOKEN

if (!ACCESS_TOKEN) {
  console.error(
    'HTTP_ACCESS_TOKEN is required. Copy .env.example to .env and set a value, ' +
      'or export HTTP_ACCESS_TOKEN before running.'
  )
  process.exit(1)
}

const server = new HttpServer({
  port: PORT,
  baseUrl: BASE_URL,
  accessToken: ACCESS_TOKEN,
  mcp: mcpConfig,
  isProduction: process.env.NODE_ENV === 'production'
})

await server.start()
console.log(`bookshelf-remote MCP server listening on ${BASE_URL}/mcp`)
