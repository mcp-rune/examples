import {
  BaseConvention,
  jsonApiConvention
} from '@mcp-rune/mcp-rune/api-conventions'

/**
 * `customConvention` for the advanced example — demonstrates the
 * `ToolRegistry({ defaultConvention })` seam.
 *
 * The framework ships `jsonApiConvention` (the default) and provides
 * `BaseConvention` as the extension point. In a real deployment this is where
 * a project would land a HAL convention, a Ransack/Rails convention, or any
 * other wire format. To keep the example honest about scope, this file
 * delegates every BaseConvention method to `jsonApiConvention` via a Proxy —
 * the seam works, but the wire format is unchanged. Swap the Proxy for a
 * full `class HalConvention extends BaseConvention { … }` to actually change
 * the format.
 */
export const customConvention: BaseConvention = new Proxy(jsonApiConvention, {
  get(target, prop, receiver) {
    if (prop === 'name') return 'bookshelf-advanced-jsonapi'
    return Reflect.get(target, prop, receiver)
  }
})
