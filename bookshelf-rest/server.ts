import { OAuthService } from '@mcp-rune/mcp-rune/oauth2'
import { HttpServer } from '@mcp-rune/mcp-rune/server'
import { mcpConfig } from './config.js'

function env(name: string): string {
  const value = process.env[name]
  if (!value) throw new Error(`${name} is not set; npm start reads it from demo.env`)
  return value
}

const PORT = Number(process.env.PORT ?? 4100)
const BASE_URL = process.env.BASE_URL ?? `http://localhost:${PORT}`

const oauth = new OAuthService({
  authServerUrl: env('AUTH_SERVER_URL'),
  clientId: env('MCP_CLIENT_ID'),
  clientSecret: env('MCP_CLIENT_SECRET'),
  redirectUri: `${BASE_URL}/oauth/callback`,
  backend: { audience: env('API_AUDIENCE') }
})

await new HttpServer({ port: PORT, baseUrl: BASE_URL, oauth, mcp: mcpConfig }).start()
console.log(`bookshelf-rest MCP server listening on ${BASE_URL}/mcp`)
