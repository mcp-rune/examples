import type { FieldGroup, Section } from '@mcp-rune/mcp-rune/prompts'
import {
  BasePrompt,
  derivePromptSchema,
  PromptContentBuilder
} from '@mcp-rune/mcp-rune/prompts'

import { Task } from '../models/task.js'

export class TaskPrompt extends BasePrompt {
  static override formStrategy = 'hybrid' as const

  static override fieldGroups: Record<string, FieldGroup> = {
    identity: {
      fields: ['title', 'description'],
      context: 'Task Identity',
      required: true,
      description: 'What needs to be done'
    },
    routing: {
      fields: ['project_id', 'tag_ids'],
      context: 'Routing',
      required: true,
      description: 'Which project this belongs to and what tags apply'
    },
    workflow: {
      fields: ['status', 'priority', 'due_date'],
      context: 'Workflow',
      required: false,
      description: 'Where the task is in the pipeline and how urgent it is'
    }
  }

  static override sections: Record<string, Section> = {
    identity: {
      title: 'Task Identity',
      description: 'Title and detail',
      required: true,
      groups: ['identity'],
      content: {
        intro: 'Every task needs a one-line title. The description fills in the rest.',
        notes: ['Title is required', 'Description supports markdown']
      }
    },
    routing: {
      title: 'Routing',
      description: 'Project + tags',
      required: true,
      groups: ['routing'],
      content: {
        intro: 'Pick the project this task belongs to, then add any number of tags. The MCP client renders pickers for both.',
        notes: [
          'project_id is required — use pick_model_app to surface the project picker',
          'tag_ids is a multi-pick — use multi_pick_model_app, or pass an array of tag IDs directly'
        ]
      }
    },
    workflow: {
      title: 'Workflow',
      description: 'Status, priority, due date',
      required: false,
      groups: ['workflow'],
      content: {
        intro: 'New tasks default to todo + medium priority and no due date. Adjust as needed.'
      }
    }
  }

  static {
    const schema = derivePromptSchema(Task, { fieldGroups: this.fieldGroups })
    this.fieldGroups = schema.fieldGroups
    this.fieldDefinitions = schema.fieldDefinitions
  }

  override get promptContent(): string {
    return PromptContentBuilder.for(TaskPrompt, 'task')
      .add('# Task Creation Guide\n\nCreate a task scoped to a project, optionally tagged.')
      .standard()
      .toolUsage()
      .attributeReference()
      .build()
  }
}
