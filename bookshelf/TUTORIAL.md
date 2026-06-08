# Bookshelf Tutorial

A hands-on walkthrough of the `bookshelf` MCP server: discover the single
`Book` model, drive the guided creation loop, update, delete, bulk-import,
and switch into bigger datasets — all against the zero-infrastructure
in-memory data layer.

Every step is shown twice so you can follow along in whichever client you
have open:

- **Claude Desktop** — the natural-language prompt you'd type, plus a sketch
  of what Claude does in response.
- **MCP Inspector** — the exact tool name and JSON arguments, plus the shape
  of the response.

> If you want the GraphRAG / analysis-tool variant of this walkthrough,
> jump to [`bookshelf-graph/TUTORIAL.md`](../bookshelf-graph/TUTORIAL.md)
> once you've finished here.

---

## 1. What you'll learn

- The single `Book` model and its five attributes (`title`, `author`,
  `status`, `rating`, `notes`).
- The nine polymorphic data tools (`list_models`, `get_prompt_guide`,
  `validate_form`, `get_form_summary`, `find_records`, `create_model`,
  `update_model`, `delete_model`, `bulk_action_models`) — the same surface
  works against any model you add later.
- The **guided creation loop**:
  `get_prompt_guide → validate_form → get_form_summary → create_model`.
- How to switch in larger datasets via `BOOKSHELF_DATASET` to set up the
  next tutorial.

State lives in process memory and resets when you restart the server.
Three hand-picked books are pre-seeded so every read tool returns something
on the first call.

---

## 2. Setup

```bash
cd bookshelf
npm install
```

**Run with MCP Inspector** (recommended for the JSON side of this tutorial):

```bash
npx @modelcontextprotocol/inspector -- npx tsx server.ts
```

The Inspector opens a browser tab; the left panel lists every tool, prompt,
and app the server exposes.

**Run inside Claude Desktop** (recommended for the conversational side):

Add an entry to `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "bookshelf": {
      "command": "npx",
      "args": ["tsx", "/abs/path/to/mcp-rune-examples/bookshelf/server.ts"]
    }
  }
}
```

Restart Claude Desktop. The `bookshelf` server now appears in the MCP
servers list.

> **Access token** — `ACCESS_TOKEN` defaults to `demo-token`. The in-memory
> data layer doesn't check it, but the framework still requires one. Set it
> from the environment if you want a real value.

---

## 3. Discover what's available

> **Use case** — *"I just connected to this server. What can I work with?"*

#### Claude Desktop

> **You:** What models does the bookshelf server expose?
>
> **Claude:** Calls `list_models`. *"There's one model called `book` with
> five attributes — `title` and `author` are required, plus `status`
> (an enum: unread/reading/completed), `rating` (1–5), and `notes`."*

#### MCP Inspector

Tool: `list_models`

```json
{}
```

Response (excerpt):

```json
[
  {
    "name": "book",
    "endpoint": "books",
    "description": "A book in the library",
    "attributes": ["title", "author", "status", "rating", "notes"],
    "required_attributes": ["title", "author"],
    "enum_fields": ["status"]
  }
]
```

> Two extra models (`author`, `genre`) are also registered in `config.ts`
> but only seeded when you switch to `BOOKSHELF_DATASET=graph` — see
> section 10.

---

## 4. Read the catalog

> **Use case** — *"Show me what's already on my shelf."*

#### Claude Desktop

> **You:** List every book in my library.
>
> **Claude:** Calls `find_records({ model: "book" })`. *"You have three
> books: **Clean Code** by Robert C. Martin (completed, rated 5),
> **The Pragmatic Programmer** by Andrew Hunt and David Thomas (currently
> reading), and **Design Patterns** by Erich Gamma et al. (unread)."*

#### MCP Inspector

Tool: `find_records`

```json
{ "model": "book" }
```

Response (excerpt):

```json
[
  { "id": "1", "title": "Clean Code", "author": "Robert C. Martin",
    "status": "completed", "rating": 5 },
  { "id": "2", "title": "The Pragmatic Programmer",
    "author": "Andrew Hunt and David Thomas", "status": "reading" },
  { "id": "3", "title": "Design Patterns",
    "author": "Erich Gamma et al.", "status": "unread" }
]
```

---

## 5. Read a specific book

> **Use case** — *"Pull up the Clean Code entry."*

#### Claude Desktop

> **You:** Show me the Clean Code record.
>
> **Claude:** Calls `find_records({ model: "book", id: "1" })` and reads
> the fields back.

#### MCP Inspector

Tool: `find_records`

```json
{ "model": "book", "id": "1" }
```

Response:

```json
{
  "id": "1",
  "title": "Clean Code",
  "author": "Robert C. Martin",
  "status": "completed",
  "rating": 5
}
```

---

## 6. The guided creation loop

> **Use case** — *"I just finished a new book and want to log it."*

This is the section where the framework's design pays off: instead of the
LLM guessing at fields, it follows a four-call loop driven by the prompt
guide.

#### Claude Desktop

> **You:** I want to add a new book to my library.
>
> **Claude:** *(behind the scenes)*
>
> 1. Calls `get_prompt_guide({ guide_name: "book" })` to learn that
>    `title` + `author` are required, plus the optional `status` / `rating`
>    / `notes`.
> 2. Asks you: *"What's the title and author?"*
>
> **You:** *Refactoring* by Martin Fowler. I finished it last week and
> would give it 5 stars.
>
> **Claude:** *(behind the scenes)*
>
> 3. Calls `validate_form({ model: "book", fields: { title: "Refactoring",
>    author: "Martin Fowler", status: "completed", rating: 5 } })` and
>    confirms `ready_to_submit: true`.
> 4. Calls `get_form_summary` and presents the summary back to you:
>    *"I'll create **Refactoring** by Martin Fowler, completed, rated 5/5.
>    Confirm?"*
>
> **You:** Yes.
>
> **Claude:** Calls `create_model(...)` and reports back: *"Done — added
> as book id 4."*

#### MCP Inspector

The same four calls, run manually:

```json
// 1. Prompt guide — learn the workflow
{ "guide_name": "book" }
```

Returns a markdown guide listing the two field groups
(`identity` required, `status` optional), the recommended workflow steps,
and an `Attribute Reference` table.

```json
// 2. validate_form — partial fields
{
  "model": "book",
  "fields": { "title": "Refactoring" }
}
```

Returns `{ "valid": false, "errors": [{ "field": "author", "message":
"Author name is required" }], ... }` — the validator tells you exactly
what's missing.

```json
// 3. validate_form — once everything's collected
{
  "model": "book",
  "fields": {
    "title": "Refactoring",
    "author": "Martin Fowler",
    "status": "completed",
    "rating": 5
  }
}
```

Returns `{ "valid": true, "ready_to_submit": true }`.

```json
// 4. get_form_summary — preview before commit
{
  "model": "book",
  "fields": {
    "title": "Refactoring",
    "author": "Martin Fowler",
    "status": "completed",
    "rating": 5
  }
}
```

```json
// 5. create_model — commit
{
  "model": "book",
  "attributes": {
    "title": "Refactoring",
    "author": "Martin Fowler",
    "status": "completed",
    "rating": 5
  }
}
```

Returns `{ "status": "created", "model": "book", "id": "4" }`.

---

## 7. Update reading progress

> **Use case** — *"I just finished The Pragmatic Programmer and want to
> rate it."*

#### Claude Desktop

> **You:** Mark The Pragmatic Programmer as completed, I'd give it a 4.
>
> **Claude:** Calls `update_model` against id `2` and confirms the change.

#### MCP Inspector

Tool: `update_model`

```json
{
  "model": "book",
  "id": "2",
  "attributes": { "status": "completed", "rating": 4 }
}
```

Returns `{ "status": "updated", "model": "book", "id": "2" }`.

---

## 8. Delete

> **Use case** — *"I no longer want to track Design Patterns."*

#### Claude Desktop

> **You:** Remove Design Patterns from my library.
>
> **Claude:** Calls `delete_model({ model: "book", id: "3" })` and
> confirms the row is gone.

#### MCP Inspector

Tool: `delete_model`

```json
{ "model": "book", "id": "3" }
```

Returns `{ "status": "deleted", "model": "book", "id": "3" }`.

A follow-up `find_records({ model: "book", id: "3" })` returns an error
response with `isError: true`.

---

## 9. Bulk import

> **Use case** — *"I have a wishlist of five books I want to add at once."*

The `bulk_action_models` tool accepts a single `action` plus an array of
records, which is much cheaper than five back-to-back `create_model` calls.

#### Claude Desktop

> **You:** Add these five books to my shelf as unread: *Refactoring* by
> Martin Fowler, *Domain-Driven Design* by Eric Evans, *Working
> Effectively with Legacy Code* by Michael Feathers, *Patterns of
> Enterprise Application Architecture* by Martin Fowler, and
> *Test Driven Development* by Kent Beck.
>
> **Claude:** Builds one `bulk_action_models` call with all five records
> and reports back the new ids.

#### MCP Inspector

Tool: `bulk_action_models`

```json
{
  "model": "book",
  "action": "create",
  "records": [
    { "title": "Refactoring", "author": "Martin Fowler" },
    { "title": "Domain-Driven Design", "author": "Eric Evans" },
    { "title": "Working Effectively with Legacy Code",
      "author": "Michael Feathers" },
    { "title": "Patterns of Enterprise Application Architecture",
      "author": "Martin Fowler" },
    { "title": "Test Driven Development", "author": "Kent Beck" }
  ]
}
```

The same `action: "update"` or `action: "delete"` shape works for batch
mutation — pass `ids` (and `attributes` for updates) instead of `records`.

---

## 10. Switching dataset modes

The server picks its seed data from the `BOOKSHELF_DATASET` environment
variable. Restart the server with one set to try the bigger fixtures:

| Value     | Records                            | What it unlocks                                                          |
| --------- | ---------------------------------- | ------------------------------------------------------------------------ |
| *(unset)* | 3 hand-picked books                | The default tour you just walked through                                 |
| `large`   | 5,000 procedurally generated books | Field-level signal: status/rating distribution, page-count outliers      |
| `json`    | 5,000 from `fixtures/books.5000.json` | Same dataset, demonstrates loading fixtures from disk                    |
| `graph`   | 500 books + 10 authors + 6 genres  | Full graph mode with `author_id` / `genre_id` foreign keys + domain rules |

```bash
BOOKSHELF_DATASET=large npx tsx server.ts
```

In `graph` mode the server also wires the `reading-pipeline` and
`catalogue` domain concepts plus two business rules
(`books-need-author`, `completed-books-need-rating`). The fixture
deliberately leaves ~5% of books without an `author_id` and ~15% of
completed books without a rating, so the GraphRAG strategies have real
signal to report.

If you also set `DATABASE_URL` and `ANALYSIS_ENABLED=true` and run the
mcp-rune migrations, the base server picks up the same six `analysis_*`
tools that `bookshelf-graph` ships with. That said, the
[`bookshelf-graph`](../bookshelf-graph) variant is the easier on-ramp —
pgvector is shipped via `docker-compose.yml`, migrations are a
single `npm run migrate`, and the graph fixture is on by default.

---

## 11. Where to go next

- [`bookshelf-graph/TUTORIAL.md`](../bookshelf-graph/TUTORIAL.md) — exercise
  the six analysis tools, all nine summary strategies, and the three
  semantic-query modes against a 500-book graph.
- Tutorials for `bookshelf-rest` (real HTTP backend) and `bookshelf-remote`
  (HTTP transport + auth) are forthcoming.
- Read the example's `README.md` for a deeper dive on the in-memory data
  layer, MCP apps, and how to swap the adapter for a real HTTP backend.
