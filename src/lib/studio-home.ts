import type { RouteCatalogBrowser, RouteContext, SessionRecord } from '../types'

export type HomeFallbackProject = {
  title: string
  status: string
  updatedAt: string
}

export function getRecentSessionsForHome(
  route: RouteContext,
  routeBrowser?: RouteCatalogBrowser,
  limit = 4,
): SessionRecord[] {
  return (routeBrowser?.sessions ?? [])
    .filter((session) => session.baseId === route.baseId && session.episodeId === route.episodeId)
    .sort((left, right) => Date.parse(right.updatedAt) - Date.parse(left.updatedAt))
    .slice(0, limit)
}

export function getFallbackProjectsForHome(
  recentSessions: SessionRecord[],
  fallbackProjects: readonly HomeFallbackProject[],
  targetCount = 4,
): HomeFallbackProject[] {
  return fallbackProjects
    .filter((item) => !recentSessions.some((session) => session.title === item.title))
    .slice(0, Math.max(0, targetCount - recentSessions.length))
}

export function buildShowcaseBackground(title: string) {
  const seed = encodeURIComponent(title.toLowerCase().replace(/\s+/g, '-'))
  return `linear-gradient(175deg, rgba(4, 7, 13, 0.08), rgba(4, 7, 13, 0.4)), url("https://picsum.photos/seed/${seed}/900/1200")`
}
