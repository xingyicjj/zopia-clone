import {
  getAssetJob,
  upsertAssetJob,
  upsertAssetJobs,
} from './asset-store.ts'
import type { RequestScope } from './auth.ts'
import type {
  AssetJob,
  StoryboardShot,
  TimelineItem,
  WorkflowInput,
} from '../src/types.ts'
import { enqueueAssetTransition } from './job-queue.ts'
import {
  createReplicateVideoJob,
  refreshReplicateVideoJob,
  retryReplicateVideoJob,
} from './replicate-video.ts'

interface CloudflareImageResponse {
  result?: {
    image?: string
  }
  errors?: Array<{
    message?: string
  }>
}

interface HuggingFaceImageError {
  error?: string
}

interface WorkflowAssetSource {
  storyboard: StoryboardShot[]
  timeline: TimelineItem[]
}

function nowIso() {
  return new Date().toISOString()
}

function slugify(input: string) {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
}

function imageDimensions(aspectRatio: string) {
  switch (aspectRatio) {
    case '16:9':
      return { width: 1280, height: 720 }
    case '1:1':
      return { width: 1024, height: 1024 }
    default:
      return { width: 720, height: 1280 }
  }
}

function isStrictRealMode() {
  const value = process.env.ZOPIA_STRICT_REAL_MODE
  return value === '1' || value === 'true'
}

function createImageJob(
  shot: StoryboardShot,
  providerId: string,
  mode: AssetJob['mode'],
  overrides: Partial<AssetJob> = {},
): AssetJob {
  const timestamp = nowIso()

  return {
    id: `asset-image-${shot.id}`,
    kind: 'image',
    sourceId: shot.id,
    sourceLabel: shot.title,
    providerId,
    status: 'completed',
    prompt: shot.keyframePrompt,
    outputUrl: shot.imageAssetUrl,
    providerData: {},
    mode,
    createdAt: timestamp,
    updatedAt: timestamp,
    ...overrides,
  }
}

function createVideoJob(
  item: TimelineItem,
  providerId: string,
  mode: AssetJob['mode'],
  overrides: Partial<AssetJob> = {},
): AssetJob {
  const timestamp = nowIso()

  return {
    id: `asset-video-${item.id}`,
    kind: 'video',
    sourceId: item.id,
    sourceLabel: item.label,
    providerId,
    status: 'queued',
    prompt: item.assetPrompt,
    outputUrl: item.assetUrl,
    providerData: {},
    mode,
    createdAt: timestamp,
    updatedAt: timestamp,
    ...overrides,
  }
}

function scheduleLocalVideoCompletion(scope: RequestScope, job: AssetJob) {
  enqueueAssetTransition(scope, job, { status: 'processing' }, 300)
  enqueueAssetTransition(
    scope,
    job,
    {
      status: 'completed',
      outputUrl: job.outputUrl,
      error: undefined,
    },
    1500,
  )
}

async function renderCloudflareImage(
  prompt: string,
  aspectRatio: string,
): Promise<string> {
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID
  const apiToken = process.env.CLOUDFLARE_API_TOKEN

  if (!accountId || !apiToken) {
    throw new Error('Cloudflare Workers AI credentials are not configured.')
  }

  const { width, height } = imageDimensions(aspectRatio)

  const response = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/@cf/black-forest-labs/flux-1-schnell`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        prompt,
        width,
        height,
      }),
    },
  )

  if (!response.ok) {
    const message = await response.text()
    throw new Error(`Cloudflare image generation failed (${response.status}): ${message}`)
  }

  const data = (await response.json()) as CloudflareImageResponse
  const image = data.result?.image

  if (!image) {
    const errorMessage = data.errors?.[0]?.message ?? 'Missing image payload.'
    throw new Error(errorMessage)
  }

  return `data:image/png;base64,${image}`
}

async function renderHuggingFaceImage(
  prompt: string,
  aspectRatio: string,
): Promise<string> {
  const token = process.env.HF_TOKEN
  const model = process.env.HF_IMAGE_MODEL ?? 'black-forest-labs/FLUX.1-schnell'

  if (!token) {
    throw new Error('HF_TOKEN is not set.')
  }

  const { width, height } = imageDimensions(aspectRatio)
  const response = await fetch(`https://api-inference.huggingface.co/models/${model}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      Accept: 'image/png',
    },
    body: JSON.stringify({
      inputs: prompt,
      parameters: {
        width,
        height,
      },
    }),
  })

  if (!response.ok) {
    const message = await response.text()
    throw new Error(`Hugging Face image generation failed (${response.status}): ${message}`)
  }

  const contentType = response.headers.get('content-type') ?? ''

  if (contentType.includes('application/json')) {
    const payload = (await response.json()) as HuggingFaceImageError
    throw new Error(payload.error ?? 'Hugging Face did not return an image payload.')
  }

  const data = Buffer.from(await response.arrayBuffer()).toString('base64')
  const mimeType = contentType || 'image/png'
  return `data:${mimeType};base64,${data}`
}

async function buildImageJobs(
  result: WorkflowAssetSource,
  input: WorkflowInput,
  logs: string[],
) {
  const strictRealMode = isStrictRealMode()

  if (
    input.settings.imageProvider === 'cloudflare-workers-ai' ||
    input.settings.imageProvider === 'hf-image'
  ) {
    try {
      const renderedShots = await Promise.all(
        result.storyboard.map(async (shot) => {
          const outputUrl =
            input.settings.imageProvider === 'cloudflare-workers-ai'
              ? await renderCloudflareImage(shot.keyframePrompt, input.settings.aspectRatio)
              : await renderHuggingFaceImage(shot.keyframePrompt, input.settings.aspectRatio)

          return {
            shot: {
              ...shot,
              imageAssetUrl: outputUrl,
              imageJobId: `asset-image-${shot.id}`,
            },
            job: createImageJob(shot, input.settings.imageProvider, 'remote', {
              outputUrl,
            }),
          }
        }),
      )

      logs.push(
        input.settings.imageProvider === 'cloudflare-workers-ai'
          ? 'Server gateway rendered storyboard images with Cloudflare Workers AI.'
          : 'Server gateway rendered storyboard images with Hugging Face Inference.',
      )

      return {
        storyboard: renderedShots.map((entry) => entry.shot),
        imageJobs: renderedShots.map((entry) => entry.job),
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown image provider error.'

      if (strictRealMode) {
        throw new Error(message)
      }

      logs.push(`Image generation fell back to mock frames: ${message}`)
    }
  } else if (input.settings.imageProvider !== 'local-image') {
    if (strictRealMode) {
      throw new Error(`Image provider ${input.settings.imageProvider} is not wired yet.`)
    }

    logs.push(
      `Image provider ${input.settings.imageProvider} is not wired yet. Falling back to mock frames.`,
    )
  }

  if (strictRealMode) {
    throw new Error(
      `Strict real mode requires a wired remote image provider, received ${input.settings.imageProvider}.`,
    )
  }

  return {
    storyboard: result.storyboard.map((shot) => ({
      ...shot,
      imageAssetUrl: shot.imageAssetUrl ?? `mock://image/${slugify(shot.title)}`,
      imageJobId: `asset-image-${shot.id}`,
    })),
    imageJobs: result.storyboard.map((shot) =>
      createImageJob(
        {
          ...shot,
          imageAssetUrl: shot.imageAssetUrl ?? `mock://image/${slugify(shot.title)}`,
        },
        input.settings.imageProvider,
        'mock',
        {
          outputUrl: shot.imageAssetUrl ?? `mock://image/${slugify(shot.title)}`,
        },
      ),
    ),
  }
}

async function buildVideoJobs(
  result: WorkflowAssetSource,
  input: WorkflowInput,
  logs: string[],
) {
  const strictRealMode = isStrictRealMode()
  const timeline = result.timeline.map((item) => ({
    ...item,
    assetJobId: `asset-video-${item.id}`,
    assetStatus: 'queued',
    assetUrl: item.assetUrl || `mock://video/${slugify(item.label)}`,
  }))

  const storyboard = result.storyboard.map((shot) => ({
    ...shot,
    videoStatus: 'queued',
  }))

  let videoJobs: AssetJob[]

  if (input.settings.videoProvider === 'replicate-video') {
    try {
      videoJobs = await Promise.all(
        timeline.map((item) =>
          createReplicateVideoJob(item, input.settings.aspectRatio),
        ),
      )
      logs.push(
        'Server gateway created remote Replicate predictions for timeline clips.',
      )
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unknown Replicate prediction error.'

      if (strictRealMode) {
        throw new Error(message)
      }

      logs.push(`Replicate video generation fell back to local mock jobs: ${message}`)
      videoJobs = timeline.map((item) =>
        createVideoJob(item, input.settings.videoProvider, 'mock', {
          outputUrl: item.assetUrl,
        }),
      )
    }
  } else {
    if (strictRealMode) {
      throw new Error(`Video provider ${input.settings.videoProvider} is not wired yet.`)
    }

    videoJobs = timeline.map((item) =>
      createVideoJob(item, input.settings.videoProvider, 'mock', {
        outputUrl: item.assetUrl,
      }),
    )
  }

  return {
    timeline,
    storyboard,
    videoJobs,
  }
}

export async function buildWorkflowAssets(
  result: WorkflowAssetSource,
  input: WorkflowInput,
  scope: RequestScope,
) {
  const logMessages: string[] = []

  const imageStage = await buildImageJobs(result, input, logMessages)
  const videoStage = await buildVideoJobs(
    {
      ...result,
      storyboard: imageStage.storyboard,
    },
    input,
    logMessages,
  )

  const assetJobs = upsertAssetJobs([...imageStage.imageJobs, ...videoStage.videoJobs], scope)

  for (const job of assetJobs) {
    if (job.kind === 'video' && job.mode === 'mock') {
      scheduleLocalVideoCompletion(scope, job)
    }
  }

  return {
    storyboard: videoStage.storyboard,
    timeline: videoStage.timeline,
    assetJobs,
    logMessages,
  }
}

export async function refreshAssetJob(jobId: string, scope: RequestScope) {
  const job = getAssetJob(jobId, scope)

  if (!job) {
    return null
  }

  if (job.providerId === 'replicate-video' && job.mode === 'remote') {
    const refreshed = await refreshReplicateVideoJob(job)
    return upsertAssetJob(refreshed, scope)
  }

  return job
}

export async function retryAssetJob(jobId: string, scope: RequestScope) {
  const job = getAssetJob(jobId, scope)

  if (!job) {
    return null
  }

  if (job.kind === 'video' && job.providerId === 'replicate-video' && job.mode === 'remote') {
    const retried = await retryReplicateVideoJob(job)
    return upsertAssetJob(retried, scope)
  }

  if (job.kind === 'video') {
    const restarted = upsertAssetJob(
      {
        ...job,
        status: 'queued',
        error: undefined,
        updatedAt: nowIso(),
      },
      scope,
    )
    scheduleLocalVideoCompletion(scope, restarted)
    return restarted
  }

  return job
}
