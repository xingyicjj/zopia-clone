import type { RouteCatalogContext } from '../types'
import { buildAuthorizedHeaders } from './session'

function getApiBaseUrl() {
  return import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, '') ?? ''
}

export async function loadRouteCatalog() {
  const response = await fetch(`${getApiBaseUrl()}/api/route-context`, {
    method: 'GET',
    headers: await buildAuthorizedHeaders(),
  })

  if (!response.ok) {
    throw new Error(`Route context request failed: ${response.status}`)
  }

  const payload = (await response.json()) as { routeCatalog?: RouteCatalogContext | null }
  return payload.routeCatalog ?? null
}
