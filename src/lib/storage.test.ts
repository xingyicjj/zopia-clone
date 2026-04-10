import { beforeEach, describe, expect, test } from 'vitest'
import type { AppState } from '../types'
import { buildWorkspaceStorageKey, loadWorkspace, saveWorkspace } from './storage'
import { createInitialState } from './workspace-state'

const legacyStorageKey = 'zopia-clone-state'

function createCompletedState(): AppState {
  return {
    ...createInitialState(),
    script: {
      title: 'Snapshot title',
      tagline: 'tagline',
      premise: 'premise',
      beats: ['beat'],
      voiceover: ['line'],
    },
    run: {
      status: 'succeeded',
      summary: 'done',
      completedAt: '2026-04-08T00:00:00.000Z',
      steps: [],
    },
  }
}

describe('storage', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  test('loads and round-trips workspace state for a session', () => {
    const fallback = createInitialState()
    const workspace = {
      current: createCompletedState(),
      history: [],
    }

    saveWorkspace(workspace, { sessionId: 'session_alpha' })

    expect(localStorage.getItem(buildWorkspaceStorageKey('session_alpha'))).toBeTruthy()
    expect(loadWorkspace(fallback, { sessionId: 'session_alpha' })).toEqual(workspace)
  })

  test('migrates legacy app state into workspace state with history', () => {
    const fallback = createInitialState()
    const legacyState = createCompletedState()

    localStorage.setItem(legacyStorageKey, JSON.stringify(legacyState))

    const workspace = loadWorkspace(fallback, { sessionId: 'session_beta' })

    expect(workspace.current.idea).toBe(legacyState.idea)
    expect(workspace.history).toHaveLength(1)
    expect(workspace.history[0].snapshotName).toContain('Imported')
    expect(workspace.history[0].source).toBe('imported')
  })
})
