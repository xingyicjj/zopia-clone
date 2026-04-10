import type { SessionRunRecord, WorkspaceState } from '../src/types.ts'
import { resetDatabase, updateDatabase } from './db.ts'
import type { RequestScope } from './auth.ts'

function cloneValue<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

function parseWorkspaceId(workspaceId: string) {
  const [baseId, episodeId, sessionId] = workspaceId.split(':')

  return {
    baseId: baseId || 'base_local',
    episodeId: episodeId || 'episode_local',
    sessionId: sessionId || 'session_local',
  }
}

export function syncSessionRunsFromWorkspace(
  workspace: WorkspaceState,
  scope: RequestScope,
) {
  return updateDatabase((database) => {
    const timestamp = new Date().toISOString()
    const routeIds = parseWorkspaceId(scope.workspaceId)
    const runSnapshots = workspace.history.filter((snapshot) => snapshot.source === 'run')

    for (const snapshot of runSnapshots) {
      const nextRecord: SessionRunRecord = {
        snapshotId: snapshot.snapshotId,
        ownerId: scope.ownerId,
        workspaceId: scope.workspaceId,
        baseId: routeIds.baseId,
        episodeId: routeIds.episodeId,
        sessionId: routeIds.sessionId,
        snapshotName: snapshot.snapshotName,
        scriptTitle: snapshot.script?.title,
        idea: snapshot.idea,
        status: snapshot.run.status,
        summary: snapshot.run.summary,
        storyboardCount: snapshot.storyboard.length,
        assetJobCount: snapshot.assetJobs.length,
        logCount: snapshot.logs.length,
        savedAt: snapshot.savedAt,
        createdAt: timestamp,
        updatedAt: timestamp,
      }

      const existingIndex = database.sessionRuns.findIndex(
        (entry) =>
          entry.ownerId === scope.ownerId &&
          entry.workspaceId === scope.workspaceId &&
          entry.snapshotId === snapshot.snapshotId,
      )

      if (existingIndex >= 0) {
        database.sessionRuns[existingIndex] = {
          ...database.sessionRuns[existingIndex],
          ...nextRecord,
          createdAt: database.sessionRuns[existingIndex].createdAt,
          updatedAt: timestamp,
        }
        continue
      }

      database.sessionRuns.push(nextRecord)
    }

    return cloneValue(
      database.sessionRuns
        .filter(
          (entry) =>
            entry.ownerId === scope.ownerId &&
            entry.baseId === routeIds.baseId &&
            entry.episodeId === routeIds.episodeId &&
            entry.sessionId === routeIds.sessionId,
        )
        .sort((left, right) => right.savedAt.localeCompare(left.savedAt)),
    )
  })
}

export function getSessionRuns(scope: RequestScope) {
  return updateDatabase((database) => {
    const routeIds = parseWorkspaceId(scope.workspaceId)

    return cloneValue(
      database.sessionRuns
        .filter(
          (entry) =>
            entry.ownerId === scope.ownerId &&
            entry.baseId === routeIds.baseId &&
            entry.episodeId === routeIds.episodeId &&
            entry.sessionId === routeIds.sessionId,
        )
        .sort((left, right) => right.savedAt.localeCompare(left.savedAt)),
    )
  })
}

export function resetSessionRunStore() {
  resetDatabase()
}
