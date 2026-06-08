import type { ToolInterceptor } from '@mcp-rune/mcp-rune/tools'

/**
 * Tool-execution interceptor for the advanced example — passed via
 * `ToolRegistry({ interceptors: [timingInterceptor] })`.
 *
 * Demonstrates the `before` / `after` / `onError` seam. On every tool call
 * we stamp `meta.startedAt`, then on completion (success or error) log a
 * single `tool=<name> ms=<n> [error]` line to stderr. The framework's
 * built-in logging + error-catch interceptors run outside this one.
 */
export const timingInterceptor: ToolInterceptor = {
  name: 'timing',
  before(ctx) {
    ctx.meta['startedAt'] = performance.now()
  },
  after(ctx) {
    const startedAt = ctx.meta['startedAt'] as number | undefined
    if (typeof startedAt !== 'number') return
    const ms = Math.round(performance.now() - startedAt)
    process.stderr.write(`[timing] tool=${ctx.toolName} ms=${ms}\n`)
  },
  onError(ctx, error) {
    const startedAt = ctx.meta['startedAt'] as number | undefined
    if (typeof startedAt !== 'number') return
    const ms = Math.round(performance.now() - startedAt)
    process.stderr.write(`[timing] tool=${ctx.toolName} ms=${ms} error=${error.message}\n`)
  }
}
