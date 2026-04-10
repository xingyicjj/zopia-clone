import type { ProjectSnapshot, SessionRunRecord } from '../types'
import { buildAuthorizedHeaders } from './session'

function getApiBaseUrl() {
  return import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, '') ?? ''
}

export async function loadSessionRuns() {
  const response = await fetch(`${getApiBaseUrl()}/api/session-runs`, {
    method: 'GET',
    headers: await buildAuthorizedHeaders(),
  })

  if (!response.ok) {
    throw new Error(`Session runs request failed: ${response.status}`)
  }

  const payload = (await response.json()) as { sessionRuns?: SessionRunRecord[] | null }
  return payload.sessionRuns ?? []
}

export async function loadSessionRunDetail(snapshotId: string) {
  const query = new URLSearchParams({ snapshotId }).toString()
  const response = await fetch(`${getApiBaseUrl()}/api/session-run-detail?${query}`, {
    method: 'GET',
    headers: await buildAuthorizedHeaders(),
  })

  if (!response.ok) {
    throw new Error(`Session run detail request failed: ${response.status}`)
  }

  const payload = (await response.json()) as { snapshot?: ProjectSnapshot | null }
  return payload.snapshot ?? null
}
