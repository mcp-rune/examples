# mcp-rune examples

[![CI](https://github.com/mcp-rune/examples/actions/workflows/ci.yml/badge.svg)](https://github.com/mcp-rune/examples/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![MCP SDK](https://img.shields.io/badge/MCP_SDK-1.x-blue)](https://github.com/modelcontextprotocol/typescript-sdk)

Runnable templates for [mcp-rune](https://github.com/mcp-rune/mcp-rune), the
model-driven framework for building Model Context Protocol servers.

Each subdirectory is a standalone project: clone it, `npm install`, run it.
Or scaffold one with the official CLI:

```bash
npx @mcp-rune/create new my-app --template bookshelf
```

## Templates

| Template                                  | What it shows                                                                                              |
| ----------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| [`bookshelf`](./bookshelf)                | One model, nine auto-generated tools, prompt-driven forms, interactive MCP apps, optional GraphRAG mode. The full surface of mcp-rune backed by an in-memory adapter — runs with zero external setup. |
| [`tasks`](./tasks)                        | Three models (`project`, `task`, `tag`) with `belongsTo` + `hasMany` associations. Same nine tools — proves the polymorphic surface doesn't grow with your domain. In-memory adapter, 12 seeded tasks. |
| [`bookshelf-rest`](./bookshelf-rest)      | Same `Book` model as `bookshelf`, but backed by a real Express server via the framework's `ApiClient` + `ModelService`. Adapter-swap demo — the only meaningful change is in `config.ts`. |
| [`bookshelf-graph`](./bookshelf-graph)    | GraphRAG-focused: `docker-compose.yml` for pgvector, scripted migrations, `DomainRegistry` shipped active, 500-book graph fixture with intentional gaps so every summary strategy reports real signal. |
| [`bookshelf-remote`](./bookshelf-remote)  | HTTP transport via `HttpServer`. Static-token auth by default (boots without an OAuth provider); README walks the OAuth2-discovery upgrade path with the RFCs called out. |

## Using a template

**Via the CLI** (recommended):

```bash
npx @mcp-rune/create new my-app --template bookshelf
cd my-app
npm install
npx tsx server.ts
```

**Direct clone** with [`tiged`](https://github.com/tiged/tiged):

```bash
npx tiged mcp-rune/examples/bookshelf my-app
cd my-app
npm install
```

## Installing the `@mcp-rune/mcp-rune` dependency

Templates depend on `@mcp-rune/mcp-rune`, which is currently published to
GitHub Packages. Each template ships an `.npmrc` pointing the `@mcp-rune`
scope at `https://npm.pkg.github.com`, so `npm install` resolves the
package automatically — provided your `~/.npmrc` has a GitHub personal
access token with `read:packages` scope:

```
//npm.pkg.github.com/:_authToken=ghp_yourTokenHere
```

See [GitHub's guide on authenticating to Packages](https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-npm-registry#authenticating-to-github-packages)
for details.

## Developing against unreleased `mcp-rune`

When iterating on the framework and an example together, use `npm link`
instead of editing the dep spec in `package.json` (kept clean for
end-users):

```bash
# In your mcp-rune checkout
cd ~/Code/mcp-rune
npm link

# In the template
cd ~/Code/mcp-rune-examples/bookshelf
npm install
npm link @mcp-rune/mcp-rune
```

## Adding a new template

1. Create a top-level directory named after the template (lowercase, kebab-case).
2. Include a self-contained `package.json` with `@mcp-rune/mcp-rune` as a
   published version, plus `.npmrc`, `tsconfig.json`, and a README that walks
   through setup and what the template demonstrates.
3. Add a row to the table above.
4. Register the template ID in `@mcp-rune/create`'s registry so
   `--template <id>` resolves to this subdirectory.

CI runs `npm ci` and `tsc --noEmit` against every template directory; a smoke
job verifies `tiged` can extract each one cleanly.

## License

[MIT](./LICENSE) © David Saenz
