import { BasePrompt, PromptContentGenerator, derivePromptSchema } from '@mcp-rune/mcp-rune/prompts'
import type { PromptContent } from '@mcp-rune/mcp-rune/prompts'
import { Project } from '../models/project.js'

export class ProjectPrompt extends BasePrompt {
  static override strategy = 'hybrid' as const

  static override fieldGroups = {
    identity: {
      fields: ['name', 'description'],
      context: 'Project Identity',
      required: true,
      description: 'What this project is and why it exists'
    },
    lifecycle: {
      fields: ['status'],
      context: 'Lifecycle',
      required: false,
      description: 'Active vs archived'
    }
  }

  static override sections = {
    identity: {
      title: 'Project Identity',
      description: 'Name and scope',
      required: true,
      groups: ['identity'],
      content: {
        intro: 'A project needs a name. The description is optional but helps the agent reason about the work.',
        notes: ['Name is required and should be short and memorable']
      }
    },
    lifecycle: {
      title: 'Lifecycle',
      description: 'Activity state',
      required: false,
      groups: ['lifecycle'],
      content: {
        intro: 'New projects default to active. Archive a project when it is no longer accepting tasks.'
      }
    }
  }

  static {
    const schema = derivePromptSchema(Project, { fieldGroups: this.fieldGroups })
    this.fieldGroups = schema.fieldGroups
    this.fieldDefinitions = schema.fieldDefinitions
  }

  override get promptContent(): PromptContent[] {
    return PromptContentGenerator.for(ProjectPrompt, 'project')
      .add('# Project Creation Guide\n\nCreate a project to group related tasks.')
      .standard()
      .toolUsage()
      .attributeReference()
      .build()
  }
}
