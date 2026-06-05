# Bookshelf Graph Example

The [`bookshelf`](../bookshelf) example reduced to its **GraphRAG-focused
configuration**: pgvector wired up, the domain registry shipped active by
default, and a 500-book graph dataset pre-loaded so every summary strategy
(`distribution`, `coverage`, `anomaly`, `temporal`, `entity-extraction`,
`relationship-coverage`, `concept-touch`, `rule-violation`,
`semantic-cluster`) reports real signal on the first run.

Three commands to a working GraphRAG MCP server.

## Quick Start

```bash
cd bookshelf-graph
npm install

cp .env.example .env

# 1. Bring up pgvector
docker compose up -d

# 2. Apply mcp-rune migrations (analysis_memories + ingested_records tables)
npm run migrate

# 3. Start the MCP server (pointed at pgvector via DATABASE_URL)
npx @modelcontextprotocol/inspector -- npx tsx server.ts
```

The Inspector lists the nine data tools plus the **analysis tools**
(`analysis_ingest`, `analysis_query`, `analysis_summarize`,
`analysis_store`, `analysis_act`, `analysis_clear`) gated by the
`requiresVectorStorage` capability — they're only registered when
pgvector init succeeds.

## Claude Desktop configuration

```json
{
  "mcpServers": {
    "bookshelf-graph": {
      "command": "npx",
      "args": ["tsx", "/abs/path/to/bookshelf-graph/server.ts"],
      "env": {
        "DATABASE_URL": "postgres://bookshelf:bookshelf@localhost:5432/bookshelf",
        "ANALYSIS_ENABLED": "true"
      }
    }
  }
}
```

## The graph dataset

`fixtures/generate-graph.ts` (named `generateGraphFixtures` from
`fixtures/generate-books.ts`) is deterministic — same `BOOKSHELF_GRAPH_SIZE`
produces byte-identical output across runs. Default is 500 books, 10
authors, 6 genres, with intentional gaps:

- **~5% of books** carry no `author_id` → exposes
  `relationship-coverage:belongsTo:author` failures and
  `books-need-author` rule violations
- **~15% of completed books** lack a `rating` → exposes
  `completed-books-need-rating` rule violations
- **`genre_id` is always present** but with skewed distribution → meaningful
  `distribution` and `entity-extraction` output

## Ingesting via the MCP server

Programmatic ingest from a script isn't yet wired in this template (see
`scripts/ingest.ts` placeholder). The working path is to call
`analysis_ingest` through the running MCP server:

> **You (in Inspector):** Call `analysis_ingest` with
> `{ model: "book", per_page: 50, embed_records: true, hop_depth: 1 }`.

That walks the in-memory `book` fixtures, embeds each record's text into
`analysis_memories`, follows `belongsTo` edges one hop to `author` and
`genre`, and stores `ingested_records` for later filtering.

After ingest completes (≈30s for 500 books on a laptop), every analysis
tool has data:

```jsonc
// Field-level: which status values dominate, how rating is distributed
analysis_summarize({ model: "book", strategy: "distribution", per_page: 50 })

// GraphRAG-aware: where the catalog has broken edges
analysis_summarize({ model: "book", strategy: "relationship-coverage", per_page: 50 })

// Domain rules: which books violate which business rule
analysis_summarize({ model: "book", strategy: "rule-violation", per_page: 50 })
```

## What you get on top of `bookshelf`

| Feature                                      | `bookshelf` | `bookshelf-graph`                |
| -------------------------------------------- | ----------- | -------------------------------- |
| Three models with associations               | ✓           | ✓                                |
| Nine polymorphic data tools                  | ✓           | ✓                                |
| In-memory DataLayer                          | ✓           | ✓                                |
| Six analysis tools (gated by vector storage) | optional    | **default**                      |
| pgvector via Docker                          | manual      | **shipped (`docker-compose.yml`)** |
| Migrations applied                           | manual      | **`npm run migrate`**            |
| DomainRegistry (concepts + rules)            | always      | always                           |
| Graph-shaped fixture (~5% gaps)              | optional    | **default**                      |

## Project structure

```
bookshelf-graph/
├── docker-compose.yml      pgvector:pg17 on port 5432, healthcheck included
├── .env.example
├── scripts/
│   ├── migrate.ts          Apply mcp-rune migrations to local pgvector
│   └── ingest.ts           Placeholder for scripted ingest (use Inspector)
├── domain/
│   ├── concepts.ts         reading-pipeline, catalogue
│   └── rules.ts            completed-needs-rating, needs-author
├── fixtures/
│   └── generate-books.ts   Deterministic graph generator
├── models/
│   ├── book.ts             (verbatim from bookshelf)
│   ├── author.ts
│   └── genre.ts
├── prompts/
│   └── book-prompt.ts
├── config.ts               vectorStorage init + DomainRegistry + ToolRegistry
├── server.ts               StdioServer entry point
└── tsconfig.json
```

## Going further

- [Analysis Quickstart](https://mcp-rune.dev/docs/analysis-quickstart) — what every
  summary strategy does and when to pick each.
- [Summary strategies guide](https://mcp-rune.dev/docs/summary-strategies) — the per-strategy
  reference, with worked output from this template's dataset.
- [Domain Knowledge guide](https://mcp-rune.dev/docs/domain-knowledge) — concepts,
  business rules, and how the `concept-touch` and `rule-violation`
  strategies consume them.
- [Database reference](https://mcp-rune.dev/docs/database-reference) — what
  `analysis_memories` and `ingested_records` look like on disk.
