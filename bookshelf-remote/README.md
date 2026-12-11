# Bookshelf Remote Example

The [`bookshelf`](../bookshelf) example deployed as a **remote MCP server**: HTTP transport in token mode, with no client authentication, and OAuth2 documented as the production path. Use this when your MCP client lives in another process, another machine, or another network.

The same `Book` model and prompts; only the server entry changes from `StdioServer` to `HttpServer`.

## Quick Start (token mode)

```bash
cd bookshelf-remote
npm install
cp .env.example .env
# Edit .env and set HTTP_ACCESS_TOKEN; npm start reads .env

npm start
```

The server listens on `http://localhost:4100/mcp`. Test it from a separate terminal:

```bash
curl -s http://localhost:4100/mcp \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"find_records","arguments":{"model":"book","per_page":1}}}'
```

Token mode authenticates no client: `HttpServer` serves every caller that reaches it, and `HTTP_ACCESS_TOKEN` is the token its tools reach the backend with (unused here, since the data is in memory). Keep a token-mode server on a network you trust, and use OAuth2 for anything else.

## Local stdio fallback

For day-to-day development (Inspector, Claude Desktop) where you want the faster stdio loop, the same config powers a `StdioServer`:

```bash
npm run start:local
# Or:
npx @modelcontextprotocol/inspector -- npx tsx servers/local.ts
```

`servers/local.ts` imports `mcpConfig` from the same `config.ts` — there is no code duplication between local and remote modes.

## Claude Desktop (remote)

Claude Desktop currently invokes MCP servers via stdio, so for the local stdio fallback the config block matches `bookshelf`:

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

Remote (HTTP) Claude Desktop support is in flux; track the [MCP spec](https://modelcontextprotocol.io) for the current bridge story. The HTTP server in this template is spec-compliant and can be driven by any client that speaks the streamable-HTTP transport.

## Upgrading to OAuth2

For production, run `HttpServer` in OAuth mode: it becomes an OAuth 2.0 resource server that introspects every client token at your authorization server and accepts it only when its audience is this server, `${BASE_URL}/mcp`.

1. **Pick an authorization server** that serves OpenID Connect Discovery and token introspection — Keycloak, Auth0, Okta. Register this server as a confidential client there.
2. **Replace the token with an `OAuthService`**, and name your backend in its `backend` option:

   ```ts
   import { OAuthService } from '@mcp-rune/mcp-rune/oauth2'

   const oauth = new OAuthService({
     authServerUrl: process.env.AUTH_SERVER_URL!,
     clientId: process.env.MCP_CLIENT_ID!,
     clientSecret: process.env.MCP_CLIENT_SECRET!,
     redirectUri: `${BASE_URL}/oauth/callback`,
     backend: { audience: process.env.API_AUDIENCE! }
   })

   await new HttpServer({ port: PORT, baseUrl: BASE_URL, oauth, mcp: mcpConfig }).start()
   ```

   `authServerUrl` is the authorization server's issuer. `backend` names the API your tools call, by `audience` or by `resource`: the server never passes the client's token on, but exchanges it (RFC 8693) for a token issued for that backend, and `createApiClient` receives that one. `HttpServer` refuses to start in OAuth mode without a backend. Allow this server's client the token-exchange grant at the authorization server; an authorization server without token exchange is served through `HttpServer`'s `backendToken` option instead.
3. **Make the backend accept only its own audience**: it must refuse a token issued for this server.

[`bookshelf-rest`](../bookshelf-rest) runs this end to end: Keycloak from a compose file, the MCP server in OAuth mode with `backend` naming its API, and an API that refuses the client's own token.

The server serves Protected Resource Metadata (RFC 9728) at `${BASE_URL}/.well-known/oauth-protected-resource/mcp`, naming the authorization server's issuer; clients discover, authorize and obtain their tokens at the authorization server itself. The [auth guide](https://github.com/mcp-rune/mcp-rune/blob/master/docs/guides/07-auth-and-transport/oauth2-discovery.md) covers each step.

## Deployment notes

- **`HTTP_ACCESS_TOKEN`** in token mode is the credential the tools reach the backend with, not a client password: it authenticates no caller.
- **`BASE_URL`** must be the **public** URL clients reach (not `http://localhost`) in production — the framework injects it into the RFC 9728 resource metadata document so client-side discovery works.
- **CORS**: pass `corsOrigins` to `HttpServer` to control which clients can connect from a browser context.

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

- [OAuth2 in mcp-rune](https://mcp-rune.dev/docs/oauth) — discovery, PKCE, resource binding, what the framework handles vs. what you wire.
- [HttpServer reference](https://mcp-rune.dev/docs/http-server) — all options, extension hooks, middleware injection points.
- [Data layer guide](https://mcp-rune.dev/docs/data-layer) — same swap as in [`bookshelf-rest`](../bookshelf-rest) applies here: the in-memory adapter can be replaced with an HTTP-backed one without touching the transport layer.
