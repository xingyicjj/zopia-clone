import type { RouteCatalogBrowser } from '../types'
import { buildAuthorizedHeaders } from './session'

function getApiBaseUrl() {
  return import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, '') ?? ''
}

export async function loadRouteBrowser() {
  const response = await fetch(`${getApiBaseUrl()}/api/route-browser`, {
    method: 'GET',
    headers: await buildAuthorizedHeaders(),
  })

  if (!response.ok) {
    throw new Error(`Route browser request failed: ${response.status}`)
  }

  const payload = (await response.json()) as { routeBrowser?: RouteCatalogBrowser | null }
  return (
    payload.routeBrowser ?? {
      bases: [],
      episodes: [],
      sessions: [],
    }
  )
}
