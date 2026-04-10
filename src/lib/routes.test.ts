import { describe, expect, test } from 'vitest'
import {
  buildLocaleRoute,
  buildNextEpisodeRoute,
  buildNextSessionRoute,
  buildRouteHref,
  buildViewRoute,
  buildWorkspaceIdFromRoute,
  parseRouteContext,
} from './routes'

describe('routes', () => {
  test('parses an explicit base route', () => {
    const route = parseRouteContext(
      'https://example.com/zh/base/base_demo?episode_id=episode_001&session_id=session_002',
    )

    expect(route.baseId).toBe('base_demo')
    expect(route.episodeId).toBe('episode_001')
    expect(route.sessionId).toBe('session_002')
    expect(route.view).toBe('workspace')
    expect(route.href).toBe(
      '/zh/workspace?base_id=base_demo&episode_id=episode_001&session_id=session_002',
    )
    expect(buildWorkspaceIdFromRoute(route)).toBe(
      'base_demo:episode_001:session_002',
    )
  })

  test('builds sibling episode and session routes', () => {
    const route = parseRouteContext(
      buildRouteHref({
        locale: 'zh',
        baseId: 'base_demo',
        episodeId: 'episode_001',
        sessionId: 'session_001',
      }),
    )

    const nextSession = buildNextSessionRoute(route)
    const nextEpisode = buildNextEpisodeRoute(route)

    expect(nextSession.baseId).toBe(route.baseId)
    expect(nextSession.episodeId).toBe(route.episodeId)
    expect(nextSession.sessionId).not.toBe(route.sessionId)

    expect(nextEpisode.baseId).toBe(route.baseId)
    expect(nextEpisode.episodeId).not.toBe(route.episodeId)
    expect(nextEpisode.sessionId).not.toBe(route.sessionId)
  })

  test('builds a non-workspace view route without changing workspace ids', () => {
    const route = parseRouteContext(
      'https://example.com/zh/base/base_demo?episode_id=episode_001&session_id=session_002',
    )

    const homeRoute = buildViewRoute(route, 'home')

    expect(homeRoute.view).toBe('home')
    expect(homeRoute.baseId).toBe(route.baseId)
    expect(homeRoute.episodeId).toBe(route.episodeId)
    expect(homeRoute.sessionId).toBe(route.sessionId)
    expect(homeRoute.href).toBe(
      '/zh/home?base_id=base_demo&episode_id=episode_001&session_id=session_002',
    )
  })

  test('parses newly added product views', () => {
    const route = parseRouteContext(
      'https://example.com/zh/seedance?base_id=base_demo&episode_id=episode_001&session_id=session_002',
    )

    expect(route.view).toBe('seedance')
    expect(buildViewRoute(route, 'download').href).toBe(
      '/zh/download?base_id=base_demo&episode_id=episode_001&session_id=session_002',
    )
    expect(buildViewRoute(route, 'openclaw').href).toBe(
      '/zh/openclaw?base_id=base_demo&episode_id=episode_001&session_id=session_002',
    )
  })

  test('switches locale without changing workspace ids or view', () => {
    const route = parseRouteContext(
      'https://example.com/zh/projects?base_id=base_demo&episode_id=episode_001&session_id=session_002',
    )

    const englishRoute = buildLocaleRoute(route, 'en')

    expect(englishRoute.locale).toBe('en')
    expect(englishRoute.view).toBe('projects')
    expect(englishRoute.baseId).toBe('base_demo')
    expect(englishRoute.episodeId).toBe('episode_001')
    expect(englishRoute.sessionId).toBe('session_002')
    expect(englishRoute.href).toBe(
      '/en/projects?base_id=base_demo&episode_id=episode_001&session_id=session_002',
    )
  })
})
