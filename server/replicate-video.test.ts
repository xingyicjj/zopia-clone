import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import type { AssetJob, TimelineItem } from '../src/types'
import {
  createReplicateVideoJob,
  refreshReplicateVideoJob,
  retryReplicateVideoJob,
} from './replicate-video'

const timelineItem: TimelineItem = {
  id: 'timeline-shot-1',
  label: 'Shot 1',
  startSeconds: 0,
  durationSeconds: 6,
  trackId: 'main',
  assetPrompt: 'cinematic rain alley',
  assetUrl: 'mock://video/shot-1',
}

describe('replicate-video adapter', () => {
  beforeEach(() => {
    process.env.REPLICATE_API_TOKEN = 'test-token'
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  test('creates remote video jobs from prediction responses', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          id: 'pred_123',
          status: 'starting',
          urls: {
            web: 'https://replicate.com/p/pred_123',
          },
        }),
      }),
    )

    const job = await createReplicateVideoJob(timelineItem, '9:16')

    expect(job.providerId).toBe('replicate-video')
    expect(job.mode).toBe('remote')
    expect(job.status).toBe('processing')
    expect(job.providerData?.predictionId).toBe('pred_123')
  })

  test('refreshes and retries replicate jobs', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 'pred_123',
          status: 'succeeded',
          output: ['https://example.com/video.mp4'],
          urls: {
            web: 'https://replicate.com/p/pred_123',
          },
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 'pred_456',
          status: 'starting',
          urls: {
            web: 'https://replicate.com/p/pred_456',
          },
        }),
      })

    vi.stubGlobal('fetch', fetchMock)

    const existingJob: AssetJob = {
      id: 'asset-video-timeline-shot-1',
      kind: 'video',
      sourceId: timelineItem.id,
      sourceLabel: timelineItem.label,
      providerId: 'replicate-video',
      status: 'queued',
      prompt: timelineItem.assetPrompt,
      mode: 'remote',
      createdAt: '2026-04-08T00:00:00.000Z',
      updatedAt: '2026-04-08T00:00:00.000Z',
      providerData: {
        predictionId: 'pred_123',
        aspectRatio: '9:16',
        duration: 6,
      },
    }

    const refreshed = await refreshReplicateVideoJob(existingJob)
    expect(refreshed.status).toBe('completed')
    expect(refreshed.outputUrl).toBe('https://example.com/video.mp4')

    const retried = await retryReplicateVideoJob(existingJob)
    expect(retried.id).toBe(existingJob.id)
    expect(retried.status).toBe('processing')
    expect(retried.providerData?.predictionId).toBe('pred_456')
  })
})
