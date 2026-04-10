import {
  buildScript,
  createLocalWorkflowStages,
  createWorkflowLog,
  runWorkflowPipeline,
} from '../src/lib/workflow-pipeline.ts'
import type { WorkflowInput, WorkflowResult } from '../src/types.ts'
import type { RequestScope } from './auth.ts'
import { buildWorkflowAssets } from './asset-pipeline.ts'
import { ensureRouteCatalog, touchSessionStatus } from './route-catalog-store.ts'
import {
  generateScriptWithHuggingFace,
  generateScriptWithOpenRouter,
} from './remote-script.ts'

const remoteTextProviders = new Set(['openrouter-free', 'hf-inference'])
const remoteImageProviders = new Set(['cloudflare-workers-ai', 'hf-image'])
const remoteVideoProviders = new Set(['replicate-video'])

function isStrictRealMode() {
  const value = process.env.ZOPIA_STRICT_REAL_MODE
  return value === '1' || value === 'true'
}

function hasAllRemoteProviders(input: WorkflowInput) {
  return (
    remoteTextProviders.has(input.settings.textProvider) &&
    remoteImageProviders.has(input.settings.imageProvider) &&
    remoteVideoProviders.has(input.settings.videoProvider)
  )
}

function assertStrictProviderSelection(input: WorkflowInput) {
  if (!isStrictRealMode()) {
    return
  }

  if (!hasAllRemoteProviders(input)) {
    throw new Error('Strict real mode requires remote providers for text, image, and video.')
  }
}

async function buildServerScript(input: WorkflowInput) {
  const fallback = buildScript(input.idea)

  if (input.settings.textProvider === 'openrouter-free') {
    const script = await generateScriptWithOpenRouter(input, fallback)
    return {
      script,
      message: 'Generated script through OpenRouter on the server gateway.',
    }
  }

  if (input.settings.textProvider === 'hf-inference') {
    const script = await generateScriptWithHuggingFace(input, fallback)
    return {
      script,
      message: 'Generated script through Hugging Face on the server gateway.',
    }
  }

  if (isStrictRealMode()) {
    throw new Error(`Text provider ${input.settings.textProvider} is not allowed in strict real mode.`)
  }

  return {
    script: fallback,
    message: 'Text provider is local; script stage used deterministic local generation.',
  }
}

export async function runServerWorkflow(
  input: WorkflowInput,
  scope: RequestScope = {
    ownerId: 'server-test-user',
    workspaceId: 'server-test-workspace',
  },
): Promise<WorkflowResult> {
  ensureRouteCatalog(scope)
  touchSessionStatus(scope, 'running')

  try {
    assertStrictProviderSelection(input)

    const result = await runWorkflowPipeline(
      input,
      createLocalWorkflowStages({
        overrides: {
          script: (stage) => ({
            ...stage,
            tool: 'server_text_gateway',
            detail: 'Prefer server text providers; optionally fall back to local script generation.',
            run: async ({ input: workflowInput, state }) => {
              try {
                const scriptStage = await buildServerScript(workflowInput)

                return {
                  script: scriptStage.script,
                  logs: createWorkflowLog(
                    state.logs,
                    'Screenplay Writer',
                    'server_text_gateway',
                    scriptStage.message,
                  ),
                }
              } catch (error) {
                if (isStrictRealMode()) {
                  throw error
                }

                const message =
                  error instanceof Error ? error.message : 'Unknown remote text provider error.'

                return {
                  script: buildScript(workflowInput.idea),
                  logs: createWorkflowLog(
                    state.logs,
                    'Screenplay Writer',
                    'server_text_gateway',
                    `Server text gateway fell back to local script generation: ${message}`,
                  ),
                }
              }
            },
          }),
          assets: (stage) => ({
            ...stage,
            tool: 'server_asset_gateway',
            detail: 'Create and persist assets through server-side providers and queueing.',
            run: async ({ input: workflowInput, state }) => {
              const assetStage = await buildWorkflowAssets(
                {
                  storyboard: state.storyboard,
                  timeline: state.timeline,
                },
                workflowInput,
                scope,
              )

              const logs = createWorkflowLog(
                state.logs,
                'Video Artist',
                'server_asset_gateway',
                assetStage.logMessages.length > 0
                  ? assetStage.logMessages.join(' ')
                  : 'Server asset gateway persisted and queued workspace asset jobs.',
              )

              return {
                storyboard: assetStage.storyboard,
                timeline: assetStage.timeline,
                assetJobs: assetStage.assetJobs,
                logs,
              }
            },
          }),
        },
      }),
    )

    touchSessionStatus(scope, result.run.status)
    return result
  } catch (error) {
    touchSessionStatus(scope, 'failed')
    throw error
  }
}
