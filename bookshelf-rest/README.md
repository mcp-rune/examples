# Bookshelf REST Example

The [`bookshelf`](../bookshelf) example with the in-memory adapter swapped
for a **real HTTP backend**. Same `Book` model, same prompts, same tools —
only `config.ts` and the new `api/` directory change. The point is to
make the adapter seam concrete: production deployments swap
`createInMemoryDataLayer` for `createApiClient`, and nothing else in the
codebase moves.

Two processes ship together: a tiny Express server that owns the data,
and the MCP server that drives it.

## Quick Start

```bash
cd bookshelf-rest
npm install
npm run dev
```

`npm run dev` boots both processes via `concurrently`:

- `api,` (blue) — Express on `http://localhost:3001` with three seeded books
- `mcp,` (magenta) — stdio MCP server talking to the API via `FetchApiClient`

To connect the Inspector to the running MCP server, in a separate terminal:

```bash
npx @modelcontextprotocol/inspector -- npx tsx server.ts
```

(Inspector spawns its own MCP process; both can talk to the same Express
API since the API process is shared in-memory by anything that connects to
`localhost:3001`.)

## Claude Desktop configuration

```json
{
  "mcpServers": {
    "bookshelf-rest": {
      "command": "npx",
      "args": ["tsx", "/abs/path/to/bookshelf-rest/server.ts"],
      "env": {
        "BOOKSHELF_API_URL": "http://localhost:3001"
      }
    }
  }
}
```

You still need the Express API running (`npm run dev:api`) when Claude
Desktop spawns the MCP server.

## Diff vs `bookshelf` — the adapter swap

The MCP-facing code is nearly identical to the in-memory bookshelf. The
only meaningful change is in `config.ts`:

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
  createApiClient: () => new FetchApiClient(API_BASE_URL)
  // No `dataLayer` — ToolRegistry's default factory wraps ModelService
  // around the ApiClient we provided.
})
```

Two lines change: drop `dataLayer`, swap the stub `ApiClient` for a real
`FetchApiClient`. Every tool, prompt, and app keeps working unchanged.

## The flat-REST convention

The `api/server.ts` Express app speaks plain JSON, not JSON:API. Models
override the convention in their `api` block:

```ts
static override api = { endpoint: 'books', convention: flatRestConvention }
```

`conventions/flat-rest-convention.ts` is a thin `BaseConvention` subclass
that accepts list responses shaped `{ data: [...], total: N }` and pulls
records through without an envelope. Production deployments would replace
it with the convention matching the actual backend (e.g., JSON:API for
many Rails APIs).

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
│   ├── server.ts          Express app on port 3001
│   ├── store.ts           In-process Map<id, Book> (replace with your DB)
│   └── fetch-client.ts    Implements ApiClient against the Express API
├── conventions/
│   └── flat-rest-convention.ts   Plain JSON, no envelope
├── models/
│   └── book.ts            (same as bookshelf, plus convention override)
├── prompts/
│   └── book-prompt.ts     (verbatim from bookshelf)
├── config.ts              FetchApiClient wired via createApiClient
├── server.ts              StdioServer entry point
└── tsconfig.json
```

## Going further

- [Data layer guide](https://mcp-rune.dev/docs/data-layer) — the seam this template
  demonstrates, with patterns for production deployments.
- [API client guide](https://mcp-rune.dev/docs/api-client) — building richer
  `ApiClient` implementations (auth headers, retry, logging).
- [API conventions](https://mcp-rune.dev/docs/api-config) — when to override the default
  JSON:API convention, and what `BaseConvention` methods you need to
  implement for other shapes.
