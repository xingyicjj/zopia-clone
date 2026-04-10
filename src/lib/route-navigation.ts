import type { RouteCatalogBrowser, RouteContext } from '../types'
import { buildCatalogRoute, createRouteId } from './routes'

export function resolveBaseRouteHref(
  route: Pick<RouteContext, 'locale' | 'view'>,
  routeBrowser: RouteCatalogBrowser,
  baseId: string,
) {
  const nextEpisodeId =
    routeBrowser.episodes
      .filter((episode) => episode.baseId === baseId)
      .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt))[0]?.id ??
    createRouteId('episode')
  const nextSessionId =
    routeBrowser.sessions
      .filter((session) => session.baseId === baseId && session.episodeId === nextEpisodeId)
      .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt))[0]?.id ??
    createRouteId('session')

  return buildCatalogRoute(route, {
    baseId,
    episodeId: nextEpisodeId,
    sessionId: nextSessionId,
  }).href
}

export function resolveEpisodeRouteHref(
  route: Pick<RouteContext, 'locale' | 'baseId' | 'view'>,
  routeBrowser: RouteCatalogBrowser,
  episodeId: string,
) {
  const nextSessionId =
    routeBrowser.sessions
      .filter((session) => session.baseId === route.baseId && session.episodeId === episodeId)
      .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt))[0]?.id ??
    createRouteId('session')

  return buildCatalogRoute(route, {
    baseId: route.baseId,
    episodeId,
    sessionId: nextSessionId,
  }).href
}

export function resolveSessionRouteHref(
  route: Pick<RouteContext, 'locale' | 'baseId' | 'episodeId' | 'view'>,
  sessionId: string,
) {
  return buildCatalogRoute(route, {
    baseId: route.baseId,
    episodeId: route.episodeId,
    sessionId,
  }).href
}

export function resolveAbsoluteRouteHref(route: Pick<RouteContext, 'href'>, origin: string) {
  return new URL(route.href, origin).toString()
}
