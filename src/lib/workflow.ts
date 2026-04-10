import type { WorkflowInput, WorkflowResult } from '../types'
import { createLocalWorkflowStages, runWorkflowPipeline } from './workflow-pipeline'

export async function runDirectorWorkflow(input: WorkflowInput): Promise<WorkflowResult> {
  return runWorkflowPipeline(input, createLocalWorkflowStages())
}
