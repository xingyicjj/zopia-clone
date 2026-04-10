import { createServer } from 'node:http'
import { createSession, resolveRequestScope } from './auth.ts'
import { getAssetJobs } from './asset-store.ts'
import { startQueueWorker } from './job-queue.ts'
import { refreshAssetJob, retryAssetJob } from './asset-pipeline.ts'
import {
  ensureRouteCatalog,
  getRouteBrowser,
  getRouteCatalog,
  renameRouteRecord,
} from './route-catalog-store.ts'
import { getSessionRuns } from './session-run-store.ts'
import { getWorkspace, getWorkspaceSnapshot, upsertWorkspace } from './workspace-store.ts'
import { runServerWorkflow } from './workflow.ts'
import type { RouteRecordKind, WorkflowInput, WorkspaceState } from '../src/types.ts'

const port = Number(process.env.PORT ?? 8787)

function writeJson(
  response: import('node:http').ServerResponse,
  statusCode: number,
  payload: unknown,
) {
  response.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers':
      'Content-Type,X-Zopia-User-Id,X-Zopia-Workspace-Id,X-Zopia-Token',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,OPTIONS',
  })
  response.end(JSON.stringify(payload))
}

async function readRequestBody(
  request: import('node:http').IncomingMessage,
): Promise<string> {
  const chunks: Buffer[] = []

  for await (const chunk of request) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk))
  }

  return Buffer.concat(chunks).toString('utf8')
}

startQueueWorker()

const server = createServer(async (request, response) => {
  if (!request.url) {
    writeJson(response, 400, { error: 'Missing request url.' })
    return
  }

  if (request.method === 'OPTIONS') {
    writeJson(response, 200, { ok: true })
    return
  }

  const url = new URL(request.url, `http://${request.headers.host ?? 'localhost'}`)

  if (url.pathname === '/health') {
    writeJson(response, 200, { ok: true, service: 'zopia-clone-api' })
    return
  }

  if (url.pathname === '/api/session' && request.method === 'GET') {
    const session = createSession(request.headers)
    const routeCatalog = ensureRouteCatalog({
      ownerId: session.userId,
      workspaceId: session.workspaceId,
    })
    writeJson(response, 200, {
      ...session,
      routeCatalog,
    })
    return
  }

  const scopeResult = resolveRequestScope(request)

  if (!scopeResult.ok) {
    writeJson(response, scopeResult.statusCode, { error: scopeResult.error })
    return
  }

  const scope = scopeResult.scope

  if (url.pathname === '/api/route-context' && request.method === 'GET') {
    writeJson(response, 200, {
      routeCatalog: getRouteCatalog(scope) ?? ensureRouteCatalog(scope),
    })
    return
  }

  if (url.pathname === '/api/route-browser' && request.method === 'GET') {
    writeJson(response, 200, {
      routeBrowser: getRouteBrowser(scope),
    })
    return
  }

  if (url.pathname === '/api/route-title' && request.method === 'PUT') {
    try {
      const rawBody = await readRequestBody(request)
      const payload = JSON.parse(rawBody) as {
        kind?: RouteRecordKind
        title?: string
      }

      if (!payload.kind || !payload.title?.trim()) {
        writeJson(response, 400, { error: 'Missing route record kind or title.' })
        return
      }

      const routeCatalog = renameRouteRecord(scope, payload.kind, payload.title)

      if (!routeCatalog) {
        writeJson(response, 404, { error: 'Route record not found.' })
        return
      }

      writeJson(response, 200, {
        routeCatalog,
        routeBrowser: getRouteBrowser(scope),
      })
      return
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Failed to update route title.'
      writeJson(response, 500, { error: message })
      return
    }
  }

  if (url.pathname === '/api/workspace' && request.method === 'GET') {
    writeJson(response, 200, {
      workspace: getWorkspace(scope),
    })
    return
  }

  if (url.pathname === '/api/session-runs' && request.method === 'GET') {
    writeJson(response, 200, {
      sessionRuns: getSessionRuns(scope),
    })
    return
  }

  if (url.pathname === '/api/session-run-detail' && request.method === 'GET') {
    const snapshotId = url.searchParams.get('snapshotId')?.trim()

    if (!snapshotId) {
      writeJson(response, 400, { error: 'Missing snapshotId query parameter.' })
      return
    }

    writeJson(response, 200, {
      snapshot: getWorkspaceSnapshot(scope, snapshotId),
    })
    return
  }

  if (url.pathname === '/api/workspace' && request.method === 'PUT') {
    try {
      const rawBody = await readRequestBody(request)
      const payload = JSON.parse(rawBody) as { workspace?: WorkspaceState }

      if (!payload.workspace) {
        writeJson(response, 400, { error: 'Missing workspace payload.' })
        return
      }

      writeJson(response, 200, {
        workspace: upsertWorkspace(payload.workspace, scope),
      })
      return
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Failed to persist workspace.'
      writeJson(response, 500, { error: message })
      return
    }
  }

  if (url.pathname === '/api/assets/status' && request.method === 'GET') {
    const ids =
      url.searchParams
        .get('ids')
        ?.split(',')
        .map((value) => value.trim())
        .filter(Boolean) ?? []

    const jobs = await Promise.all(ids.map((id) => refreshAssetJob(id, scope)))
    writeJson(response, 200, {
      jobs:
        jobs.filter(Boolean).length > 0
          ? jobs.filter(Boolean)
          : getAssetJobs(ids, scope),
    })
    return
  }

  if (url.pathname === '/api/assets/refresh' && request.method === 'POST') {
    try {
      const rawBody = await readRequestBody(request)
      const payload = JSON.parse(rawBody) as { id?: string }

      if (!payload.id) {
        writeJson(response, 400, { error: 'Missing asset job id.' })
        return
      }

      const job = await refreshAssetJob(payload.id, scope)

      if (!job) {
        writeJson(response, 404, { error: 'Asset job not found.' })
        return
      }

      writeJson(response, 200, { job })
      return
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Failed to refresh asset job.'
      writeJson(response, 500, { error: message })
      return
    }
  }

  if (url.pathname === '/api/assets/retry' && request.method === 'POST') {
    try {
      const rawBody = await readRequestBody(request)
      const payload = JSON.parse(rawBody) as { id?: string }

      if (!payload.id) {
        writeJson(response, 400, { error: 'Missing asset job id.' })
        return
      }

      const job = await retryAssetJob(payload.id, scope)

      if (!job) {
        writeJson(response, 404, { error: 'Asset job not found.' })
        return
      }

      writeJson(response, 200, { job })
      return
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Failed to retry asset job.'
      writeJson(response, 500, { error: message })
      return
    }
  }

  if (url.pathname === '/api/workflow/run' && request.method === 'POST') {
    try {
      const rawBody = await readRequestBody(request)
      const input = JSON.parse(rawBody) as WorkflowInput
      const result = await runServerWorkflow(input, scope)
      writeJson(response, 200, result)
      return
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Failed to process workflow request.'
      writeJson(response, 500, { error: message })
      return
    }
  }

  writeJson(response, 404, { error: 'Not found.' })
})

server.listen(port, () => {
  console.log(`zopia-clone api listening on http://localhost:${port}`)
})
