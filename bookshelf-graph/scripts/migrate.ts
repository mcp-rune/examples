import { Pool } from 'pg'
import { migrations } from '@mcp-rune/mcp-rune/db/migrations'

const DATABASE_URL =
  process.env.DATABASE_URL ?? 'postgres://bookshelf:bookshelf@localhost:5432/bookshelf'
const ENABLE_ANALYSIS = process.env.ANALYSIS_ENABLED === 'true'

async function main(): Promise<void> {
  const pool = new Pool({ connectionString: DATABASE_URL })

  await pool.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version text PRIMARY KEY,
      name    text NOT NULL,
      applied timestamptz NOT NULL DEFAULT now()
    )
  `)

  const { rows } = await pool.query<{ version: string }>('SELECT version FROM schema_migrations')
  const applied = new Set(rows.map((r) => r.version))

  const needed = migrations.filter((m) => m.feature === 'core' || ENABLE_ANALYSIS)

  for (const m of needed) {
    if (applied.has(m.version)) {
      console.log(`Skipping ${m.version}_${m.name} (already applied)`)
      continue
    }
    console.log(`Applying ${m.version}_${m.name}…`)
    await pool.query('BEGIN')
    await pool.query(m.up)
    await pool.query('INSERT INTO schema_migrations (version, name) VALUES ($1, $2)', [
      m.version,
      m.name
    ])
    await pool.query('COMMIT')
  }

  await pool.end()
  console.log('Migrations complete.')
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
