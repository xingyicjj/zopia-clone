import type { WorkflowInput, WorkflowResult } from '../types'
import { runDirectorWorkflow } from './workflow'
import { buildAuthorizedHeaders } from './session'

const remoteTextProviders = new Set(['openrouter-free', 'hf-inference'])
const remoteImageProviders = new Set(['cloudflare-workers-ai', 'hf-image'])
const remoteVideoProviders = new Set(['replicate-video'])

function getApiBaseUrl() {
  return import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, '') ?? ''
}

function isStrictRealMode() {
  const value = import.meta.env.VITE_ZOPIA_STRICT_REAL_MODE
  return value === '1' || value === 'true'
}

function hasAllRemoteProviders(input: WorkflowInput) {
  return (
    remoteTextProviders.has(input.settings.textProvider) &&
    remoteImageProviders.has(input.settings.imageProvider) &&
    remoteVideoProviders.has(input.settings.videoProvider)
  )
}

function shouldTryServer(input: WorkflowInput) {
  return (
    remoteTextProviders.has(input.settings.textProvider) ||
    input.settings.imageProvider !== 'local-image' ||
    input.settings.videoProvider !== 'local-video'
  )
}

export async function runClientWorkflow(
  input: WorkflowInput,
): Promise<WorkflowResult> {
  const strictRealMode = isStrictRealMode()

  if (strictRealMode && !hasAllRemoteProviders(input)) {
    throw new Error('Strict real mode requires remote providers for text, image, and video.')
  }

  if (!strictRealMode && !shouldTryServer(input)) {
    return runDirectorWorkflow(input)
  }

  try {
    const response = await fetch(`${getApiBaseUrl()}/api/workflow/run`, {
      method: 'POST',
      headers: {
        ...(await buildAuthorizedHeaders()),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(input),
    })

    if (!response.ok) {
      throw new Error(`Server workflow request failed: ${response.status}`)
    }

    return (await response.json()) as WorkflowResult
  } catch (error) {
    if (strictRealMode) {
      throw error
    }

    return runDirectorWorkflow(input)
  }
}
