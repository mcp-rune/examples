import type { KindExtension } from '@mcp-rune/mcp-rune/apps'

const DIGITS_ONLY = /[^0-9X]/g

function normalize(value: unknown): string {
  if (typeof value !== 'string') return ''
  return value.toUpperCase().replace(DIGITS_ONLY, '')
}

function isValidIsbn(value: unknown): boolean {
  const digits = normalize(value)
  return digits.length === 10 || digits.length === 13
}

/**
 * Custom kind for the advanced example — registered via
 * `createDefaultAppRegistry({ kinds: { 'string:isbn': isbnKind } })`.
 *
 * The descriptor half (`label`, `htmlInputType`, `promptType`, `validate`,
 * `describe`) runs server-side and shapes how `validate_form` and tool
 * payloads handle the field. The optional `render` block compiles into a
 * CSP-safe DOM renderer inside the iframe, built with the
 * `@mcp-rune/mcp-rune/apps/kind-renderers` export; here we badge the value
 * with a small ISBN pill in list/show views.
 */
export const isbnKind: KindExtension = {
  label: 'ISBN',
  htmlInputType: 'text',
  promptType: 'string',
  describe: (value) => {
    if (typeof value !== 'string' || value.length === 0) return ''
    return `ISBN ${value}`
  },
  validate: (value) => {
    if (value === null || value === undefined || value === '') return null
    return isValidIsbn(value) ? null : 'must be a valid ISBN-10 or ISBN-13'
  },
  render: {
    template: 'ISBN {value}',
    badge: { className: 'badge-info', icon: '📕' }
  }
}
