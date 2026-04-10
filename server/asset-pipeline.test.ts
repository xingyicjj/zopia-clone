import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import type { WorkflowInput } from '../src/types'
import { defaultSettings } from '../src/lib/providers'
import { buildWorkflowAssets } from './asset-pipeline'
import { resetAssetStore } from './asset-store'
import { resetQueueWorker } from './job-queue'

const scope = {
  ownerId: 'asset-pipeline-test-user',
  workspaceId: 'asset-pipeline-test-workspace',
}

const source = {
  storyboard: [
    {
      id: 'shot-1',
      title: 'Shot 1',
      purpose: 'Hook',
      camera: 'Close-up',
      location: 'Alley',
      durationSeconds: 6,
      keyframePrompt: 'cinematic neon alley',
      videoStatus: 'queued',
    },
  ],
  timeline: [
    {
      id: 'timeline-shot-1',
      label: 'Shot 1',
      startSeconds: 0,
      durationSeconds: 6,
      trackId: 'main',
      assetPrompt: 'cinematic neon alley',
      assetUrl: 'mock://video/shot-1',
    },
  ],
}

function createInput(overrides?: Partial<WorkflowInput['settings']>): WorkflowInput {
  return {
    idea: 'Test idea',
    settings: {
      ...defaultSettings,
      ...overrides,
    },
    orchestration: { nodes: [], edges: [] },
  }
}

describe('buildWorkflowAssets', () => {
  const originalHfToken = process.env.HF_TOKEN
  const originalStrictMode = process.env.ZOPIA_STRICT_REAL_MODE

  beforeEach(() => {
    resetAssetStore()
    resetQueueWorker()
    process.env.ZOPIA_STRICT_REAL_MODE = ''
    process.env.HF_TOKEN = 'test-hf-token'
  })

  afterEach(() => {
    process.env.HF_TOKEN = originalHfToken
    process.env.ZOPIA_STRICT_REAL_MODE = originalStrictMode
    vi.restoreAllMocks()
  })

  test('creates remote image jobs when hf-image is selected', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        headers: {
          get: () => 'image/png',
        },
        arrayBuffer: async () => new Uint8Array([137, 80, 78, 71]).buffer,
      }),
    )

    const result = await buildWorkflowAssets(
      source,
      createInput({
        imageProvider: 'hf-image',
      }),
      scope,
    )

    const imageJob = result.assetJobs.find((job) => job.kind === 'image')
    expect(imageJob?.mode).toBe('remote')
    expect(imageJob?.outputUrl?.startsWith('data:image/png;base64,')).toBe(true)
  })

  test('fails fast in strict mode when hf-image token is missing', async () => {
    process.env.ZOPIA_STRICT_REAL_MODE = '1'
    delete process.env.HF_TOKEN

    await expect(
      buildWorkflowAssets(
        source,
        createInput({
          imageProvider: 'hf-image',
          videoProvider: 'replicate-video',
        }),
        scope,
      ),
    ).rejects.toThrow('HF_TOKEN is not set.')
  })
})
