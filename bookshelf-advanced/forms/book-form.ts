import type { AppFormClass } from '@mcp-rune/mcp-rune/apps'

/**
 * Explicit `AppFormClass` for the Book model — passed to
 * `createDefaultAppRegistry({ formClasses: { book: BookForm } })`.
 *
 * When a model is absent from `formClasses`, the registry synthesizes a
 * default form from `Book.attributes` (every attribute not flagged
 * `prompt_visible: false`). Providing this class is the opt-out: it lets us
 * group the fields into named fieldsets and pick which model attributes the
 * `new_model_app` / `edit_model_app` actually renders.
 *
 * Note: we satisfy the structural `AppFormClass` interface directly rather
 * than extending `BaseAppForm`, because the base class typing keeps
 * `associations` / `postCreate` as `T | null` while `AppFormClass` expects
 * `T | undefined`.
 */
export const BookForm: AppFormClass = {
  fields: ['title', 'author', 'isbn', 'status', 'rating', 'notes'],
  fieldsets: {
    identity: { title: 'Identity', fields: ['title', 'author', 'isbn'] },
    progress: { title: 'Reading Progress', fields: ['status', 'rating', 'notes'] }
  },
  associations: ['author', 'genre']
}
