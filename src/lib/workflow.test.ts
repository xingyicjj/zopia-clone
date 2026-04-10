import { describe, expect, test } from 'vitest'
import { defaultSettings } from './providers'
import { createDefaultOrchestrationGraph } from './workspace-state'
import { runDirectorWorkflow } from './workflow'

describe('runDirectorWorkflow', () => {
  test('builds script, entities, storyboard and timeline in one pass', async () => {
    const result = await runDirectorWorkflow({
      idea: 'Build a double-identity thriller teaser set in a rain-soaked archive.',
      settings: defaultSettings,
      orchestration: createDefaultOrchestrationGraph(),
    })

    expect(result.run.status).toBe('succeeded')
    expect(result.script.title).toContain('导演剪辑版')
    expect(result.entities).toHaveLength(4)
    expect(result.storyboard).toHaveLength(5)
    expect(result.timeline).toHaveLength(5)
    expect(result.assetJobs).toHaveLength(10)
    expect(result.timeline[0].startSeconds).toBe(0)
    expect(result.logs.map((log) => log.tool)).toContain('create_storyboard_table')
    expect(result.run.steps.map((step) => step.id)).toContain('assets')
  })
})
