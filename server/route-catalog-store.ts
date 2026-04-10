import type {
  RouteCatalogBrowser,
  RouteCatalogContext,
  RouteRecordKind,
  RunStatus,
} from '../src/types.ts'
import { resetDatabase, updateDatabase, type DatabaseSchema } from './db.ts'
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

function buildTitle(id: string, fallback: string) {
  const normalized = id.replace(/^[^_:-]+[_:-]?/, '').trim()
  return normalized || fallback
}

function touchRouteHierarchy(
  database: DatabaseSchema,
  scope: RequestScope,
  timestamp: string,
) {
  const routeIds = parseWorkspaceId(scope.workspaceId)

  const episodeIndex = database.episodes.findIndex(
    (entry) =>
      entry.ownerId === scope.ownerId &&
      entry.baseId === routeIds.baseId &&
      entry.id === routeIds.episodeId,
  )

  if (episodeIndex >= 0) {
    database.episodes[episodeIndex] = {
      ...database.episodes[episodeIndex],
      updatedAt: timestamp,
    }
  }

  const baseIndex = database.bases.findIndex(
    (entry) => entry.ownerId === scope.ownerId && entry.id === routeIds.baseId,
  )

  if (baseIndex >= 0) {
    database.bases[baseIndex] = {
      ...database.bases[baseIndex],
      updatedAt: timestamp,
    }
  }
}

function getRouteCatalogFromDatabase(
  database: DatabaseSchema,
  scope: RequestScope,
) {
  const routeIds = parseWorkspaceId(scope.workspaceId)
  const base = database.bases.find(
    (entry) => entry.ownerId === scope.ownerId && entry.id === routeIds.baseId,
  )
  const episode = database.episodes.find(
    (entry) =>
      entry.ownerId === scope.ownerId &&
      entry.baseId === routeIds.baseId &&
      entry.id === routeIds.episodeId,
  )
  const session = database.sessions.find(
    (entry) =>
      entry.ownerId === scope.ownerId &&
      entry.baseId === routeIds.baseId &&
      entry.episodeId === routeIds.episodeId &&
      entry.id === routeIds.sessionId,
  )

  if (!base || !episode || !session) {
    return null
  }

  return cloneValue({ base, episode, session })
}

export function ensureRouteCatalog(scope: RequestScope): RouteCatalogContext {
  return updateDatabase((database) => {
    const timestamp = new Date().toISOString()
    const routeIds = parseWorkspaceId(scope.workspaceId)

    let base = database.bases.find(
      (entry) => entry.ownerId === scope.ownerId && entry.id === routeIds.baseId,
    )

    if (!base) {
      base = {
        id: routeIds.baseId,
        ownerId: scope.ownerId,
        title: buildTitle(routeIds.baseId, '未命名基座'),
        createdAt: timestamp,
        updatedAt: timestamp,
      }
      database.bases.push(base)
    }

    let episode = database.episodes.find(
      (entry) =>
        entry.ownerId === scope.ownerId &&
        entry.baseId === routeIds.baseId &&
        entry.id === routeIds.episodeId,
    )

    if (!episode) {
      episode = {
        id: routeIds.episodeId,
        ownerId: scope.ownerId,
        baseId: routeIds.baseId,
        title: buildTitle(routeIds.episodeId, '未命名章节'),
        createdAt: timestamp,
        updatedAt: timestamp,
      }
      database.episodes.push(episode)
    }

    let session = database.sessions.find(
      (entry) =>
        entry.ownerId === scope.ownerId &&
        entry.baseId === routeIds.baseId &&
        entry.episodeId === routeIds.episodeId &&
        entry.id === routeIds.sessionId,
    )

    if (!session) {
      session = {
        id: routeIds.sessionId,
        ownerId: scope.ownerId,
        baseId: routeIds.baseId,
        episodeId: routeIds.episodeId,
        workspaceId: scope.workspaceId,
        title: buildTitle(routeIds.sessionId, '未命名会话'),
        status: 'idle',
        createdAt: timestamp,
        updatedAt: timestamp,
      }
      database.sessions.push(session)
    }

    return cloneValue({ base, episode, session })
  })
}

export function getRouteCatalog(scope: RequestScope) {
  return updateDatabase((database) => getRouteCatalogFromDatabase(database, scope))
}

export function getRouteBrowser(scope: RequestScope): RouteCatalogBrowser {
  return updateDatabase((database) => ({
    bases: cloneValue(
      database.bases
        .filter((entry) => entry.ownerId === scope.ownerId)
        .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt)),
    ),
    episodes: cloneValue(
      database.episodes
        .filter((entry) => entry.ownerId === scope.ownerId)
        .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt)),
    ),
    sessions: cloneValue(
      database.sessions
        .filter((entry) => entry.ownerId === scope.ownerId)
        .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt)),
    ),
  }))
}

export function renameRouteRecord(
  scope: RequestScope,
  kind: RouteRecordKind,
  title: string,
) {
  const nextTitle = title.trim()

  if (!nextTitle) {
    return null
  }

  return updateDatabase((database) => {
    const routeIds = parseWorkspaceId(scope.workspaceId)
    const timestamp = new Date().toISOString()

    if (kind === 'base') {
      const baseIndex = database.bases.findIndex(
        (entry) => entry.ownerId === scope.ownerId && entry.id === routeIds.baseId,
      )

      if (baseIndex === -1) {
        return null
      }

      database.bases[baseIndex] = {
        ...database.bases[baseIndex],
        title: nextTitle,
        updatedAt: timestamp,
      }
    }

    if (kind === 'episode') {
      const episodeIndex = database.episodes.findIndex(
        (entry) =>
          entry.ownerId === scope.ownerId &&
          entry.baseId === routeIds.baseId &&
          entry.id === routeIds.episodeId,
      )

      if (episodeIndex === -1) {
        return null
      }

      database.episodes[episodeIndex] = {
        ...database.episodes[episodeIndex],
        title: nextTitle,
        updatedAt: timestamp,
      }

      touchRouteHierarchy(database, scope, timestamp)
    }

    if (kind === 'session') {
      const sessionIndex = database.sessions.findIndex(
        (entry) =>
          entry.ownerId === scope.ownerId &&
          entry.baseId === routeIds.baseId &&
          entry.episodeId === routeIds.episodeId &&
          entry.id === routeIds.sessionId,
      )

      if (sessionIndex === -1) {
        return null
      }

      database.sessions[sessionIndex] = {
        ...database.sessions[sessionIndex],
        title: nextTitle,
        updatedAt: timestamp,
      }

      touchRouteHierarchy(database, scope, timestamp)
    }

    return getRouteCatalogFromDatabase(database, scope)
  })
}

export function touchSessionStatus(scope: RequestScope, status: RunStatus) {
  return updateDatabase((database) => {
    const routeIds = parseWorkspaceId(scope.workspaceId)
    const timestamp = new Date().toISOString()
    const sessionIndex = database.sessions.findIndex(
      (entry) =>
        entry.ownerId === scope.ownerId &&
        entry.baseId === routeIds.baseId &&
        entry.episodeId === routeIds.episodeId &&
        entry.id === routeIds.sessionId,
    )

    if (sessionIndex === -1) {
      return null
    }

    database.sessions[sessionIndex] = {
      ...database.sessions[sessionIndex],
      workspaceId: scope.workspaceId,
      status,
      updatedAt: timestamp,
    }

    touchRouteHierarchy(database, scope, timestamp)

    return cloneValue(database.sessions[sessionIndex])
  })
}

export function resetRouteCatalogStore() {
  resetDatabase()
}
