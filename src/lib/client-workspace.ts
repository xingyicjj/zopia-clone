import type { WorkspaceState } from '../types'
import { buildAuthorizedHeaders } from './session'

function getApiBaseUrl() {
  return import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, '') ?? ''
}

async function readWorkspaceResponse(path: string, init?: RequestInit) {
  const baseHeaders = await buildAuthorizedHeaders()
  const response = await fetch(`${getApiBaseUrl()}${path}`, {
    ...init,
    headers: {
      ...baseHeaders,
      ...(init?.headers ?? {}),
    },
  })

  if (!response.ok) {
    throw new Error(`Workspace request failed: ${response.status}`)
  }

  return (await response.json()) as { workspace?: WorkspaceState | null }
}

export async function loadRemoteWorkspace() {
  const payload = await readWorkspaceResponse('/api/workspace')
  return payload.workspace ?? null
}

export async function saveRemoteWorkspace(workspace: WorkspaceState) {
  await readWorkspaceResponse('/api/workspace', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ workspace }),
  })
}
