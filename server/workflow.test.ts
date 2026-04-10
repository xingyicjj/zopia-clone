import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { defaultSettings } from '../src/lib/providers'
import { createDefaultOrchestrationGraph } from '../src/lib/workspace-state'
import { getAssetJobs, resetAssetStore } from './asset-store'
import { resetQueueWorker } from './job-queue'
import { runServerWorkflow } from './workflow'

const testScope = {
  ownerId: 'workflow-test-user',
  workspaceId: 'workflow-test-workspace',
}

describe('runServerWorkflow', () => {
  const originalStrictMode = process.env.ZOPIA_STRICT_REAL_MODE
  const originalOpenRouterApiKey = process.env.OPENROUTER_API_KEY
  const originalCloudflareAccountId = process.env.CLOUDFLARE_ACCOUNT_ID
  const originalCloudflareApiToken = process.env.CLOUDFLARE_API_TOKEN

  beforeEach(() => {
    vi.useFakeTimers()
    resetAssetStore()
    resetQueueWorker()
    process.env.ZOPIA_STRICT_REAL_MODE = ''
  })

  afterEach(() => {
    vi.useRealTimers()
    process.env.ZOPIA_STRICT_REAL_MODE = originalStrictMode
    process.env.OPENROUTER_API_KEY = originalOpenRouterApiKey
    process.env.CLOUDFLARE_ACCOUNT_ID = originalCloudflareAccountId
    process.env.CLOUDFLARE_API_TOKEN = originalCloudflareApiToken
    vi.restoreAllMocks()
  })

  test('creates completed image jobs and queued video jobs for polling', async () => {
    const result = await runServerWorkflow(
      {
        idea: 'Create an identity thriller trailer.',
        settings: defaultSettings,
        orchestration: createDefaultOrchestrationGraph(),
      },
      testScope,
    )

    const imageJobs = result.assetJobs.filter((job) => job.kind === 'image')
    const videoJobs = result.assetJobs.filter((job) => job.kind === 'video')

    expect(imageJobs).toHaveLength(5)
    expect(imageJobs.every((job) => job.status === 'completed')).toBe(true)
    expect(videoJobs).toHaveLength(5)
    expect(videoJobs.every((job) => job.status === 'queued')).toBe(true)
    expect(result.run.steps.map((step) => step.id)).toEqual([
      'settings',
      'script',
      'entities',
      'storyboard',
      'timeline',
      'assets',
    ])
    expect(result.logs.map((log) => log.tool)).toContain('server_text_gateway')
    expect(result.logs.map((log) => log.tool)).toContain('server_asset_gateway')

    await vi.advanceTimersByTimeAsync(1600)

    const refreshedVideoJobs = getAssetJobs(
      videoJobs.map((job) => job.id),
      testScope,
    )
    expect(refreshedVideoJobs.every((job) => job.status === 'completed')).toBe(true)
  })

  test('fails fast when strict real mode is enabled and local providers are selected', async () => {
    process.env.ZOPIA_STRICT_REAL_MODE = '1'

    await expect(
      runServerWorkflow(
        {
          idea: 'Create an identity thriller trailer.',
          settings: defaultSettings,
          orchestration: createDefaultOrchestrationGraph(),
        },
        testScope,
      ),
    ).rejects.toThrow('Strict real mode requires remote providers for text, image, and video.')
  })

  test('does not fall back to mock assets in strict real mode', async () => {
    process.env.ZOPIA_STRICT_REAL_MODE = '1'
    process.env.OPENROUTER_API_KEY = 'test-openrouter-key'
    delete process.env.CLOUDFLARE_ACCOUNT_ID
    delete process.env.CLOUDFLARE_API_TOKEN
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  title: 'Remote title',
                  tagline: 'Remote tagline',
                  premise: 'Remote premise',
                  beats: ['b1', 'b2', 'b3', 'b4', 'b5'],
                  voiceover: ['v1', 'v2', 'v3'],
                }),
              },
            },
          ],
        }),
      }),
    )

    await expect(
      runServerWorkflow(
        {
          idea: 'Create an identity thriller trailer.',
          settings: {
            ...defaultSettings,
            textProvider: 'openrouter-free',
            imageProvider: 'cloudflare-workers-ai',
            videoProvider: 'replicate-video',
          },
          orchestration: createDefaultOrchestrationGraph(),
        },
        testScope,
      ),
    ).rejects.toThrow('Cloudflare Workers AI credentials are not configured.')
  })
})
