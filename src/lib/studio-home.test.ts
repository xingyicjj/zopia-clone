import { describe, expect, test } from 'vitest'
import type { RouteCatalogBrowser, RouteContext, SessionRecord } from '../types'
import {
  buildShowcaseBackground,
  getFallbackProjectsForHome,
  getRecentSessionsForHome,
} from './studio-home'

const route: RouteContext = {
  view: 'home',
  locale: 'en',
  baseId: 'base_alpha',
  episodeId: 'episode_alpha',
  sessionId: 'session_current',
  pathname: '/en/home',
  href: '/en/home?base_id=base_alpha&episode_id=episode_alpha&session_id=session_current',
}

function makeSession(
  id: string,
  title: string,
  updatedAt: string,
  baseId = 'base_alpha',
  episodeId = 'episode_alpha',
): SessionRecord {
  return {
    id,
    ownerId: 'owner_1',
    baseId,
    episodeId,
    workspaceId: `workspace_${id}`,
    title,
    status: 'idle',
    createdAt: '2026-04-01T00:00:00.000Z',
    updatedAt,
  }
}

describe('studio-home derivation helpers', () => {
  test('filters + sorts + limits recent sessions for current route', () => {
    const routeBrowser: RouteCatalogBrowser = {
      bases: [],
      episodes: [],
      sessions: [
        makeSession('s1', 'A', '2026-04-08T10:00:00.000Z'),
        makeSession('s2', 'B', '2026-04-10T10:00:00.000Z'),
        makeSession('s3', 'C', '2026-04-09T10:00:00.000Z'),
        makeSession('s4', 'D', '2026-04-07T10:00:00.000Z'),
        makeSession('s5', 'E', '2026-04-06T10:00:00.000Z'),
        makeSession('other', 'X', '2026-04-12T10:00:00.000Z', 'base_other', 'episode_other'),
      ],
    }

    const result = getRecentSessionsForHome(route, routeBrowser, 4)
    expect(result.map((session) => session.id)).toEqual(['s2', 's3', 's1', 's4'])
  })

  test('fills fallback cards up to target and de-duplicates by title', () => {
    const recent = [makeSession('s1', 'Moonlight Archive', '2026-04-10T10:00:00.000Z')]
    const fallback = [
      { title: 'Moonlight Archive', status: 'Draft', updatedAt: 'Edited 2 days ago' },
      { title: 'Neon Alley Cut', status: 'Queued', updatedAt: 'Edited 3 days ago' },
      { title: 'Golden Corridor', status: 'Ready', updatedAt: 'Edited 4 days ago' },
      { title: 'Blue Harbor Teaser', status: 'Preview', updatedAt: 'Edited 5 days ago' },
    ] as const

    const result = getFallbackProjectsForHome(recent, fallback, 4)
    expect(result).toHaveLength(3)
    expect(result.map((item) => item.title)).toEqual([
      'Neon Alley Cut',
      'Golden Corridor',
      'Blue Harbor Teaser',
    ])
  })

  test('builds deterministic seeded showcase background', () => {
    const css = buildShowcaseBackground('My Phone From 2050')
    expect(css).toContain('linear-gradient(175deg')
    expect(css).toContain('picsum.photos/seed/my-phone-from-2050/900/1200')
  })
})
