# Bookshelf REST Example

The [`bookshelf`](../bookshelf) example with the in-memory adapter swapped for a **real HTTP backend** that accepts only tokens issued for it. Same `Book` model, same prompts, same tools. The point is to make two seams concrete: the data layer, where production deployments swap `createInMemoryDataLayer` for `createApiClient`, and the backend token, where the MCP server reaches the API with a token issued for the API, never with the token the MCP client presented.

Three processes run together: Keycloak as the authorization server, a tiny Express API that owns the data, and the MCP server that drives it over HTTP in OAuth mode.

## How a tool call reaches the API

```
MCP client           MCP server (:4100)                Keycloak (:8080)             API (:3001)
    |                       |                                 |                         |
    | POST /mcp             |                                 |                         |
    | Bearer <client token> |                                 |                         |
    | aud: localhost:4100/mcp, mcp-server                     |                         |
    | --------------------> | introspect client token ------> |                         |
    |                       | token exchange (RFC 8693) ----> |                         |
    |                       |   audience=backend-api          |                         |
    |                       | <------ <API token> aud: backend-api                      |
    |                       | GET /books, Bearer <API token> -------------------------> |
    |                       |                                 | <-- introspect -------- |
    |                       |                                 |   active, aud names     |
    |                       |                                 |   backend-api: 200      |
    | <------------------- result ------------------------------------------------------|
```

- The MCP server introspects every client token and accepts it only when its `aud` names the server, `http://localhost:4100/mcp`.
- When a tool reaches the API, the server exchanges the client token at Keycloak for a token whose audience is the API (`oauth.backend` in `server.ts`), and `FetchApiClient` sends that token as `Authorization: Bearer`.
- The API introspects every bearer token with its own client and answers `401` unless the token is active and its `aud` names the API. The client's own token, issued for the MCP server, is refused.

## Quick Start

Requires Docker, `curl` and `jq`.

```bash
cd bookshelf-rest
docker compose up -d
until curl -sf http://localhost:8080/realms/mcp > /dev/null; do sleep 2; done
npm install
npm run api &
npm start
```

`docker compose up -d` starts Keycloak 26.4 with the `mcp` realm imported from `keycloak/mcp-realm.json`:

| Client        | Role                                                                                                                      |
| ------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `live-check`  | A public client standing in for the MCP client: signs in the user `reader` (password `reader`); its tokens name the MCP server in `aud` |
| `mcp-server`  | The MCP server's confidential client: introspects client tokens and may exchange them (standard token exchange) for `backend-api` |
| `backend-api` | The API's confidential client: the audience of the tokens the API accepts, and the client it introspects with                |

The client secrets, the user's password and every value in `demo.env`, which `npm run api` and `npm start` read, are local-only demo credentials for that realm. Never deploy them.

In a second terminal, sign in as `reader` and call a tool that reads the API:

```bash
TOKEN=$(curl -s -d grant_type=password -d client_id=live-check -d username=reader -d password=reader \
  http://localhost:8080/realms/mcp/protocol/openid-connect/token | jq -r .access_token)

curl -s http://localhost:4100/mcp -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' -H 'Accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"find_records","arguments":{"model":"book","per_page":1}}}' \
  | sed -n 's/^data: //p' | jq -c '.result.structuredContent'
# {"model":"book","records":[{"id":"1","title":"Clean Code",...}],"pagination":{...}}
```

The API refuses the client's own token, since it was issued for the MCP server:

```bash
curl -s -o /dev/null -w '%{http_code}\n' http://localhost:3001/books -H "Authorization: Bearer $TOKEN"
# 401
```

Stop the server with Ctrl-C, then `kill %1` (the API) and `docker compose down`.

## Diff vs `bookshelf` — the adapter swap

The MCP-facing code is nearly identical to the in-memory bookshelf. The data-layer change is in `config.ts`:

**`bookshelf/config.ts`** (in-memory):

```ts
const dataLayer = createInMemoryDataLayer({ fixtures, idGenerator })

const toolRegistry = new ToolRegistry({
  toolClasses: DATA_TOOL_CLASSES,
  models: MODEL_CLASSES,
  promptRegistry,
  createApiClient: () => stubApiClient,
  dataLayer
})
```

**`bookshelf-rest/config.ts`** (HTTP):

```ts
const toolRegistry = new ToolRegistry({
  toolClasses: DATA_TOOL_CLASSES,
  models: MODEL_CLASSES,
  promptRegistry,
  createApiClient: (token) => new FetchApiClient(API_BASE_URL, token)
})
```

Drop `dataLayer`, and build a real `FetchApiClient` from the token the framework hands `createApiClient`: `ToolRegistry`'s default factory wraps `ModelService` around it. Every tool, prompt, and app keeps working unchanged.

## The backend token

`server.ts` runs `HttpServer` in OAuth mode and names the API in `OAuthService`'s `backend` option:

```ts
const oauth = new OAuthService({
  authServerUrl: env('AUTH_SERVER_URL'),
  clientId: env('MCP_CLIENT_ID'),
  clientSecret: env('MCP_CLIENT_SECRET'),
  redirectUri: `${BASE_URL}/oauth/callback`,
  backend: { audience: env('API_AUDIENCE') }
})
```

`HttpServer` refuses to start in OAuth mode without a backend, and refuses a backend that names the MCP server itself. An authorization server without token exchange is served through `HttpServer`'s `backendToken` option instead; see [Backend tokens](https://github.com/mcp-rune/mcp-rune/blob/master/docs/guides/07-auth-and-transport/oauth2-discovery.md#backend-tokens) in the auth guide.

The API's check is the middleware at the top of `api/server.ts`: it introspects the bearer token at Keycloak with the API's own client and lets the request through only when the token is active and its `aud` names `API_AUDIENCE`.

## The flat-REST convention

The `api/server.ts` Express app speaks plain JSON, not JSON:API. Models override the convention in their `api` block:

```ts
static override api = { endpoint: 'books', convention: flatRestConvention }
```

`conventions/flat-rest-convention.ts` is a thin `BaseConvention` subclass that accepts list responses shaped `{ data: [...], total: N }` and pulls records through without an envelope. Production deployments would replace it with the convention matching the actual backend (e.g., JSON:API for many Rails APIs).

## What you get

The same nine data tools, all dispatching against the real HTTP backend:

| Tool                 | What it does                                    |
| -------------------- | ----------------------------------------------- |
| `list_models`        | Discover the `book` schema                      |
| `find_records`       | `GET /books` (list) or `GET /books/:id`         |
| `create_model`       | `POST /books`                                   |
| `update_model`       | `PATCH /books/:id`                              |
| `delete_model`       | `DELETE /books/:id`                             |
| `bulk_action_models` | Multiple POST/PATCH/DELETE in sequence          |
| `get_prompt_guide`   | (framework-side, no backend call)               |
| `validate_form`      | (framework-side)                                |
| `get_form_summary`   | (framework-side)                                |

## Project structure

```
bookshelf-rest/
├── api/
│   ├── server.ts          Express app on port 3001; refuses tokens not issued for it
│   ├── store.ts           In-process Map<id, Book> (replace with your DB)
│   └── fetch-client.ts    Implements ApiClient against the Express API, with a bearer token
├── conventions/
│   └── flat-rest-convention.ts   Plain JSON, no envelope
├── keycloak/
│   └── mcp-realm.json     Realm import: the user, the three clients, the audience mappers
├── models/
│   └── book.ts            (same as bookshelf, plus convention override)
├── prompts/
│   └── book-prompt.ts     (verbatim from bookshelf)
├── config.ts              FetchApiClient wired via createApiClient
├── demo.env               Local-only demo settings for the realm
├── docker-compose.yml     Keycloak with the realm import
├── server.ts              HttpServer entry point, OAuth mode, on port 4100
└── tsconfig.json
```

## Going further

- [Data layer guide](https://mcp-rune.dev/docs/data-layer) — the seam this template demonstrates, with patterns for production deployments.
- [API client guide](https://mcp-rune.dev/docs/api-client) — building richer `ApiClient` implementations (auth headers, retry, logging).
- [API conventions](https://mcp-rune.dev/docs/api-config) — when to override the default JSON:API convention, and what `BaseConvention` methods you need to implement for other shapes.
