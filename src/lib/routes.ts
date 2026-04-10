import type { AppView, RouteContext } from '../types'

const defaultLocale = 'zh'
const supportedLocales = new Set(['zh', 'en'])
const defaultView: AppView = 'workspace'
const appViews: AppView[] = [
  'home',
  'download',
  'openclaw',
  'seedance',
  'projects',
  'assets',
  'characters',
  'workspace',
]
const pathToView = new Map<string, AppView>([
  ['home', 'home'],
  ['download', 'download'],
  ['openclaw', 'openclaw'],
  ['seedance', 'seedance'],
  ['projects', 'projects'],
  ['assets', 'assets'],
  ['characters', 'characters'],
  ['workspace', 'workspace'],
])
const viewToPath: Record<AppView, string> = {
  home: 'home',
  download: 'download',
  openclaw: 'openclaw',
  seedance: 'seedance',
  projects: 'projects',
  assets: 'assets',
  characters: 'characters',
  workspace: 'workspace',
}

export function createRouteId(prefix: string) {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`
  }

  return `${prefix}_${Date.now().toString(36)}`
}

function normalizePathname(pathname: string) {
  const cleaned = pathname.replace(/\/+$/, '')
  return cleaned || '/'
}

export function parseRouteContext(input?: string | URL): RouteContext {
  const fallbackBase =
    typeof window !== 'undefined' ? window.location.origin || 'http://localhost' : 'http://localhost'
  const url =
    input instanceof URL
      ? new URL(input.toString())
      : new URL(
          input ?? (typeof window !== 'undefined' ? window.location.href : 'http://localhost/'),
          fallbackBase,
        )
  const normalizedPath = normalizePathname(url.pathname)
  const segments = normalizedPath.split('/').filter(Boolean)
  const requestedView = url.searchParams.get('view')?.trim() as AppView | null
  const firstSegment = segments[0]
  const hasLocalePrefix = supportedLocales.has(firstSegment)
  const locale = hasLocalePrefix ? firstSegment : defaultLocale
  const viewSegment = hasLocalePrefix ? segments[1] : segments[0]
  const legacyBaseView = viewSegment === 'base'
  const viewFromPath = viewSegment ? pathToView.get(viewSegment) : undefined
  const viewFromQuery = requestedView && appViews.includes(requestedView) ? requestedView : null
  const view = (() => {
    if (viewFromPath) {
      return viewFromPath
    }

    if (legacyBaseView) {
      return viewFromQuery ?? 'workspace'
    }

    if (viewFromQuery) {
      return viewFromQuery
    }

    if (hasLocalePrefix && segments.length === 1) {
      return 'home'
    }

    return defaultView
  })()
  const legacyBaseId = legacyBaseView ? segments[(hasLocalePrefix ? 2 : 1)] : undefined
  const baseId = url.searchParams.get('base_id')?.trim() || legacyBaseId || createRouteId('base')
  const episodeId = url.searchParams.get('episode_id')?.trim() || createRouteId('episode')
  const sessionId = url.searchParams.get('session_id')?.trim() || createRouteId('session')
  const href = buildRouteHref({
    view,
    locale,
    baseId,
    episodeId,
    sessionId,
  })
  const pathname = href.split('?')[0] || `/${locale}/${viewToPath[view]}`

  return {
    view,
    locale,
    baseId,
    episodeId,
    sessionId,
    pathname,
    href,
  }
}

export function buildRouteHref(route: {
  view?: AppView
  locale?: string
  baseId: string
  episodeId: string
  sessionId: string
}) {
  const url = new URL('http://localhost')
  const view = route.view ?? defaultView
  const routePath = viewToPath[view]
  url.pathname = `/${route.locale ?? defaultLocale}/${routePath}`
  url.searchParams.set('base_id', route.baseId)
  url.searchParams.set('episode_id', route.episodeId)
  url.searchParams.set('session_id', route.sessionId)
  return `${url.pathname}${url.search}`
}

export function buildWorkspaceIdFromRoute(route: Pick<RouteContext, 'baseId' | 'episodeId' | 'sessionId'>) {
  return `${route.baseId}:${route.episodeId}:${route.sessionId}`
}

export function buildNextSessionRoute(route: RouteContext): RouteContext {
  return parseRouteContext(
    buildRouteHref({
      view: route.view,
      locale: route.locale,
      baseId: route.baseId,
      episodeId: route.episodeId,
      sessionId: createRouteId('session'),
    }),
  )
}

export function buildNextEpisodeRoute(route: RouteContext): RouteContext {
  return parseRouteContext(
    buildRouteHref({
      view: route.view,
      locale: route.locale,
      baseId: route.baseId,
      episodeId: createRouteId('episode'),
      sessionId: createRouteId('session'),
    }),
  )
}

export function buildNextBaseRoute(route: Pick<RouteContext, 'locale' | 'view'>): RouteContext {
  return parseRouteContext(
    buildRouteHref({
      view: route.view,
      locale: route.locale,
      baseId: createRouteId('base'),
      episodeId: createRouteId('episode'),
      sessionId: createRouteId('session'),
    }),
  )
}

export function buildCatalogRoute(route: Pick<RouteContext, 'locale' | 'view'>, next: {
  baseId: string
  episodeId: string
  sessionId: string
}) {
  return parseRouteContext(
    buildRouteHref({
      view: route.view,
      locale: route.locale,
      baseId: next.baseId,
      episodeId: next.episodeId,
      sessionId: next.sessionId,
    }),
  )
}

export function getRouteLabel(value: string) {
  return value.replace(/^[^_:-]+[_:-]?/, '')
}

export function buildViewRoute(route: RouteContext, view: AppView) {
  return parseRouteContext(
    buildRouteHref({
      view,
      locale: route.locale,
      baseId: route.baseId,
      episodeId: route.episodeId,
      sessionId: route.sessionId,
    }),
  )
}

export function buildLocaleRoute(route: RouteContext, locale: 'zh' | 'en') {
  return parseRouteContext(
    buildRouteHref({
      view: route.view,
      locale,
      baseId: route.baseId,
      episodeId: route.episodeId,
      sessionId: route.sessionId,
    }),
  )
}
