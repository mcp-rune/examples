import type { FormSummaryRenderer } from '@mcp-rune/mcp-rune/prompts'

/**
 * Custom `FormSummaryRenderer` for the advanced example — passed to
 * `ToolRegistry({ summaryRenderer })`. Demonstrates that the human and
 * technical halves of `get_form_summary` can be reshaped without subclassing
 * any form strategy.
 *
 * The default renderer emits a key/value block. This one produces a tighter
 * Markdown layout for the human half (suitable for chat surfaces) and groups
 * the technical attributes by namespace so a downstream API consumer can
 * spot identity vs progress fields at a glance.
 *
 * Parameter types are inferred from `FormSummaryRenderer` so we don't have
 * to import the deep `HybridPromptClass` / `TechnicalSummary` types (they
 * are intentionally not part of the public `@mcp-rune/mcp-rune/prompts`
 * surface).
 */
export const bookSummaryRenderer: FormSummaryRenderer = {
  renderHuman(_promptClass, fields) {
    const title = fields['title'] ?? '(untitled)'
    const author = fields['author'] ?? '(unknown author)'
    const isbn = fields['isbn']
    const status = fields['status'] ?? 'unread'
    const rating = fields['rating']
    const lines = [
      `**${title}** — _${author}_`,
      isbn ? `ISBN \`${isbn}\`` : null,
      `Status: \`${status}\`${typeof rating === 'number' ? ` · ${rating}/5` : ''}`
    ].filter(Boolean)
    return lines.join('\n')
  },

  renderTechnical(_promptClass, fields, _context) {
    const identityKeys = new Set(['title', 'author', 'isbn'])
    const identity: Record<string, unknown> = {}
    const progress: Record<string, unknown> = {}
    for (const [key, value] of Object.entries(fields)) {
      if (identityKeys.has(key)) identity[key] = value
      else progress[key] = value
    }
    return {
      model: 'book',
      parent_path: undefined,
      attributes: { identity, progress }
    }
  }
}
