import { BaseModel } from '@mcp-rune/mcp-rune/models'
import type { AttributeDefinition, AssociationConfig } from '@mcp-rune/mcp-rune/models'
import { jsonApiConvention } from '@mcp-rune/mcp-rune/api-conventions'

export class Task extends BaseModel {
  static override description = 'A single unit of work, scoped to a project, optionally tagged'
  static override api = { endpoint: 'tasks', convention: jsonApiConvention }

  static override associations: AssociationConfig = {
    belongsTo: {
      project: { target_model: 'project', required: true }
    },
    hasMany: {
      tags: { target_model: 'tag', many: true }
    }
  }

  static override attributes: Record<string, AttributeDefinition> = {
    title: {
      type: 'string',
      required: true,
      description: 'One-line summary of the task',
      examples: ['Wire OAuth callback', 'Draft launch announcement', 'Review pricing copy']
    },
    description: {
      type: 'text',
      description: 'Detail, acceptance criteria, links'
    },
    status: {
      type: 'enum',
      enumValues: ['todo', 'doing', 'done'],
      default: 'todo',
      description: 'Workflow state. New tasks default to todo.'
    },
    priority: {
      type: 'enum',
      enumValues: ['low', 'medium', 'high'],
      default: 'medium',
      description: 'Relative urgency within the project'
    },
    due_date: {
      type: 'datetime',
      description: 'When this task should be done by (ISO 8601)'
    }
  }

  static get attributesConfig(): Record<string, AttributeDefinition> {
    return this.attributes
  }

  override get displayValue(): string {
    return String(this.data.title)
  }
}
