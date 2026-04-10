import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import type { WorkflowInput, WorkflowResult } from '../types'
import { defaultSettings } from './providers'
import { createDefaultOrchestrationGraph } from './workspace-state'

const runDirectorWorkflowMock = vi.fn<(
  input: WorkflowInput,
) => Promise<WorkflowResult>>()

vi.mock('./workflow', () => ({
  runDirectorWorkflow: (input: WorkflowInput) => runDirectorWorkflowMock(input),
}))

vi.mock('./session', () => ({
  buildAuthorizedHeaders: vi.fn(async () => ({
    'X-Zopia-User-Id': 'test-user',
    'X-Zopia-Workspace-Id': 'test-workspace',
  })),
}))

import { runClientWorkflow } from './client-workflow'

function createInput(overrides?: Partial<WorkflowInput['settings']>): WorkflowInput {
  return {
    idea: 'Generate a suspense teaser.',
    settings: {
      ...defaultSettings,
      ...overrides,
    },
    orchestration: createDefaultOrchestrationGraph(),
  }
}

const localResult: WorkflowResult = {
  script: {
    title: 'Local Script',
    tagline: 'Tagline',
    premise: 'Premise',
    beats: ['1', '2', '3', '4', '5'],
    voiceover: ['a', 'b', 'c'],
  },
  entities: [],
  storyboard: [],
  timeline: [],
  assetJobs: [],
  logs: [],
  run: {
    status: 'succeeded',
    summary: 'ok',
    steps: [],
  },
}

describe('runClientWorkflow strict real mode', () => {
  const originalStrict = import.meta.env.VITE_ZOPIA_STRICT_REAL_MODE

  beforeEach(() => {
    vi.restoreAllMocks()
    ;(import.meta.env as Record<string, string | undefined>).VITE_ZOPIA_STRICT_REAL_MODE =
      undefined
    runDirectorWorkflowMock.mockResolvedValue(localResult)
  })

  afterEach(() => {
    ;(import.meta.env as Record<string, string | undefined>).VITE_ZOPIA_STRICT_REAL_MODE =
      originalStrict
  })

  test('falls back to local workflow when strict mode is off and server call fails', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 500,
      }),
    )

    const result = await runClientWorkflow(
      createInput({ textProvider: 'openrouter-free' }),
    )

    expect(result).toEqual(localResult)
    expect(runDirectorWorkflowMock).toHaveBeenCalledTimes(1)
  })

  test('throws instead of local fallback when strict mode is on and server call fails', async () => {
    ;(import.meta.env as Record<string, string | undefined>).VITE_ZOPIA_STRICT_REAL_MODE = '1'
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 500,
      }),
    )

    await expect(
      runClientWorkflow(
        createInput({
          textProvider: 'openrouter-free',
          imageProvider: 'cloudflare-workers-ai',
          videoProvider: 'replicate-video',
        }),
      ),
    ).rejects.toThrow('Server workflow request failed: 500')
    expect(runDirectorWorkflowMock).toHaveBeenCalledTimes(0)
  })

  test('throws when strict mode is on but local providers are selected', async () => {
    ;(import.meta.env as Record<string, string | undefined>).VITE_ZOPIA_STRICT_REAL_MODE = '1'

    await expect(runClientWorkflow(createInput())).rejects.toThrow(
      'Strict real mode requires remote providers for text, image, and video.',
    )
    expect(runDirectorWorkflowMock).toHaveBeenCalledTimes(0)
  })
})
