# Bookshelf Remote Example

The [`bookshelf`](../bookshelf) example deployed as a **remote MCP server**:
HTTP transport, static-token auth by default, OAuth2 documented as the
production path. Use this when your MCP client lives in another process,
another machine, or another network.

The same `Book` model and prompts; only the server entry changes from
`StdioServer` to `HttpServer`.

## Quick Start (static token)

```bash
cd bookshelf-remote
npm install
cp .env.example .env
# Edit .env and set HTTP_ACCESS_TOKEN to a long random string

npm start
```

The server listens on `http://localhost:4100/mcp`. Test it from a separate
terminal:

```bash
curl -s http://localhost:4100/.well-known/oauth-protected-resource | jq
# (returns the resource metadata document RFC 9728)

# Inspect tools (replace TOKEN with HTTP_ACCESS_TOKEN from .env)
curl -s http://localhost:4100/mcp \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
```

## Local stdio fallback

For day-to-day development (Inspector, Claude Desktop) where you want the
faster stdio loop, the same config powers a `StdioServer`:

```bash
npm run start:local
# Or:
npx @modelcontextprotocol/inspector -- npx tsx servers/local.ts
```

`servers/local.ts` imports `mcpConfig` from the same `config.ts` — there is
no code duplication between local and remote modes.

## Claude Desktop (remote)

Claude Desktop currently invokes MCP servers via stdio, so for the local
stdio fallback the config block matches `bookshelf`:

```json
{
  "mcpServers": {
    "bookshelf-remote-local": {
      "command": "npx",
      "args": ["tsx", "/abs/path/to/bookshelf-remote/servers/local.ts"]
    }
  }
}
```

Remote (HTTP) Claude Desktop support is in flux; track the
[MCP spec](https://modelcontextprotocol.io) for the current bridge story.
The HTTP server in this template is spec-compliant and can be driven by
any client that speaks the streamable-HTTP transport.

## Upgrading to OAuth2

Static-token mode (the default here) is the simplest viable auth — it
boots without an OAuth provider and works for prototyping. For production,
swap to OAuth2 discovery:

1. **Pick an OAuth provider** — Auth0, Okta, Keycloak, your own
   `openid-client`-based service.
2. **Drop the static token**, **add the OAuth config**:

   ```ts
   import { OAuthService } from '@mcp-rune/mcp-rune/oauth2'

   const oauth = new OAuthService({
     issuer: process.env.OAUTH_ISSUER!,
     clientId: process.env.OAUTH_CLIENT_ID!,
     clientSecret: process.env.OAUTH_CLIENT_SECRET!
   })

   const server = new HttpServer({
     port: PORT,
     baseUrl: BASE_URL,
     oauth,                        // ← replaces accessToken
     mcp: mcpConfig
   })
   ```

3. **Wire `.env`** with `OAUTH_ISSUER`, `OAUTH_CLIENT_ID`,
   `OAUTH_CLIENT_SECRET`. The framework auto-publishes discovery at
   `${baseUrl}/.well-known/oauth-authorization-server`
   (RFC 8414) and `${baseUrl}/.well-known/oauth-protected-resource`
   (RFC 9728).
4. **Restart**. Strict MCP clients (Inspector, Claude Desktop's bridge)
   will discover the OAuth endpoints, do PKCE, and present a bearer
   token on `/mcp` requests.

The framework enforces audience binding (RFC 8707) automatically — the
token issued for `${baseUrl}/mcp` is rejected if it's presented to a
different resource.

## Deployment notes

- **`HTTP_ACCESS_TOKEN`** in static-token mode should be a long random
  string. Rotate by setting a new value and restarting.
- **`BASE_URL`** must be the **public** URL clients reach (not
  `http://localhost`) in production — the framework injects it into the
  RFC 9728 resource metadata document so client-side discovery works.
- **Persistent token storage** matters only for the OAuth path; the
  framework's default `OAuthService` ships an in-memory token store for
  dev. Wire a Postgres/Redis store before production.
- **CORS**: pass `corsOrigins` to `HttpServer` to control which clients
  can connect from a browser context.

## Project structure

```
bookshelf-remote/
├── models/
│   └── book.ts             (same as bookshelf)
├── prompts/
│   └── book-prompt.ts
├── servers/
│   └── local.ts            StdioServer fallback for local dev
├── config.ts               Shared registries + in-memory DataLayer
├── server.ts               HttpServer entry — listens on PORT
├── .env.example
└── tsconfig.json
```

## Going further

- [OAuth2 in mcp-rune](https://mcp-rune.dev/docs/oauth) — discovery, PKCE,
  resource binding, what the framework handles vs. what you wire.
- [HttpServer reference](https://mcp-rune.dev/docs/http-server) — all
  options, extension hooks, middleware injection points.
- [Data layer guide](https://mcp-rune.dev/docs/data-layer) — same swap as
  in [`bookshelf-rest`](../bookshelf-rest) applies here: the in-memory
  adapter can be replaced with an HTTP-backed one without touching the
  transport layer.
