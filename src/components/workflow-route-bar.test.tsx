import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test, vi } from 'vitest'
import { WorkflowRouteBar } from './workflow-route-bar'

describe('WorkflowRouteBar', () => {
  test('renders route titles and recent session titles', () => {
    render(
      <WorkflowRouteBar
        route={{
          view: 'workspace',
          locale: 'zh',
          baseId: 'base_demo',
          episodeId: 'episode_alpha',
          sessionId: 'session_beta',
          pathname: '/zh/workspace',
          href: '/zh/workspace?base_id=base_demo&episode_id=episode_alpha&session_id=session_beta',
        }}
        routeCatalog={{
          base: {
            id: 'base_demo',
            ownerId: 'user-1',
            title: '品牌项目',
            createdAt: '2026-04-09T00:00:00.000Z',
            updatedAt: '2026-04-09T00:00:00.000Z',
          },
          episode: {
            id: 'episode_alpha',
            ownerId: 'user-1',
            baseId: 'base_demo',
            title: '第 1 集',
            createdAt: '2026-04-09T00:00:00.000Z',
            updatedAt: '2026-04-09T00:00:00.000Z',
          },
          session: {
            id: 'session_beta',
            ownerId: 'user-1',
            baseId: 'base_demo',
            episodeId: 'episode_alpha',
            workspaceId: 'base_demo:episode_alpha:session_beta',
            title: '版本 A',
            status: 'idle',
            createdAt: '2026-04-09T00:00:00.000Z',
            updatedAt: '2026-04-09T00:00:00.000Z',
          },
        }}
        routeCatalogReady
        routeBrowserReady
        routeBrowser={{
          bases: [],
          episodes: [],
          sessions: [
            {
              id: 'session_beta',
              ownerId: 'user-1',
              baseId: 'base_demo',
              episodeId: 'episode_alpha',
              workspaceId: 'base_demo:episode_alpha:session_beta',
              title: '版本 A',
              status: 'idle',
              createdAt: '2026-04-09T00:00:00.000Z',
              updatedAt: '2026-04-09T00:00:00.000Z',
            },
            {
              id: 'session_gamma',
              ownerId: 'user-1',
              baseId: 'base_demo',
              episodeId: 'episode_alpha',
              workspaceId: 'base_demo:episode_alpha:session_gamma',
              title: '版本 B',
              status: 'succeeded',
              createdAt: '2026-04-09T00:00:00.000Z',
              updatedAt: '2026-04-09T00:00:01.000Z',
            },
          ],
        }}
        onOpenBase={vi.fn()}
        onOpenEpisode={vi.fn()}
        onOpenSession={vi.fn()}
        onRenameRoute={vi.fn()}
        onNewBase={vi.fn()}
        onNewSession={vi.fn()}
        onNewEpisode={vi.fn()}
        onCopyLink={vi.fn()}
      />,
    )

    expect(screen.getByLabelText('基座名称')).toHaveValue('品牌项目')
    expect(screen.getByLabelText('会话名称')).toHaveValue('版本 A')
    expect(screen.getByRole('option', { name: '版本 B' })).toBeInTheDocument()
  })

  test('submits renamed session title', async () => {
    const user = userEvent.setup()
    const onRenameRoute = vi.fn()

    render(
      <WorkflowRouteBar
        route={{
          view: 'workspace',
          locale: 'zh',
          baseId: 'base_demo',
          episodeId: 'episode_alpha',
          sessionId: 'session_beta',
          pathname: '/zh/workspace',
          href: '/zh/workspace?base_id=base_demo&episode_id=episode_alpha&session_id=session_beta',
        }}
        routeCatalog={{
          base: {
            id: 'base_demo',
            ownerId: 'user-1',
            title: '品牌项目',
            createdAt: '2026-04-09T00:00:00.000Z',
            updatedAt: '2026-04-09T00:00:00.000Z',
          },
          episode: {
            id: 'episode_alpha',
            ownerId: 'user-1',
            baseId: 'base_demo',
            title: '第 1 集',
            createdAt: '2026-04-09T00:00:00.000Z',
            updatedAt: '2026-04-09T00:00:00.000Z',
          },
          session: {
            id: 'session_beta',
            ownerId: 'user-1',
            baseId: 'base_demo',
            episodeId: 'episode_alpha',
            workspaceId: 'base_demo:episode_alpha:session_beta',
            title: '版本 A',
            status: 'idle',
            createdAt: '2026-04-09T00:00:00.000Z',
            updatedAt: '2026-04-09T00:00:00.000Z',
          },
        }}
        routeCatalogReady
        routeBrowserReady
        routeBrowser={{ bases: [], episodes: [], sessions: [] }}
        onOpenBase={vi.fn()}
        onOpenEpisode={vi.fn()}
        onOpenSession={vi.fn()}
        onRenameRoute={onRenameRoute}
        onNewBase={vi.fn()}
        onNewSession={vi.fn()}
        onNewEpisode={vi.fn()}
        onCopyLink={vi.fn()}
      />,
    )

    const sessionInput = screen.getByLabelText('会话名称')

    await user.clear(sessionInput)
    await user.type(sessionInput, '正式版')
    await user.click(screen.getAllByRole('button', { name: '保存名称' })[2])

    expect(onRenameRoute).toHaveBeenCalledWith('session', '正式版')
  })
})
