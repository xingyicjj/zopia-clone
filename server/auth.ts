import { createHmac, randomUUID } from 'node:crypto'

export interface RequestScope {
  ownerId: string
  workspaceId: string
}

const authSecret = process.env.ZOPIA_AUTH_SECRET ?? 'zopia-local-dev-secret'

function signToken(userId: string) {
  return createHmac('sha256', authSecret).update(userId).digest('hex')
}

export function createSession(headers: import('node:http').IncomingHttpHeaders) {
  const existingUserId = headers['x-zopia-user-id']
  const existingWorkspaceId = headers['x-zopia-workspace-id']
  const userId =
    typeof existingUserId === 'string' && existingUserId.trim()
      ? existingUserId
      : `user-${randomUUID()}`
  const workspaceId =
    typeof existingWorkspaceId === 'string' && existingWorkspaceId.trim()
      ? existingWorkspaceId
      : `workspace-${randomUUID()}`

  return {
    userId,
    workspaceId,
    token: signToken(userId),
  }
}

export function resolveRequestScope(
  request: import('node:http').IncomingMessage,
):
  | { ok: true; scope: RequestScope }
  | { ok: false; statusCode: number; error: string } {
  const userId = request.headers['x-zopia-user-id']
  const workspaceId = request.headers['x-zopia-workspace-id']
  const token = request.headers['x-zopia-token']

  if (typeof userId !== 'string' || !userId.trim()) {
    return {
      ok: false,
      statusCode: 401,
      error: 'Missing X-Zopia-User-Id header.',
    }
  }

  if (typeof workspaceId !== 'string' || !workspaceId.trim()) {
    return {
      ok: false,
      statusCode: 400,
      error: 'Missing X-Zopia-Workspace-Id header.',
    }
  }

  if (typeof token !== 'string' || token !== signToken(userId)) {
    return {
      ok: false,
      statusCode: 401,
      error: 'Invalid X-Zopia-Token header.',
    }
  }

  return {
    ok: true,
    scope: {
      ownerId: userId,
      workspaceId,
    },
  }
}
