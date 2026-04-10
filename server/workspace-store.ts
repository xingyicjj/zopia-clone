import type { ProjectSnapshot, WorkspaceRecord, WorkspaceState } from '../src/types.ts'
import { resetDatabase, updateDatabase } from './db.ts'
import type { RequestScope } from './auth.ts'
import { ensureRouteCatalog, touchSessionStatus } from './route-catalog-store.ts'
import { syncSessionRunsFromWorkspace } from './session-run-store.ts'

function cloneWorkspace<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

function parseWorkspaceRoute(workspaceId: string) {
  const [baseId, episodeId, sessionId] = workspaceId.split(':')

  return {
    baseId: baseId || undefined,
    episodeId: episodeId || undefined,
    sessionId: sessionId || undefined,
  }
}

function matchesScope(record: WorkspaceRecord, scope: RequestScope) {
  return record.ownerId === scope.ownerId && record.workspaceId === scope.workspaceId
}

export function getWorkspace(scope: RequestScope) {
  return updateDatabase((database) => {
    const workspace = database.workspaces.find((entry) => matchesScope(entry, scope))
    return workspace ? cloneWorkspace(workspace.workspace) : null
  })
}

export function getWorkspaceSnapshot(scope: RequestScope, snapshotId: string) {
  return updateDatabase((database) => {
    const workspace = database.workspaces.find((entry) => matchesScope(entry, scope))
    const snapshot = workspace?.workspace.history.find(
      (historyEntry) => historyEntry.snapshotId === snapshotId,
    )

    return snapshot ? cloneWorkspace<ProjectSnapshot>(snapshot) : null
  })
}

export function upsertWorkspace(workspace: WorkspaceState, scope: RequestScope) {
  ensureRouteCatalog(scope)
  touchSessionStatus(scope, workspace.current.run.status)

  const nextWorkspace = updateDatabase((database) => {
    const index = database.workspaces.findIndex((entry) => matchesScope(entry, scope))
    const timestamp = new Date().toISOString()
    const routeInfo = parseWorkspaceRoute(scope.workspaceId)

    if (index >= 0) {
      database.workspaces[index] = {
        ...database.workspaces[index],
        ...routeInfo,
        workspace: cloneWorkspace(workspace),
        updatedAt: timestamp,
      }

      return cloneWorkspace(database.workspaces[index].workspace)
    }

    const nextRecord: WorkspaceRecord = {
      ownerId: scope.ownerId,
      workspaceId: scope.workspaceId,
      ...routeInfo,
      workspace: cloneWorkspace(workspace),
      createdAt: timestamp,
      updatedAt: timestamp,
    }

    database.workspaces.push(nextRecord)
    return cloneWorkspace(nextRecord.workspace)
  })

  syncSessionRunsFromWorkspace(workspace, scope)

  return nextWorkspace
}

export function resetWorkspaceStore() {
  resetDatabase()
}
