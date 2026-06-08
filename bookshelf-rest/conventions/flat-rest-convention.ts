import type {
  FieldDefinition,
  NormalizedListResponse
} from '@mcp-rune/mcp-rune/api-conventions'
import { BaseConvention } from '@mcp-rune/mcp-rune/api-conventions'
import type {
  BelongsToAssociation,
  HasManyAssociation
} from '@mcp-rune/mcp-rune/models'

/**
 * Flat REST convention — resources are returned as plain objects, lists as
 * `{ data: [...], total }`. No `data: { attributes: ... }` envelope. The API
 * inside `api/server.ts` speaks this convention; production deployments
 * would replace it with the convention matching their backend.
 */
export class FlatRestConvention extends BaseConvention {
  override get name(): string {
    return 'rest-flat'
  }

  override resolveAssociationFields(
    relName: string,
    relConfig: BelongsToAssociation | HasManyAssociation,
    overrides: Record<string, Partial<FieldDefinition>> = {}
  ): Record<string, FieldDefinition> {
    const isMany = 'many' in relConfig && Boolean(relConfig.many)
    const fieldName = isMany ? `${singularize(relName)}_ids` : `${relName}_id`
    const field: FieldDefinition = {
      name: fieldName,
      type: isMany ? 'array' : 'integer',
      required: Boolean(relConfig.required),
      description: relConfig.description ?? `Association to ${relConfig.target_model}`,
      ...overrides[fieldName]
    }
    if (isMany) field.items = { type: 'integer' }
    return { [fieldName]: field }
  }

  override resolveAssociationValues(attrs: Record<string, unknown>): Record<string, unknown> {
    return { ...attrs }
  }

  override buildRequestPayload(
    _model: string,
    attrs: Record<string, unknown>
  ): Record<string, unknown> {
    return { ...attrs }
  }

  override normalizeListResponse(
    response: unknown,
    { page, perPage }: { page: number; perPage: number }
  ): NormalizedListResponse {
    const r = response as { data?: unknown[]; records?: unknown[]; total?: number } | unknown[]
    const records = Array.isArray(r)
      ? r
      : Array.isArray(r?.data)
        ? r.data
        : Array.isArray(r?.records)
          ? r.records
          : []
    const total =
      !Array.isArray(r) && typeof r?.total === 'number' ? r.total : records.length
    return {
      records: records as Record<string, unknown>[],
      pagination: {
        page,
        per_page: perPage,
        total,
        total_pages: Math.max(1, Math.ceil(total / perPage))
      }
    }
  }

  override cleanResponse(data: unknown): unknown {
    return data
  }
}

function singularize(name: string): string {
  if (name.endsWith('ies')) return name.slice(0, -3) + 'y'
  if (name.endsWith('s')) return name.slice(0, -1)
  return name
}

export const flatRestConvention = new FlatRestConvention()
