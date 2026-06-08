import type { StubFixtures } from '@mcp-rune/mcp-rune/data-layer'

export const SEED_FIXTURES: StubFixtures = {
  project: {
    '1': { id: '1', name: 'Q3 launch', description: 'Ship the new pricing page and run the launch campaign.', status: 'active' },
    '2': { id: '2', name: 'Design system', description: 'Migrate every surface onto the new tokens + components.', status: 'active' },
    '3': { id: '3', name: 'Postgres migration', description: 'Move from SQLite to Postgres in staging, then prod.', status: 'archived' }
  },
  tag: {
    '1': { id: '1', name: 'urgent', color: 'red' },
    '2': { id: '2', name: 'frontend', color: 'blue' },
    '3': { id: '3', name: 'backend', color: 'green' },
    '4': { id: '4', name: 'blocked', color: 'orange' },
    '5': { id: '5', name: 'review', color: 'purple' }
  },
  task: {
    '1': {
      id: '1',
      title: 'Draft launch announcement',
      description: 'First-pass copy for the homepage, blog post, and tweet thread.',
      project_id: '1',
      tag_ids: ['1', '2'],
      status: 'doing',
      priority: 'high',
      due_date: '2026-09-15T17:00:00Z'
    },
    '2': {
      id: '2',
      title: 'Review pricing copy',
      description: 'Legal + finance sign-off before the new pricing page ships.',
      project_id: '1',
      tag_ids: ['5'],
      status: 'todo',
      priority: 'high'
    },
    '3': {
      id: '3',
      title: 'Wire OAuth callback',
      description: 'Add /oauth/callback handler, verify state nonce, exchange code for token.',
      project_id: '1',
      tag_ids: ['3'],
      status: 'done',
      priority: 'medium'
    },
    '4': {
      id: '4',
      title: 'Tokenize spacing scale',
      description: 'Replace hard-coded margins with `--space-*` tokens across the marketing site.',
      project_id: '2',
      tag_ids: ['2'],
      status: 'doing',
      priority: 'medium'
    },
    '5': {
      id: '5',
      title: 'Audit button variants',
      description: 'Map every existing button to the new component API and flag exceptions.',
      project_id: '2',
      tag_ids: ['2', '5'],
      status: 'todo',
      priority: 'low'
    },
    '6': {
      id: '6',
      title: 'Sketch dark-mode palette',
      description: 'First-pass swatches; needs design review.',
      project_id: '2',
      tag_ids: ['2'],
      status: 'todo',
      priority: 'low'
    },
    '7': {
      id: '7',
      title: 'Set up Postgres in staging',
      description: 'Spin up the RDS instance, run baseline migrations, smoke-test reads.',
      project_id: '3',
      tag_ids: ['3'],
      status: 'done',
      priority: 'medium'
    },
    '8': {
      id: '8',
      title: 'Write data migration script',
      description: 'SQLite → Postgres for the three biggest tables. Plan for nulls in `notes`.',
      project_id: '3',
      tag_ids: ['3', '4'],
      status: 'doing',
      priority: 'high'
    },
    '9': {
      id: '9',
      title: 'Verify connection pooling',
      description: 'Confirm pgbouncer is reusing connections under load.',
      project_id: '3',
      tag_ids: ['3'],
      status: 'todo',
      priority: 'medium'
    },
    '10': {
      id: '10',
      title: 'Roll Postgres to prod',
      description: 'Cutover playbook + rollback path. Schedule the maintenance window.',
      project_id: '3',
      tag_ids: ['1', '3'],
      status: 'todo',
      priority: 'high'
    },
    '11': {
      id: '11',
      title: 'Replay analytics on new pricing',
      description: 'Validate the funnel events fire correctly on the new page.',
      project_id: '1',
      tag_ids: ['2', '5'],
      status: 'todo',
      priority: 'medium'
    },
    '12': {
      id: '12',
      title: 'Pick launch-day cover image',
      description: 'Three candidates from design — narrow to one.',
      project_id: '1',
      tag_ids: [],
      status: 'todo',
      priority: 'low'
    }
  }
}
