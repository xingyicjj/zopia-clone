import type { ClientSession, RouteCatalogContext } from '../types'
import { buildWorkspaceIdFromRoute, parseRouteContext } from './routes'

const sessionStorageKey = 'zopia-clone-client-session'

function getApiBaseUrl() {
  return import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, '') ?? ''
}

function randomId(prefix: string) {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`
  }

  return `${prefix}-${Date.now()}`
}

function getRouteWorkspaceId() {
  if (typeof window === 'undefined') {
    return null
  }

  const route = parseRouteContext(window.location.href)
  return buildWorkspaceIdFromRoute(route)
}

function readStoredSession() {
  try {
    const raw = localStorage.getItem(sessionStorageKey)

    if (!raw) {
      return null
    }

    const parsed = JSON.parse(raw) as Partial<ClientSession>

    if (
      typeof parsed.userId === 'string' &&
      typeof parsed.token === 'string' &&
      typeof parsed.workspaceId === 'string'
    ) {
      return parsed as ClientSession
    }
  } catch {
    // Ignore malformed session payloads.
  }

  return null
}

function writeStoredSession(session: ClientSession) {
  try {
    localStorage.setItem(sessionStorageKey, JSON.stringify(session))
  } catch {
    // Ignore storage failures in restricted environments.
  }
}

function createLocalFallbackSession(): ClientSession {
  const existing = readStoredSession()

  if (existing) {
    return existing
  }

  const fallback: ClientSession = {
    userId: 'local-browser-user',
    token: '',
    workspaceId: getRouteWorkspaceId() ?? randomId('workspace'),
  }

  writeStoredSession(fallback)
  return fallback
}

async function requestServerSession() {
  const existing = readStoredSession()
  const routeWorkspaceId = getRouteWorkspaceId()
  const response = await fetch(`${getApiBaseUrl()}/api/session`, {
    method: 'GET',
    headers: {
      ...(existing ? { 'X-Zopia-User-Id': existing.userId } : {}),
      'X-Zopia-Workspace-Id': routeWorkspaceId ?? existing?.workspaceId ?? randomId('workspace'),
    },
  })

  if (!response.ok) {
    throw new Error(`Failed to create session: ${response.status}`)
  }

  const payload = (await response.json()) as {
    userId: string
    token: string
    workspaceId: string
    routeCatalog?: RouteCatalogContext
  }

  const session: ClientSession = {
    userId: payload.userId,
    token: payload.token,
    workspaceId: payload.workspaceId,
    routeCatalog: payload.routeCatalog,
  }

  writeStoredSession(session)
  return session
}

let sessionPromise: Promise<ClientSession> | null = null

export async function ensureClientSession(): Promise<ClientSession> {
  if (!sessionPromise) {
    sessionPromise = requestServerSession().catch(() => createLocalFallbackSession())
  }

  return sessionPromise
}

export async function buildAuthorizedHeaders(
  extraHeaders?: Record<string, string>,
): Promise<Record<string, string>> {
  const session = await ensureClientSession()
  const workspaceId = getRouteWorkspaceId() ?? session.workspaceId

  return {
    ...extraHeaders,
    'X-Zopia-User-Id': session.userId,
    'X-Zopia-Workspace-Id': workspaceId,
    ...(session.token ? { 'X-Zopia-Token': session.token } : {}),
  }
}
