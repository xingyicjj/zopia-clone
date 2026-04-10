import type { AssetJob, TimelineItem } from '../src/types.ts'

interface ReplicatePredictionUrls {
  get?: string
  cancel?: string
  web?: string
}

interface ReplicatePrediction {
  id: string
  status: string
  output?: string | string[] | null
  error?: string | null
  urls?: ReplicatePredictionUrls
}

type ReplicatePredictionResponse = ReplicatePrediction

function getReplicateToken() {
  const token = process.env.REPLICATE_API_TOKEN

  if (!token) {
    throw new Error('REPLICATE_API_TOKEN is not set.')
  }

  return token
}

function getVideoModelConfig() {
  return {
    owner: process.env.REPLICATE_VIDEO_MODEL_OWNER ?? 'wan-video',
    name: process.env.REPLICATE_VIDEO_MODEL_NAME ?? 'wan-2.7-t2v',
  }
}

function toReplicateStatus(status: string): AssetJob['status'] {
  switch (status) {
    case 'starting':
    case 'processing':
      return 'processing'
    case 'succeeded':
      return 'completed'
    case 'failed':
    case 'canceled':
      return 'failed'
    default:
      return 'queued'
  }
}

function readOutputUrl(output?: string | string[] | null) {
  if (typeof output === 'string') {
    return output
  }

  if (Array.isArray(output)) {
    return output.find((value) => typeof value === 'string')
  }

  return undefined
}

async function requestReplicate(
  url: string,
  init?: Omit<RequestInit, 'headers'> & { headers?: Record<string, string> },
) {
  const response = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${getReplicateToken()}`,
      'Content-Type': 'application/json',
      ...init?.headers,
    },
  })

  if (!response.ok) {
    const message = await response.text()
    throw new Error(`Replicate request failed (${response.status}): ${message}`)
  }

  return (await response.json()) as ReplicatePredictionResponse
}

function buildPredictionInput(item: TimelineItem, aspectRatio: string) {
  return {
    prompt: item.assetPrompt,
    aspect_ratio: aspectRatio,
    duration: Math.max(5, Math.min(10, Math.round(item.durationSeconds))),
    resolution: process.env.REPLICATE_VIDEO_RESOLUTION ?? '720p',
  }
}

function nowIso() {
  return new Date().toISOString()
}

export async function createReplicateVideoJob(
  item: TimelineItem,
  aspectRatio: string,
): Promise<AssetJob> {
  const { owner, name } = getVideoModelConfig()
  const input = buildPredictionInput(item, aspectRatio)
  const prediction = await requestReplicate(
    `https://api.replicate.com/v1/models/${owner}/${name}/predictions`,
    {
      method: 'POST',
      body: JSON.stringify({ input }),
    },
  )
  const timestamp = nowIso()

  return {
    id: `asset-video-${item.id}`,
    kind: 'video',
    sourceId: item.id,
    sourceLabel: item.label,
    providerId: 'replicate-video',
    status: toReplicateStatus(prediction.status),
    prompt: item.assetPrompt,
    outputUrl: readOutputUrl(prediction.output),
    externalUrl: prediction.urls?.web,
    error: prediction.error ?? undefined,
    providerData: {
      predictionId: prediction.id,
      aspectRatio,
      duration: input.duration,
      resolution: input.resolution,
      modelOwner: owner,
      modelName: name,
    },
    mode: 'remote',
    createdAt: timestamp,
    updatedAt: timestamp,
  }
}

export async function refreshReplicateVideoJob(job: AssetJob): Promise<AssetJob> {
  const predictionId = job.providerData?.predictionId

  if (typeof predictionId !== 'string' || !predictionId) {
    throw new Error('Replicate job is missing predictionId metadata.')
  }

  const prediction = await requestReplicate(
    `https://api.replicate.com/v1/predictions/${predictionId}`,
    {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    },
  )

  return {
    ...job,
    status: toReplicateStatus(prediction.status),
    outputUrl: readOutputUrl(prediction.output) ?? job.outputUrl,
    externalUrl: prediction.urls?.web ?? job.externalUrl,
    error: prediction.error ?? job.error,
    updatedAt: nowIso(),
  }
}

export async function retryReplicateVideoJob(job: AssetJob): Promise<AssetJob> {
  const sourceLabel = job.sourceLabel || 'Retry clip'
  const sourceId = job.sourceId || `timeline-${job.id}`
  const duration =
    typeof job.providerData?.duration === 'number' ? job.providerData.duration : 6
  const aspectRatio =
    typeof job.providerData?.aspectRatio === 'string'
      ? job.providerData.aspectRatio
      : '9:16'

  const item: TimelineItem = {
    id: sourceId,
    label: sourceLabel,
    startSeconds: 0,
    durationSeconds: duration,
    trackId: 'main',
    assetPrompt: job.prompt,
    assetUrl: job.outputUrl ?? `mock://video/${sourceId}`,
    assetStatus: 'queued',
    assetJobId: job.id,
    externalUrl: job.externalUrl,
  }

  const recreated = await createReplicateVideoJob(item, aspectRatio)

  return {
    ...recreated,
    id: job.id,
    createdAt: job.createdAt,
  }
}
