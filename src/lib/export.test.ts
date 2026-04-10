import { describe, expect, test } from 'vitest'
import {
  buildProjectMarkdown,
  buildStoryboardCsv,
  buildWorkflowExportJson,
} from './export'
import { createInitialState } from './workspace-state'

describe('export helpers', () => {
  test('builds storyboard csv rows', () => {
    const csv = buildStoryboardCsv([
      {
        id: 'shot-1',
        title: 'Cold Open',
        purpose: 'Hook the viewer',
        camera: 'push-in',
        location: 'alley',
        durationSeconds: 6,
        keyframePrompt: 'rain, neon',
        videoStatus: 'mock-rendered',
      },
    ])

    expect(csv).toContain('title')
    expect(csv).toContain('"Cold Open"')
    expect(csv).toContain('"mock-rendered"')
  })

  test('builds json and markdown export payloads', () => {
    const state = {
      ...createInitialState(),
      script: {
        title: 'Director Cut',
        tagline: 'tagline',
        premise: 'premise',
        beats: ['beat 1'],
        voiceover: ['line 1'],
      },
    }

    const json = buildWorkflowExportJson(state, '2026-04-08T00:00:00.000Z')
    const markdown = buildProjectMarkdown(state, '2026-04-08T00:00:00.000Z')

    expect(json).toContain('"version": 1')
    expect(json).toContain('Director Cut')
    expect(markdown).toContain('# Director Cut')
    expect(markdown).toContain('## Beats')
  })
})
