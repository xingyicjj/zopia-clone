import { beforeEach, describe, expect, test } from 'vitest'
import { createInitialState, createSnapshot } from '../src/lib/workspace-state'
import type { WorkspaceState } from '../src/types'
import { getSessionRuns, resetSessionRunStore } from './session-run-store'
import { upsertWorkspace } from './workspace-store'

const testScope = {
  ownerId: 'session-run-user',
  workspaceId: 'base_demo:episode_alpha:session_beta',
}

function createWorkspaceWithRunSnapshot(): WorkspaceState {
  const state = createInitialState()
  const completedAt = '2026-04-09T01:02:03.000Z'

  return {
    current: {
      ...state,
      idea: '生成一支悬疑短片',
      script: {
        title: '雨夜身份谜题',
        tagline: '同一张脸，出现两次',
        premise: '调查员回到旧案现场。',
        beats: ['开场', '反转'],
        voiceover: ['真相正在改写你'],
      },
      storyboard: [
        {
          id: 'shot-1',
          title: '雨夜街口',
          purpose: '开场',
          camera: '推镜',
          location: '街角',
          durationSeconds: 5,
          keyframePrompt: '雨夜霓虹',
          videoStatus: 'queued',
        },
      ],
      assetJobs: [
        {
          id: 'asset-1',
          kind: 'image',
          sourceId: 'shot-1',
          sourceLabel: '雨夜街口',
          providerId: 'local-image',
          status: 'completed',
          prompt: '雨夜霓虹',
          mode: 'mock',
          createdAt: completedAt,
          updatedAt: completedAt,
        },
      ],
      logs: [
        {
          id: 'log-1',
          agent: 'Supervisor',
          tool: 'planner',
          status: 'done',
          message: '工作流完成。',
        },
      ],
      run: {
        status: 'succeeded',
        summary: '本次流程已成功完成。',
        completedAt,
        steps: [],
      },
    },
    history: [],
  }
}

describe('session-run-store', () => {
  beforeEach(() => {
    resetSessionRunStore()
  })

  test('extracts run snapshots from workspace history into session run records', () => {
    const workspace = createWorkspaceWithRunSnapshot()
    workspace.history = [
      createSnapshot(workspace.current, '悬疑版第一稿', 'run'),
      createSnapshot(workspace.current, '手动保存', 'manual'),
    ]

    upsertWorkspace(workspace, testScope)

    const sessionRuns = getSessionRuns(testScope)

    expect(sessionRuns).toHaveLength(1)
    expect(sessionRuns[0]?.snapshotName).toBe('悬疑版第一稿')
    expect(sessionRuns[0]?.scriptTitle).toBe('雨夜身份谜题')
    expect(sessionRuns[0]?.storyboardCount).toBe(1)
    expect(sessionRuns[0]?.assetJobCount).toBe(1)
    expect(sessionRuns[0]?.status).toBe('succeeded')
  })

  test('deduplicates session runs by snapshot id on repeated workspace sync', () => {
    const workspace = createWorkspaceWithRunSnapshot()
    const runSnapshot = createSnapshot(workspace.current, '悬疑版第一稿', 'run')
    workspace.history = [runSnapshot]

    upsertWorkspace(workspace, testScope)
    upsertWorkspace(workspace, testScope)

    const sessionRuns = getSessionRuns(testScope)

    expect(sessionRuns).toHaveLength(1)
    expect(sessionRuns[0]?.snapshotId).toBe(runSnapshot.snapshotId)
  })
})
