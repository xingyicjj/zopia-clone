import type { AppState, WorkspaceState } from '../types'
import { createSnapshot, ensureOrchestrationGraph } from './workspace-state'

const legacyStorageKey = 'zopia-clone-state'
const workspaceStorageKey = 'zopia-clone-workspace'

function isObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object'
}

function isAppState(value: unknown): value is AppState {
  return (
    isObject(value) &&
    typeof value.idea === 'string' &&
    isObject(value.settings) &&
    Array.isArray(value.entities) &&
    Array.isArray(value.storyboard) &&
    Array.isArray(value.timeline) &&
    Array.isArray(value.logs) &&
    isObject(value.run)
  )
}

function isWorkspaceState(value: unknown): value is WorkspaceState {
  return isObject(value) && isAppState(value.current) && Array.isArray(value.history)
}

function normalizeWorkspace(workspace: WorkspaceState): WorkspaceState {
  return {
    ...workspace,
    current: {
      ...workspace.current,
      orchestration: ensureOrchestrationGraph(workspace.current.orchestration),
    },
    history: workspace.history.map((snapshot) => ({
      ...snapshot,
      orchestration: ensureOrchestrationGraph(snapshot.orchestration),
    })),
  }
}

function createFallbackWorkspace(fallbackCurrent: AppState): WorkspaceState {
  return {
    current: fallbackCurrent,
    history: [],
  }
}

export function buildWorkspaceStorageKey(sessionId?: string) {
  return sessionId ? `${workspaceStorageKey}:${sessionId}` : workspaceStorageKey
}

export function loadWorkspace(
  fallbackCurrent: AppState,
  options?: { sessionId?: string },
): WorkspaceState {
  try {
    const sessionKey = buildWorkspaceStorageKey(options?.sessionId)
    const raw =
      localStorage.getItem(sessionKey) ??
      (!options?.sessionId ? localStorage.getItem(workspaceStorageKey) : null) ??
      localStorage.getItem(legacyStorageKey)

    if (!raw) {
      return createFallbackWorkspace(fallbackCurrent)
    }

    const parsed = JSON.parse(raw) as unknown

    if (isWorkspaceState(parsed)) {
      return normalizeWorkspace(parsed)
    }

    if (isAppState(parsed)) {
      const current: AppState = {
        ...parsed,
        assetJobs: Array.isArray(parsed.assetJobs) ? parsed.assetJobs : [],
        orchestration: ensureOrchestrationGraph(parsed.orchestration),
      }

      return {
        current,
        history: current.run.completedAt
          ? [createSnapshot(current, 'Imported legacy run', 'imported')]
          : [],
      }
    }
  } catch {
    // Ignore parse failures and fall back to a fresh workspace.
  }

  return createFallbackWorkspace(fallbackCurrent)
}

export function saveWorkspace(
  workspace: WorkspaceState,
  options?: { sessionId?: string },
) {
  try {
    localStorage.setItem(
      buildWorkspaceStorageKey(options?.sessionId),
      JSON.stringify(workspace),
    )
  } catch {
    // Ignore storage failures in tests and restricted environments.
  }
}
