# Bookshelf Graph Tutorial

A hands-on tour of the `bookshelf-graph` server: a GraphRAG-focused
mcp-rune example with three related models, a 500-book dataset engineered
to make every analysis strategy report real signal, and pgvector wired in
out of the box.

This tutorial puts the **six `analysis_*` tools** and **all nine summary
strategies** in action, plus the three semantic-query modes, anchored in
catalog-owner scenarios. Every step is shown twice:

- **Claude Desktop** — what you'd type in the chat, plus what Claude does.
- **MCP Inspector** — the exact tool name and JSON arguments.

> **Recommended preparation** — work through
> [`bookshelf/TUTORIAL.md`](../bookshelf/TUTORIAL.md) first if you haven't
> touched mcp-rune before. That walkthrough covers the nine polymorphic
> data tools (`list_models`, `find_records`, `create_model`, …) which this
> tutorial assumes you already know.

---

## 1. What you'll learn

By the end of this tutorial you will have:

- Stood up a local pgvector database via Docker and run the mcp-rune
  migrations.
- Ingested a 500-book corpus (with its 10 authors and 6 genres) into the
  vector store.
- Exercised **all nine summary strategies** against deliberate gaps in the
  fixture:
  `distribution`, `coverage`, `anomaly`, `temporal`, `entity-extraction`,
  `relationship-coverage`, `concept-touch`, `rule-violation`,
  `semantic-cluster`.
- Run the **three semantic-query modes** (`bm25`, `cosine`, `hybrid`) on
  the same question and seen how the result sets diverge.
- Acted on findings (`analysis_store`, `analysis_act`) and reset the store
  (`analysis_clear`).

The whole tour runs against an in-memory data layer (no real backend) plus
a local pgvector container (the only required infrastructure).

---

## 2. Setup

```bash
cd bookshelf-graph
npm install
cp .env.example .env
```

The default `.env` is good enough for the tutorial:

```bash
DATABASE_URL=postgres://bookshelf:bookshelf@localhost:5432/bookshelf
ANALYSIS_ENABLED=true
BOOKSHELF_GRAPH_SIZE=500
ACCESS_TOKEN=demo-token
```

#### Step 1 — bring up pgvector

```bash
docker compose up -d
```

Starts `pgvector/pgvector:pg17` on port 5432 with the credentials baked
into `docker-compose.yml`. A `pg_isready` healthcheck runs every 2s, so
the container is ready almost immediately.

#### Step 2 — apply mcp-rune migrations

```bash
npm run migrate
```

Creates the `schema_migrations`, `analysis_memories` (vector embeddings),
and `ingested_records` (raw rows for filtering) tables. Re-running the
script is a no-op for already-applied migrations.

#### Step 3 — start the MCP server

**Inspector:**

```bash
npx @modelcontextprotocol/inspector -- npx tsx server.ts
```

The Inspector tool list now includes the six `analysis_*` tools alongside
the nine data tools. If pgvector init had failed the `analysis_*` tools
would be missing — their `requiresVectorStorage` capability gates them
behind a successful `vectorStorage.initVectorStorage` call.

**Claude Desktop:**

```json
{
  "mcpServers": {
    "bookshelf-graph": {
      "command": "npx",
      "args": ["tsx", "/abs/path/to/mcp-rune-examples/bookshelf-graph/server.ts"],
      "env": {
        "DATABASE_URL": "postgres://bookshelf:bookshelf@localhost:5432/bookshelf",
        "ANALYSIS_ENABLED": "true"
      }
    }
  }
}
```

Restart Claude Desktop after editing the config.

---

## 3. Tour of the corpus

> **Use case** — *"What am I working with?"*

The default fixture is a deterministic 500-book graph: 10 authors, 6
genres, every book carrying both `author_id` and `genre_id` — except
where the fixture deliberately removes them.

#### Authors

#### Claude Desktop

> **You:** List the authors in this library.
>
> **Claude:** Calls `find_records({ model: "author" })` and reads back the
> 10 names: Robert C. Martin, Martin Fowler, Kent Beck, Erich Gamma,
> Andrew Hunt, David Thomas, Sandi Metz, Michael Feathers, Eric Evans,
> Gerald Weinberg.

#### MCP Inspector

```json
// Tool: find_records
{ "model": "author" }
```

#### Genres

```json
// Tool: find_records
{ "model": "genre" }
```

Returns the six genres: `g-software`, `g-architecture`, `g-management`,
`g-testing`, `g-databases`, `g-distributed`.

#### Engineered gaps (read this once before running the strategies)

The fixture is intentionally noisy so each strategy has something to
report:

| Gap                                                  | Surfaced by                                          |
| ---------------------------------------------------- | ---------------------------------------------------- |
| ~5% of books with `author_id: null`                  | `relationship-coverage`, `books-need-author` rule    |
| ~15% of `completed` books missing `rating`           | `completed-books-need-rating` rule, `rule-violation` |
| ~25% of books missing `rating` overall               | `coverage`                                           |
| ~40% of books missing `notes`                        | `coverage`                                           |
| ~1% of books with 2000–3500 pages (vs 120–520 norm)  | `anomaly`                                            |
| 60-day gap in `created_at` mid-window                | `temporal`                                           |
| Skewed `genre_id` distribution (6-value enum)        | `distribution`, `entity-extraction`                  |

Everything below is observable in this dataset because the data is wrong
on purpose.

---

## 4. Ingest the corpus into the vector store

> **Use case** — *"Make my catalog searchable by meaning, not just
> keywords, and let analysis strategies operate on it."*

Ingest walks every book record, embeds its text fields into
`analysis_memories`, and (with `hop_depth: 1`) also pulls the related
`author` and `genre` records into the same session so embeddings carry
graph context. Expect ~30s on a laptop for 500 books.

#### Claude Desktop

> **You:** Ingest the whole book library into the vector store so we can
> run analyses on it.
>
> **Claude:** Calls `analysis_ingest({ model: "book", per_page: 50,
> embed_records: true, hop_depth: 1 })` and reports the number of
> embeddings written.

#### MCP Inspector

```json
// Tool: analysis_ingest
{
  "model": "book",
  "per_page": 50,
  "embed_records": true,
  "hop_depth": 1
}
```

After this completes, every strategy below has data to work with.

---

## 5. The nine summary strategies

Each subsection is **one strategy**, framed by the catalog-owner question
it answers. The MCP Inspector call is always
`analysis_summarize({ model: "book", strategy: "<name>", per_page: 50 })`;
the Claude Desktop prompt is whatever a real catalog owner would ask.

### 5.1 `distribution` — "What's the breakdown of my reading habits?"

Counts values per field for enum, integer, and small-cardinality
attributes. Best for sanity-checking that your data looks the way you
expect it to.

#### Claude Desktop

> **You:** Show me the distribution of statuses and ratings across my
> catalog.
>
> **Claude:** Calls `analysis_summarize` with `strategy: "distribution"`
> and reads back the counts: roughly a third of books in each of `unread`,
> `reading`, and `completed`; ratings skew toward 4–5 with a long tail at
> 1–3.

#### MCP Inspector

```json
{ "model": "book", "strategy": "distribution", "per_page": 50 }
```

#### What to look for

- `status` is approximately even across the three enum values.
- `rating` is skewed high — the fixture biases ratings toward 4–5 so 1–2
  show up as genuine outliers in section 5.3.
- `genre_id` is one of six values with skewed proportions (useful for
  section 5.5).

### 5.2 `coverage` — "Where am I missing metadata?"

Reports per-field nullability so you can spot fields the catalog is
under-filling. Useful for prioritizing backfills.

#### Claude Desktop

> **You:** Which fields am I missing on books?
>
> **Claude:** Runs `coverage` and reports back: *"About 25% of books are
> missing a rating and roughly 40% have no notes. Every book has a title,
> author, and genre."*

#### MCP Inspector

```json
{ "model": "book", "strategy": "coverage", "per_page": 50 }
```

#### What to look for

- `rating` ~25% null.
- `notes` ~40% null.
- `title`, `author` (denormalized), `status`, `genre_id` always populated.
- `author_id` ~5% null — this also shows up in
  `relationship-coverage`.

### 5.3 `anomaly` — "Any outlier books I should look at?"

Z-score outlier detection on numeric fields.

#### Claude Desktop

> **You:** Are there any statistically unusual books in my catalog?
>
> **Claude:** Runs `anomaly` and reports back: *"Roughly 1% of your books
> have a page count between 2,000 and 3,500 — the rest sit in the 120–520
> range. That looks like an import glitch worth investigating."*

#### MCP Inspector

```json
{ "model": "book", "strategy": "anomaly", "per_page": 50 }
```

#### What to look for

The ~5 books with `pages` in the 2000+ range are the deliberate outliers
the fixture injects. The same pass also surfaces the 1- and 2-star
ratings as low-side outliers given the rating skew.

### 5.4 `temporal` — "When was I active vs dormant in cataloguing?"

Detects density patterns and gaps in timestamp fields (`created_at`,
`updated_at`).

#### Claude Desktop

> **You:** Plot the timeline of when I added books and find any dormant
> stretches.
>
> **Claude:** Runs `temporal` and reports a roughly 60-day dead zone in
> the middle of the dataset's 24-month window — the fixture engineers
> this gap so the strategy has something concrete to find.

#### MCP Inspector

```json
{ "model": "book", "strategy": "temporal", "per_page": 50 }
```

#### What to look for

- The `created_at` and `updated_at` window starts at `2024-01-01`.
- The midpoint contains a ~60-day gap (no books created in that window).

### 5.5 `entity-extraction` — "Which authors and genres dominate?"

Walks foreign-key-shaped fields and reports a top-N of the most-frequent
values.

#### Claude Desktop

> **You:** Which authors and genres come up most often in my catalog?
>
> **Claude:** Runs `entity-extraction` and reports back the top genre
> (`g-software`, say) plus a roughly even split across the 10 authors
> with the top two pulling a little more weight than the others.

#### MCP Inspector

```json
{ "model": "book", "strategy": "entity-extraction", "per_page": 50 }
```

#### What to look for

- `genre_id` top-N over 6 values with measurable skew.
- `author_id` top-N over 10 values, more evenly distributed.

### 5.6 `relationship-coverage` — "Are any FK edges broken?"

Inspects declared `belongsTo` edges and reports per-edge coverage. The
go-to strategy for "find rows that should have a parent but don't."

#### Claude Desktop

> **You:** Are any of my books missing their author or genre link?
>
> **Claude:** Runs `relationship-coverage` and reports that ~5% of books
> have no `author_id` while every book has a `genre_id`. Offers to list
> the affected ids.

#### MCP Inspector

```json
{ "model": "book", "strategy": "relationship-coverage", "per_page": 50 }
```

#### What to look for

- `belongsTo:author` coverage ~95% (~5% gap).
- `belongsTo:genre` coverage 100%.
- The affected book ids overlap exactly with the `books-need-author` rule
  violations in section 5.8.

### 5.7 `concept-touch` — "Are my books fully classified?"

Runs declared **domain concepts** (multi-model participation patterns)
against the records. This server ships two:

- **`reading-pipeline`** — Book → Genre. A book is fully participating if
  it has at least one edge into the `genre` model.
- **`catalogue`** — Book → Author × Genre. A book participates only if
  it has edges into *both* the author and genre models.

#### Claude Desktop

> **You:** Check that my books are fully cataloged under both the
> `reading-pipeline` and `catalogue` concepts.
>
> **Claude:** Runs `concept-touch` and reports that every book
> participates in `reading-pipeline` (all have a genre) but ~5% fail
> `catalogue` because they lack an author edge.

#### MCP Inspector

```json
{ "model": "book", "strategy": "concept-touch", "per_page": 50 }
```

#### What to look for

The `catalogue` concept gap exactly mirrors the missing-`author_id` gap
from section 5.6 — that's the point. Different lenses on the same
underlying broken edges.

### 5.8 `rule-violation` — "Which business rules are being broken?"

Runs the declared `BusinessRule`s over each record and lists the failures.
This server ships two:

- **`books-need-author`** (severity: `error`) — every book must carry a
  non-null `author_id`.
- **`completed-books-need-rating`** (severity: `warning`) — books marked
  `completed` must have an integer `rating` between 1 and 5.

#### Claude Desktop

> **You:** What business rules are my books breaking right now?
>
> **Claude:** Runs `rule-violation` and reports two violation buckets:
> roughly 25 books with no author (`books-need-author`) and roughly 25
> completed books with no rating (`completed-books-need-rating`).

#### MCP Inspector

```json
{ "model": "book", "strategy": "rule-violation", "per_page": 50 }
```

#### What to look for

- `books-need-author` ~5% of all books.
- `completed-books-need-rating` ~15% of `completed` books (so ~5% of the
  full catalog).
- Each failure includes the `suggestion` the rule writer attached — e.g.,
  *"Set `author_id` to the id of an existing author record."*

### 5.9 `semantic-cluster` — "What thematic clusters exist?"

Clusters records by embedding similarity instead of by tag. Useful for
discovering structure the schema doesn't already encode.

#### Claude Desktop

> **You:** Group my books by theme without using the genre tags.
>
> **Claude:** Runs `semantic-cluster` and reports back: *"I see clusters
> centred on patterns/refactoring, distributed/resilient systems, and
> testing/observability. Want me to list the books in each cluster?"*

#### MCP Inspector

```json
{ "model": "book", "strategy": "semantic-cluster", "per_page": 50 }
```

#### What to look for

The generated titles are `{adjective} {noun} #{i}` over a small adjective
and noun pool (`Clean`, `Pragmatic`, `Resilient`, `Distributed`, … ×
`Patterns`, `Refactoring`, `Systems`, `Architecture`, …) so clusters
correspond roughly to noun groups — books that share `Systems` or
`Patterns` in the title cluster together regardless of their genre tag.

---

## 6. Semantic query — same question, three strategies

`analysis_query` is the semantic-search side of the toolset. It takes a
free-text `query` and a `strategy` that selects how the question is
matched against the embedded corpus.

> **Use case** — *"Find books about distributed systems."*

The interesting bit: the **same question** returns three different result
sets depending on the strategy.

### 6.1 `bm25` — lexical keyword match

Pure keyword scoring. A book is a hit when its text literally contains
the query terms.

#### Claude Desktop

> **You:** Find books about distributed systems — use a keyword search.
>
> **Claude:** Calls `analysis_query` with `strategy: "bm25"` and returns
> the books whose title contains *Distributed* or *Systems*.

#### MCP Inspector

```json
{
  "model": "book",
  "query": "distributed systems",
  "strategy": "bm25"
}
```

### 6.2 `cosine` — pure vector similarity

Vector-only scoring. Returns books whose embedded meaning is close to the
query embedding even when no query term appears verbatim.

#### Claude Desktop

> **You:** Same question, but match by meaning, not by keyword.

#### MCP Inspector

```json
{
  "model": "book",
  "query": "distributed systems",
  "strategy": "cosine"
}
```

You'll often see books with titles like *Resilient Architecture* or
*Reactive Protocols* show up even though they don't contain the literal
words *distributed* or *systems*.

### 6.3 `hybrid` — combined scoring

Mixes BM25 and vector scores. The general-purpose default — usually the
right answer when you're not sure which side of the bm25/cosine tradeoff
the user wants.

#### Claude Desktop

> **You:** Find books about distributed systems.

#### MCP Inspector

```json
{
  "model": "book",
  "query": "distributed systems",
  "strategy": "hybrid"
}
```

#### When to pick which

| Strategy | Pick when                                                                |
| -------- | ------------------------------------------------------------------------ |
| `bm25`   | The user gave an exact term you'd expect in the text (titles, ISBNs).    |
| `cosine` | The user described a concept that may not appear verbatim ("books on resilience"). |
| `hybrid` | You don't know in advance — this is the default for most interfaces.     |

---

## 7. Acting on findings

> **Use case** — *"I just identified a problem. Now turn that into an
> action."*

The pattern is `analysis_summarize → analysis_store → analysis_act`:
detect, persist the finding so you can revisit it, then apply a
remediation.

#### Worked example — flag books that are missing an author

#### Claude Desktop

> **You:** Find every book missing an author and add a `needs-attention`
> tag in their notes.
>
> **Claude:**
>
> 1. Calls `analysis_summarize` with `strategy: "rule-violation"` and
>    filters for `books-need-author` failures.
> 2. Calls `analysis_store` to persist the finding so you can audit it
>    later.
> 3. Calls `analysis_act` with the list of failing book ids and the
>    remediation (append `needs-attention: missing author` to `notes`).
> 4. Reports the count of books updated.

#### MCP Inspector

The three calls in order — exact argument names depend on the framework
version; consult the Inspector's tool schema for `analysis_store` and
`analysis_act` to match your installed `@mcp-rune/mcp-rune`.

```json
// 1. Detect
{ "model": "book", "strategy": "rule-violation", "per_page": 50 }
```

```json
// 2. Persist the finding
// (analysis_store — schema printed in Inspector)
```

```json
// 3. Apply remediation
// (analysis_act — schema printed in Inspector)
```

---

## 8. Resetting the store

> **Use case** — *"I changed my fixture or want to re-ingest with
> different settings."*

#### Claude Desktop

> **You:** Clear the analysis store for books so I can re-ingest.
>
> **Claude:** Calls `analysis_clear({ model: "book" })` and reports the
> store is empty.

#### MCP Inspector

```json
{ "model": "book" }
```

This truncates `analysis_memories` and `ingested_records` for the model.
Use it when:

- You've changed the fixture and want to embed the new shape.
- A strategy returns results that don't match what you see in
  `find_records` — usually means the store has stale embeddings.
- You're benchmarking ingest performance.

---

## 9. End-to-end Claude Desktop session

A single transcript that exercises every analysis tool and every semantic
strategy. Treat it as the "all analysis tools in action" payoff — a real
catalog-owner walking through their library with Claude.

> **You:** I just connected to my bookshelf server. What's in there?
>
> **Claude:** *Calls `list_models`.* You have three models: `book`,
> `author`, and `genre`, with `book` carrying `belongsTo` edges to both
> of the others.
>
> **You:** Let's analyze the catalog. Ingest everything first.
>
> **Claude:** *Calls `analysis_ingest({ model: "book", per_page: 50,
> embed_records: true, hop_depth: 1 })`.* Done — 500 books and their
> authors and genres are embedded.
>
> **You:** Show me the distribution of statuses and ratings.
>
> **Claude:** *Calls `analysis_summarize` with strategy `distribution`.*
> Status is roughly even across `unread` / `reading` / `completed`;
> ratings skew toward 4 and 5.
>
> **You:** Where am I missing metadata?
>
> **Claude:** *`coverage`.* About 25% of books have no rating and 40%
> have no notes. Every book has a title, author, and genre — though we'll
> see in a moment that "author" being populated doesn't mean `author_id`
> is.
>
> **You:** Any unusual books?
>
> **Claude:** *`anomaly`.* About 1% of books have page counts between
> 2,000 and 3,500 — most of the catalog is 120–520. Looks like bad
> imports.
>
> **You:** When was I most active cataloguing?
>
> **Claude:** *`temporal`.* You have a 60-day dead zone in the middle of
> the 2024 window — no books added in that period.
>
> **You:** Which authors and genres dominate?
>
> **Claude:** *`entity-extraction`.* Top genre is `g-software`; authors
> are pretty evenly spread across the 10 in your catalog.
>
> **You:** Any broken edges in the graph?
>
> **Claude:** *`relationship-coverage`.* About 5% of books are missing
> `author_id`. The genre edge is 100% covered.
>
> **You:** Are my books fully cataloged under the `reading-pipeline` and
> `catalogue` concepts?
>
> **Claude:** *`concept-touch`.* Every book participates in
> `reading-pipeline`. About 5% fail `catalogue` because they're missing
> the author edge — same records as the broken-edge gap above.
>
> **You:** What business rules am I breaking?
>
> **Claude:** *`rule-violation`.* Two buckets: ~25 books violate
> `books-need-author` (severity: error), and ~25 completed books violate
> `completed-books-need-rating` (severity: warning).
>
> **You:** Group my books by theme without using the genre tag.
>
> **Claude:** *`semantic-cluster`.* I see three loose clusters: pattern /
> refactoring books, resilient / distributed books, and testing /
> observability books.
>
> **You:** Find books about distributed systems — keyword search first.
>
> **Claude:** *`analysis_query` with `bm25`.* These books all literally
> contain *Distributed* or *Systems* in the title.
>
> **You:** Now match by meaning instead.
>
> **Claude:** *`analysis_query` with `cosine`.* Different result set —
> *Resilient Architecture*, *Reactive Protocols*, *Composable Workflows*
> show up despite not containing the literal query terms.
>
> **You:** Combine both.
>
> **Claude:** *`analysis_query` with `hybrid`.* This list intersects both
> — it's what I'd default to for any "find me books about X" query.
>
> **You:** Take the books missing an author and tag them with
> `needs-attention` in their notes.
>
> **Claude:** *Re-runs `rule-violation` for `books-need-author`, calls
> `analysis_store` to persist the finding, calls `analysis_act` to apply
> the note.* Updated 23 books.
>
> **You:** Clear the analysis store — I want a clean slate.
>
> **Claude:** *`analysis_clear({ model: "book" })`.* Done. Re-run
> `analysis_ingest` whenever you're ready.

---

## 10. Where to go next

- The `bookshelf-graph` `README.md` links the upstream guides for the
  Analysis Quickstart, summary strategies reference, domain knowledge
  guide, and the on-disk schema for `analysis_memories` and
  `ingested_records`.
- Tutorials for [`bookshelf-rest`](../bookshelf-rest) (real HTTP backend)
  and [`bookshelf-remote`](../bookshelf-remote) (HTTP transport + auth)
  are forthcoming and will reuse the same side-by-side format.
