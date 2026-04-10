import { beforeEach, describe, expect, test } from 'vitest'
import { createInitialState, createSnapshot } from '../src/lib/workspace-state'
import type { WorkspaceState } from '../src/types'
import {
  getWorkspace,
  getWorkspaceSnapshot,
  resetWorkspaceStore,
  upsertWorkspace,
} from './workspace-store'

const testScope = {
  ownerId: 'workspace-test-user',
  workspaceId: 'base_demo:episode_alpha:session_beta',
}

function createWorkspace(): WorkspaceState {
  return {
    current: {
      ...createInitialState(),
      idea: '服务端保存的工作区',
    },
    history: [],
  }
}

describe('workspace-store', () => {
  beforeEach(() => {
    resetWorkspaceStore()
  })

  test('persists and restores workspace state for a scoped session', () => {
    const workspace = createWorkspace()

    upsertWorkspace(workspace, testScope)

    expect(getWorkspace(testScope)).toEqual(workspace)
  })

  test('isolates workspaces by owner and workspace id', () => {
    upsertWorkspace(createWorkspace(), testScope)

    expect(
      getWorkspace({
        ownerId: 'another-user',
        workspaceId: testScope.workspaceId,
      }),
    ).toBeNull()
    expect(
      getWorkspace({
        ownerId: testScope.ownerId,
        workspaceId: 'base_demo:episode_alpha:session_other',
      }),
    ).toBeNull()
  })

  test('returns a stored run snapshot by snapshot id', () => {
    const workspace = createWorkspace()
    const snapshot = createSnapshot(
      {
        ...workspace.current,
        idea: '一条可回放的运行记录',
      },
      '第一版',
      'run',
    )

    workspace.history = [snapshot]
    upsertWorkspace(workspace, testScope)

    expect(getWorkspaceSnapshot(testScope, snapshot.snapshotId)?.snapshotName).toBe('第一版')
    expect(getWorkspaceSnapshot(testScope, snapshot.snapshotId)?.idea).toBe(
      '一条可回放的运行记录',
    )
    expect(getWorkspaceSnapshot(testScope, 'missing-snapshot')).toBeNull()
  })
})
