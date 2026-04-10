import { beforeEach, describe, expect, test } from 'vitest'
import {
  ensureRouteCatalog,
  getRouteBrowser,
  getRouteCatalog,
  renameRouteRecord,
  resetRouteCatalogStore,
  touchSessionStatus,
} from './route-catalog-store'

const scope = {
  ownerId: 'catalog-user',
  workspaceId: 'base_demo:episode_alpha:session_beta',
}

describe('route-catalog-store', () => {
  beforeEach(() => {
    resetRouteCatalogStore()
  })

  test('creates base, episode and session records from workspace id', () => {
    const catalog = ensureRouteCatalog(scope)

    expect(catalog.base.id).toBe('base_demo')
    expect(catalog.episode.baseId).toBe('base_demo')
    expect(catalog.session.episodeId).toBe('episode_alpha')
    expect(catalog.session.workspaceId).toBe(scope.workspaceId)
    expect(catalog.session.title).toBe('beta')
  })

  test('updates session status after workflow activity', () => {
    ensureRouteCatalog(scope)
    touchSessionStatus(scope, 'running')
    touchSessionStatus(scope, 'succeeded')

    expect(getRouteCatalog(scope)?.session.status).toBe('succeeded')
  })

  test('lists route browser collections sorted by recent activity', () => {
    ensureRouteCatalog(scope)
    ensureRouteCatalog({
      ownerId: scope.ownerId,
      workspaceId: 'base_second:episode_gamma:session_theta',
    })
    touchSessionStatus(
      {
        ownerId: scope.ownerId,
        workspaceId: 'base_second:episode_gamma:session_theta',
      },
      'running',
    )

    const browser = getRouteBrowser(scope)

    expect(browser.bases.map((entry) => entry.id)).toEqual(['base_second', 'base_demo'])
    expect(browser.episodes.some((entry) => entry.id === 'episode_alpha')).toBe(true)
    expect(browser.sessions.some((entry) => entry.id === 'session_beta')).toBe(true)
  })

  test('renames base, episode and session titles', () => {
    ensureRouteCatalog(scope)

    renameRouteRecord(scope, 'base', '品牌项目')
    renameRouteRecord(scope, 'episode', '第 1 集')
    const catalog = renameRouteRecord(scope, 'session', '版本 A')

    expect(catalog?.base.title).toBe('品牌项目')
    expect(catalog?.episode.title).toBe('第 1 集')
    expect(catalog?.session.title).toBe('版本 A')

    const browser = getRouteBrowser(scope)
    expect(browser.bases[0]?.title).toBe('品牌项目')
    expect(browser.episodes[0]?.title).toBe('第 1 集')
    expect(browser.sessions[0]?.title).toBe('版本 A')
  })
})
