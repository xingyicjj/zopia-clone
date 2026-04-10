import type { RouteCatalogBrowser, RouteCatalogContext, RouteRecordKind } from '../types'
import { buildAuthorizedHeaders } from './session'

function getApiBaseUrl() {
  return import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, '') ?? ''
}

export async function updateRouteTitle(kind: RouteRecordKind, title: string) {
  const response = await fetch(`${getApiBaseUrl()}/api/route-title`, {
    method: 'PUT',
    headers: {
      ...(await buildAuthorizedHeaders()),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      kind,
      title,
    }),
  })

  if (!response.ok) {
    throw new Error(`Route title request failed: ${response.status}`)
  }

  const payload = (await response.json()) as {
    routeCatalog?: RouteCatalogContext | null
    routeBrowser?: RouteCatalogBrowser | null
  }

  return {
    routeCatalog: payload.routeCatalog ?? null,
    routeBrowser: payload.routeBrowser ?? {
      bases: [],
      episodes: [],
      sessions: [],
    },
  }
}
