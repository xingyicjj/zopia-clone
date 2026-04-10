import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test, vi } from 'vitest'
import type { RouteCatalogBrowser, RouteCatalogContext, RouteContext } from '../types'
import { StudioHomePanel } from './studio-shell'

const route: RouteContext = {
  view: 'home',
  locale: 'en',
  baseId: 'base_alpha',
  episodeId: 'episode_alpha',
  sessionId: 'session_alpha',
  pathname: '/en/home',
  href: '/en/home?base_id=base_alpha&episode_id=episode_alpha&session_id=session_alpha',
}

const routeCatalog: RouteCatalogContext = {
  base: {
    id: 'base_alpha',
    ownerId: 'owner_1',
    title: 'Chronicle Lab',
    createdAt: '2026-04-08T10:00:00.000Z',
    updatedAt: '2026-04-10T08:00:00.000Z',
  },
  episode: {
    id: 'episode_alpha',
    ownerId: 'owner_1',
    baseId: 'base_alpha',
    title: 'Episode One',
    createdAt: '2026-04-08T10:00:00.000Z',
    updatedAt: '2026-04-10T08:00:00.000Z',
  },
  session: {
    id: 'session_alpha',
    ownerId: 'owner_1',
    baseId: 'base_alpha',
    episodeId: 'episode_alpha',
    workspaceId: 'workspace_alpha',
    title: 'The 2050 Phone',
    status: 'succeeded',
    createdAt: '2026-04-08T10:00:00.000Z',
    updatedAt: '2026-04-10T08:00:00.000Z',
  },
}

const routeBrowser: RouteCatalogBrowser = {
  bases: [routeCatalog.base],
  episodes: [routeCatalog.episode],
  sessions: [
    routeCatalog.session,
    {
      id: 'session_beta',
      ownerId: 'owner_1',
      baseId: 'base_alpha',
      episodeId: 'episode_alpha',
      workspaceId: 'workspace_beta',
      title: 'Office Cultivation Sect',
      status: 'running',
      createdAt: '2026-04-07T10:00:00.000Z',
      updatedAt: '2026-04-09T08:00:00.000Z',
    },
    {
      id: 'session_gamma',
      ownerId: 'owner_1',
      baseId: 'base_alpha',
      episodeId: 'episode_alpha',
      workspaceId: 'workspace_gamma',
      title: 'Cold Fortress',
      status: 'idle',
      createdAt: '2026-04-06T10:00:00.000Z',
      updatedAt: '2026-04-08T08:00:00.000Z',
    },
  ],
}

describe('StudioHomePanel', () => {
  test('renders the logged-in Zopia style home structure', () => {
    render(
      <StudioHomePanel
        activeView="home"
        locale="en"
        idea=""
        canRun
        route={route}
        routeCatalog={routeCatalog}
        routeBrowser={routeBrowser}
        onIdeaChange={vi.fn()}
        onRun={vi.fn()}
        onOpenBase={vi.fn()}
        onOpenEpisode={vi.fn()}
        onOpenSession={vi.fn()}
        onNavigateView={vi.fn()}
        onNewBase={vi.fn()}
        onNewSession={vi.fn()}
        onNewEpisode={vi.fn()}
        onSwitchLocale={vi.fn()}
      />,
    )

    expect(screen.getByText('Top up & subscribe to get bonus points')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Zopia, Your Personal AI Film Studio.' })).toBeInTheDocument()
    expect(screen.getByPlaceholderText('Enter your idea or a script')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Upload Script' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Upload Storyboard' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Kling O3' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Create' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Recent Projects' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'View All >' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /New Project/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Showcase' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Featured' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Children\'s Story' })).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: 'Try This' }).length).toBeGreaterThan(3)
  })

  test('routes home actions through the expected callbacks', async () => {
    const user = userEvent.setup()
    const onIdeaChange = vi.fn()
    const onRun = vi.fn()
    const onOpenSession = vi.fn()
    const onNavigateView = vi.fn()
    const onNewSession = vi.fn()

    render(
      <StudioHomePanel
        activeView="home"
        locale="en"
        idea=""
        canRun
        route={route}
        routeCatalog={routeCatalog}
        routeBrowser={routeBrowser}
        onIdeaChange={onIdeaChange}
        onRun={onRun}
        onOpenBase={vi.fn()}
        onOpenEpisode={vi.fn()}
        onOpenSession={onOpenSession}
        onNavigateView={onNavigateView}
        onNewBase={vi.fn()}
        onNewSession={onNewSession}
        onNewEpisode={vi.fn()}
        onSwitchLocale={vi.fn()}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Fantasy' }))
    expect(onIdeaChange).toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: 'Create' }))
    expect(onRun).toHaveBeenCalledTimes(1)

    await user.click(screen.getByRole('button', { name: 'View All >' }))
    expect(onNavigateView).toHaveBeenCalledWith('projects')

    await user.click(screen.getByRole('button', { name: /New Project/i }))
    expect(onNewSession).toHaveBeenCalledTimes(1)

    await user.click(screen.getByRole('button', { name: /The 2050 Phone/i }))
    expect(onOpenSession).toHaveBeenCalledWith('session_alpha')
  })
})
