# Tasks Example

A three-model mcp-rune server — `Project`, `Task`, `Tag` — wired with both
`belongsTo` and `hasMany` associations. The point of this example is to
show that **the tool list does not grow as you add models**: the framework
exposes the same nine polymorphic data tools (`list_models`, `find_records`,
`create_model`, etc.) against any model you register. Three models, one
tool surface.

The example is backed by the in-memory `DataLayer` adapter, seeded with 3
projects, 12 tasks, and 5 tags — enough to make `find_records` filtering
and the multi-pick app meaningful on first run.

## Quick Start

```bash
cd tasks
npm install
npx @modelcontextprotocol/inspector -- npx tsx server.ts
```

Or configure Claude Desktop (`claude_desktop_config.json`):

```json
{
  "mcpServers": {
    "tasks": {
      "command": "npx",
      "args": ["tsx", "/abs/path/to/tasks/server.ts"]
    }
  }
}
```

## What you get

From three model definitions (~30 lines each), the framework registers the
same nine tools you'd get for one model — they all work against every
model immediately:

| Tool                 | What it does                                                |
| -------------------- | ----------------------------------------------------------- |
| `list_models`        | Discover available models (`project`, `task`, `tag`) + schemas |
| `get_prompt_guide`   | Step-by-step creation guide for any model                    |
| `validate_form`      | Validate collected fields before submitting                  |
| `get_form_summary`   | Human-readable + technical summary of form state             |
| `find_records`       | Find by ID or list records; supports `where:` filters        |
| `create_model`       | Create a record of any model                                 |
| `update_model`       | Update record attributes                                     |
| `delete_model`       | Delete a record                                              |
| `bulk_action_models` | Batch create/update/delete                                   |

The apps are listed only to a client that declares the MCP Apps extension (`io.modelcontextprotocol/ui`); a plain stdio client sees the 17 other tools.

Plus seven interactive MCP apps (`find_model_app`, `show_model_app`,
`new_model_app`, `edit_model_app`, `pick_model_app`, `multi_pick_model_app`,
`view_selection_app`) wired via `createDefaultAppRegistry`. The
`pick_model_app` and `multi_pick_model_app` are the stars here — they
render schema-driven pickers for `project_id` and `tag_ids` inside Claude
Desktop, no per-model HTML.

A picker is offered only for a model that declares a text lookup, so `Project` and `Tag` each declare a `search` lookup (`models/project.ts`, `models/tag.ts`): the endpoint typed text goes to, the `name` field it matches and the query parameter that carries it. `TasksDataLayer` in `config.ts` answers that request by keeping the records whose `name` contains the text, as a backend would.

## The data model

```
Project ──┐
          │ belongsTo (project_id)
          ▼
        Task ──── hasMany (tag_ids[])  ────▶  Tag
```

- `Project` — `name`, `description?`, `status` (active/archived)
- `Tag` — `name`, `color` (7-value enum)
- `Task` — `title`, `description?`, `status` (todo/doing/done), `priority`
  (low/medium/high), `due_date?`, **`project_id` (required)**, **`tag_ids[]`**

The convention encoding follows the framework's defaults:

- **`belongsTo: project`** → Task carries a required `project_id`.
- **`hasMany: tags`** → Task carries `tag_ids: string[]`. No join table —
  the array of FKs is the canonical form.

## Example conversations

### Create a project, then create three tasks in it

> **You:** Start a new project called "Mobile app v2" for the iOS team and add three tasks to it: design the onboarding, build the auth flow, and ship to TestFlight.
>
> **Claude:**
> 1. Calls `create_model` with `{ model: "project", attributes: { name: "Mobile app v2", status: "active" } }`. Server returns `{ id: "4", ... }`.
> 2. Calls `create_model` three times with `{ model: "task", attributes: { title: "...", project_id: "4" } }`.
> 3. Confirms: "Project Mobile app v2 created (id 4) with three tasks: 13, 14, 15."

### Filter tasks across projects by tag

> **You:** Show me everything tagged urgent.
>
> **Claude:** Calls `find_records({ model: "task", where: { tag_ids: ["1"] } })` and returns the matching tasks across projects — proving the tool surface works the same regardless of which model is in play.

### Use the multi-pick app to tag a task during creation

> **You:** Create a task "Audit auth flow" in the design system project — tag it review and frontend.
>
> **Claude:**
> 1. Calls `get_prompt_guide({ guide_name: "task" })` to surface the schema.
> 2. Calls `multi_pick_model_app({ model: "tag" })` — the user clicks `review` and `frontend` in the rendered picker.
> 3. Calls `pick_model_app({ model: "project" })` for `project_id` — the user picks "Design system".
> 4. Calls `create_model` with all collected fields.

### Bulk-update task status

> **You:** Mark every task in Q3 launch as done.
>
> **Claude:**
> 1. Calls `find_records({ model: "task", where: { project_id: "1" } })` to get the IDs.
> 2. Calls `bulk_action_models({ model: "task", action: "update", ids: [...], attributes: { status: "done" } })`.

## Project structure

```
tasks/
├── models/
│   ├── project.ts        Project model
│   ├── task.ts           Task model (belongsTo project, hasMany tags)
│   └── tag.ts            Tag model
├── prompts/
│   ├── project-prompt.ts Hybrid-strategy prompt with two sections
│   └── task-prompt.ts    Hybrid-strategy prompt with identity / routing / workflow sections
├── fixtures/
│   └── seed.ts           3 projects + 12 tasks + 5 tags
├── config.ts             Registries + in-memory DataLayer
├── server.ts             StdioServer entry point
└── tsconfig.json
```

`config.ts` wires every model and prompt into the registries and starts an
in-memory `DataLayer` seeded with `fixtures/seed.ts`. The whole example is
~250 lines including the seed data.

## Going further

- [Project structure guide](https://mcp-rune.dev/docs/project-structure) — where models,
  prompts, tools, and apps live in a generated mcp-rune project.
- [Prompt creation guide](https://mcp-rune.dev/docs/prompt-creation) — the DSL that turns
  attributes into agent-fillable forms.
- [MCP apps](https://mcp-rune.dev/docs/mcp-apps) — interactive HTML UIs rendered inside
  Claude Desktop, including the picker apps used here.
- [Data layer](https://mcp-rune.dev/docs/data-layer) — the seam between the framework
  and any concrete data backend (in-memory, HTTP, custom).
