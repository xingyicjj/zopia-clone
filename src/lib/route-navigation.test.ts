import { describe, expect, test } from 'vitest'
import type { RouteCatalogBrowser, RouteContext } from '../types'
import {
  resolveAbsoluteRouteHref,
  resolveBaseRouteHref,
  resolveEpisodeRouteHref,
  resolveSessionRouteHref,
} from './route-navigation'

const route: RouteContext = {
  view: 'workspace',
  locale: 'zh',
  baseId: 'base_current',
  episodeId: 'episode_current',
  sessionId: 'session_current',
  pathname: '/zh/workspace',
  href: '/zh/workspace?base_id=base_current&episode_id=episode_current&session_id=session_current',
}

const routeBrowser: RouteCatalogBrowser = {
  bases: [
    {
      id: 'base_current',
      ownerId: 'user-1',
      title: 'Current Base',
      createdAt: '2026-04-01T00:00:00.000Z',
      updatedAt: '2026-04-01T00:00:00.000Z',
    },
    {
      id: 'base_target',
      ownerId: 'user-1',
      title: 'Target Base',
      createdAt: '2026-04-02T00:00:00.000Z',
      updatedAt: '2026-04-02T00:00:00.000Z',
    },
  ],
  episodes: [
    {
      id: 'episode_old',
      ownerId: 'user-1',
      baseId: 'base_target',
      title: 'Old Episode',
      createdAt: '2026-04-03T00:00:00.000Z',
      updatedAt: '2026-04-03T00:00:00.000Z',
    },
    {
      id: 'episode_latest',
      ownerId: 'user-1',
      baseId: 'base_target',
      title: 'Latest Episode',
      createdAt: '2026-04-04T00:00:00.000Z',
      updatedAt: '2026-04-04T00:00:00.000Z',
    },
  ],
  sessions: [
    {
      id: 'session_old',
      ownerId: 'user-1',
      baseId: 'base_target',
      episodeId: 'episode_latest',
      workspaceId: 'base_target:episode_latest:session_old',
      title: 'Old Session',
      status: 'idle',
      createdAt: '2026-04-05T00:00:00.000Z',
      updatedAt: '2026-04-05T00:00:00.000Z',
    },
    {
      id: 'session_latest',
      ownerId: 'user-1',
      baseId: 'base_target',
      episodeId: 'episode_latest',
      workspaceId: 'base_target:episode_latest:session_latest',
      title: 'Latest Session',
      status: 'succeeded',
      createdAt: '2026-04-06T00:00:00.000Z',
      updatedAt: '2026-04-06T00:00:00.000Z',
    },
    {
      id: 'session_episode_target',
      ownerId: 'user-1',
      baseId: 'base_current',
      episodeId: 'episode_target',
      workspaceId: 'base_current:episode_target:session_episode_target',
      title: 'Episode Session',
      status: 'running',
      createdAt: '2026-04-07T00:00:00.000Z',
      updatedAt: '2026-04-07T00:00:00.000Z',
    },
  ],
}

describe('route-navigation', () => {
  test('resolves the newest episode and session when opening a base', () => {
    expect(resolveBaseRouteHref(route, routeBrowser, 'base_target')).toBe(
      '/zh/workspace?base_id=base_target&episode_id=episode_latest&session_id=session_latest',
    )
  })

  test('resolves the newest session when opening an episode', () => {
    expect(resolveEpisodeRouteHref(route, routeBrowser, 'episode_target')).toBe(
      '/zh/workspace?base_id=base_current&episode_id=episode_target&session_id=session_episode_target',
    )
  })

  test('keeps the current base and episode when opening a session', () => {
    expect(resolveSessionRouteHref(route, 'session_manual')).toBe(
      '/zh/workspace?base_id=base_current&episode_id=episode_current&session_id=session_manual',
    )
  })

  test('builds an absolute copy-link url', () => {
    expect(resolveAbsoluteRouteHref(route, 'https://zopia.ai')).toBe(
      'https://zopia.ai/zh/workspace?base_id=base_current&episode_id=episode_current&session_id=session_current',
    )
  })
})
