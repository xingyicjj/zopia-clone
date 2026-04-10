import { useState } from 'react'
import { displayAgentName, displayRunStatus, formatTime, renderStatusTone } from '../lib/app-helpers'
import { getRouteLabel } from '../lib/routes'
import {
  buildShowcaseBackground,
  getFallbackProjectsForHome,
  getRecentSessionsForHome,
} from '../lib/studio-home'
import type {
  AppView,
  AppState,
  RouteCatalogBrowser,
  RouteCatalogContext,
  RouteContext,
  WorkflowStageId,
} from '../types'
import { OrchestrationCanvas } from './orchestration-canvas'

const starterPrompts = [
  {
    label: 'Apocalypse',
    prompt:
      'A reborn survivor has 15 days to turn an abandoned tower into a thermal fortress before a frozen apocalypse destroys the city.',
  },
  {
    label: 'Fantasy',
    prompt:
      'A burned-out office worker is transported into a cultivation world and wins by turning PowerPoint logic, KPI systems, and negotiation tactics into a new sect.',
  },
  {
    label: 'Wild Ideas',
    prompt:
      'A college student finds a smartphone from the year 2050 and gets rich with future knowledge, until he realizes the previous owner is his future self.',
  },
  {
    label: 'Commercial',
    prompt:
      'Create a 60-second premium automotive commercial that opens in a smart garage, escalates through city and family scenes, and ends on a sunset hero shot.',
  },
  {
    label: 'Science',
    prompt:
      'Develop a cinematic science explainer where a lone researcher visualizes cosmic weather inside a moonlit lab and ends with one impossible discovery.',
  },
]

const showcaseCategories = [
  'Featured',
  'Short Drama',
  'Advertisement',
  'Music Video',
  'Movie',
  'Animation',
  "Children's Story",
  'Science',
  'All',
] as const

const fallbackRecentProjects = [
  {
    title: 'Moonlight Archive',
    status: 'Draft',
    updatedAt: 'Edited 2 days ago',
  },
  {
    title: 'Neon Alley Cut',
    status: 'Queued',
    updatedAt: 'Edited 3 days ago',
  },
  {
    title: 'Golden Corridor',
    status: 'Ready',
    updatedAt: 'Edited 4 days ago',
  },
  {
    title: 'Blue Harbor Teaser',
    status: 'Preview',
    updatedAt: 'Edited 5 days ago',
  },
] as const

const homeShowcaseItems = [
  {
    title: 'My Phone From 2050',
    category: 'Featured',
    tag: 'Short Drama',
    description: 'Future leaks, money hacks, and a spiraling causality loop.',
    prompt:
      'A student finds a smartphone from 2050, exploits future knowledge, then realizes the sender is his future self.',
    accent:
      'linear-gradient(160deg, rgba(24, 39, 74, 0.9), rgba(17, 18, 28, 0.92)), radial-gradient(circle at top left, rgba(255, 215, 93, 0.36), transparent 32%)',
    height: 'wide',
  },
  {
    title: 'AI Drama',
    category: 'Short Drama',
    tag: 'Drama',
    description: 'A quiet performance piece inside a car and a collapsing city.',
    prompt:
      'Create an emotional short drama with a woman driving through storm-lit streets while replaying the last promise she broke.',
    accent:
      'linear-gradient(180deg, rgba(38, 28, 24, 0.9), rgba(8, 10, 14, 0.96)), radial-gradient(circle at top right, rgba(255, 204, 128, 0.25), transparent 34%)',
    height: 'medium',
  },
  {
    title: 'Moonlit Ocean',
    category: 'Movie',
    tag: 'Fantasy',
    description: 'Silver surf, impossible moonlight, and a myth waking up.',
    prompt:
      'Open on a moon-soaked ocean where a sleeping beast begins to move beneath the water line.',
    accent:
      'linear-gradient(180deg, rgba(26, 40, 67, 0.92), rgba(8, 11, 20, 0.98)), radial-gradient(circle at 60% 16%, rgba(211, 227, 255, 0.44), transparent 18%)',
    height: 'medium',
  },
  {
    title: 'Runway Corridor',
    category: 'Advertisement',
    tag: 'Fashion',
    description: 'A precise commercial walkthrough with editorial confidence.',
    prompt:
      'Generate a luxury fashion advertisement staged in a sterile corridor with a sharply dressed heroine walking into the light.',
    accent:
      'linear-gradient(180deg, rgba(75, 74, 72, 0.86), rgba(18, 19, 23, 0.96)), radial-gradient(circle at top center, rgba(255, 247, 219, 0.22), transparent 24%)',
    height: 'tall',
  },
  {
    title: 'Digital Drosophila',
    category: 'Science',
    tag: 'Specimen',
    description: 'Cold lab lighting and transhuman biotech ritual.',
    prompt:
      'Build a biotech teaser around a digital fruit fly experiment escaping the microscope stage.',
    accent:
      'linear-gradient(180deg, rgba(28, 25, 24, 0.86), rgba(10, 12, 16, 0.98)), radial-gradient(circle at top left, rgba(220, 69, 69, 0.24), transparent 24%)',
    height: 'medium',
  },
  {
    title: "Victoria's Second Life",
    category: 'Movie',
    tag: 'Period',
    description: 'A palace chamber lit like an expensive memory.',
    prompt:
      'Create a reincarnation period drama in a gold-lit palace where the heroine realizes she has lived this life before.',
    accent:
      'linear-gradient(180deg, rgba(76, 55, 36, 0.86), rgba(16, 14, 14, 0.98)), radial-gradient(circle at top right, rgba(255, 220, 182, 0.25), transparent 24%)',
    height: 'tall',
  },
  {
    title: 'Pet Tyrant',
    category: "Children's Story",
    tag: 'Cute Chaos',
    description: 'A comic close-up with tiny villain energy.',
    prompt:
      'Create a playful pet mini-drama where a smug corgi declares itself ruler of the house.',
    accent:
      'linear-gradient(180deg, rgba(95, 51, 16, 0.88), rgba(19, 12, 8, 0.98)), radial-gradient(circle at top center, rgba(255, 205, 132, 0.28), transparent 24%)',
    height: 'medium',
  },
  {
    title: 'Neon Oracle',
    category: 'Featured',
    tag: 'Portrait',
    description: 'One close-up, one gaze, and a lot of atmosphere.',
    prompt:
      'Compose a portrait-driven sci-fi teaser with a neon-lit heroine facing the camera while data storms drift behind her.',
    accent:
      'linear-gradient(180deg, rgba(21, 57, 98, 0.88), rgba(9, 11, 19, 0.98)), radial-gradient(circle at top center, rgba(83, 202, 255, 0.32), transparent 24%)',
    height: 'tall',
  },
  {
    title: 'Late Night Broadcast',
    category: 'Science',
    tag: 'Screen Glow',
    description: 'A signal appears on the largest screen in the room.',
    prompt:
      'Generate a tech thriller shot of a nighttime living room where a television suddenly shows an impossible live feed.',
    accent:
      'linear-gradient(180deg, rgba(41, 57, 82, 0.9), rgba(10, 12, 18, 0.98)), radial-gradient(circle at top right, rgba(140, 193, 255, 0.26), transparent 22%)',
    height: 'short',
  },
  {
    title: 'Desert Arrival',
    category: 'Music Video',
    tag: 'Golden Hour',
    description: 'Long lens flare and a pilgrimage into the sun.',
    prompt:
      'Create a music-video hero frame where a lone figure walks into a golden desert monument at dawn.',
    accent:
      'linear-gradient(180deg, rgba(104, 68, 20, 0.9), rgba(20, 13, 8, 0.98)), radial-gradient(circle at bottom center, rgba(255, 230, 156, 0.3), transparent 24%)',
    height: 'medium',
  },
  {
    title: 'Immortal Academy',
    category: 'Animation',
    tag: 'Legend',
    description: 'High saturation fantasy with a big ensemble feel.',
    prompt:
      'Generate a vivid fantasy animation poster for an immortal academy rising over clouds and dragons.',
    accent:
      'linear-gradient(180deg, rgba(38, 63, 130, 0.88), rgba(18, 18, 40, 0.98)), radial-gradient(circle at top left, rgba(255, 174, 91, 0.3), transparent 26%)',
    height: 'medium',
  },
  {
    title: 'Temple Return',
    category: 'Movie',
    tag: 'Period',
    description: 'Ceremony, symmetry, and a decisive entrance.',
    prompt:
      'Open a historical fantasy film with a heroine returning to a lantern-lit temple to claim her title.',
    accent:
      'linear-gradient(180deg, rgba(108, 46, 18, 0.9), rgba(18, 10, 9, 0.98)), radial-gradient(circle at top center, rgba(255, 198, 122, 0.24), transparent 28%)',
    height: 'medium',
  },
  {
    title: 'Sky Dock',
    category: 'Science',
    tag: 'Sci-Fi',
    description: 'A quiet futuristic bay with one arrival.',
    prompt:
      'Build a cinematic sci-fi establishing shot of a sky dock where a lone figure approaches a humming ship.',
    accent:
      'linear-gradient(180deg, rgba(33, 53, 86, 0.88), rgba(8, 11, 20, 0.98)), radial-gradient(circle at top right, rgba(153, 203, 255, 0.28), transparent 22%)',
    height: 'short',
  },
  {
    title: 'River Oath',
    category: 'Music Video',
    tag: 'Elegy',
    description: 'Blue-black water and a final promise.',
    prompt:
      'Create a melancholic music-video tableau on a river at dusk with one figure making an impossible vow.',
    accent:
      'linear-gradient(180deg, rgba(32, 48, 71, 0.9), rgba(8, 10, 18, 0.98)), radial-gradient(circle at bottom center, rgba(154, 184, 255, 0.2), transparent 22%)',
    height: 'short',
  },
  {
    title: 'Warehouse Pursuit',
    category: 'Short Drama',
    tag: 'Thriller',
    description: 'One corridor, one target, no room to hesitate.',
    prompt:
      'Generate a gritty short-drama frame in a dim warehouse where the protagonist spots her target for the first time.',
    accent:
      'linear-gradient(180deg, rgba(76, 56, 26, 0.88), rgba(16, 12, 10, 0.98)), radial-gradient(circle at bottom left, rgba(255, 193, 103, 0.18), transparent 22%)',
    height: 'short',
  },
  {
    title: 'First Date Reset',
    category: 'Featured',
    tag: 'Romance',
    description: 'Soft practical lights and a timeline glitch.',
    prompt:
      'Create a romantic drama poster where a couple on a first date slowly realize the evening keeps resetting.',
    accent:
      'linear-gradient(180deg, rgba(68, 44, 36, 0.88), rgba(14, 10, 12, 0.98)), radial-gradient(circle at top right, rgba(255, 216, 188, 0.24), transparent 20%)',
    height: 'short',
  },
  {
    title: 'Smoke Signal',
    category: 'Advertisement',
    tag: 'Minimal',
    description: 'A luxury object ad stripped down to one gesture.',
    prompt:
      'Produce a minimalist advertisement where a soft smoke trail reveals the product in a black void.',
    accent:
      'linear-gradient(180deg, rgba(33, 34, 42, 0.9), rgba(6, 7, 10, 0.98)), radial-gradient(circle at 50% 14%, rgba(235, 235, 255, 0.2), transparent 18%)',
    height: 'tall',
  },
] as const

export function StudioHero({
  locale,
  status,
  completedAt,
  pendingAssetCount,
}: {
  locale: string
  status: AppState['run']['status']
  completedAt?: string
  pendingAssetCount: number
}) {
  const zh = locale === 'zh'

  return (
    <header className="hero-shell">
      <div>
        <p className="eyebrow">Zopia Reference Build</p>
        <h1>{zh ? '导演工作台' : 'Director Workspace'}</h1>
        <p className="hero-copy">
          {zh
            ? '这个 Zopia 风格工作台应当像导演中控，而不只是流程演示页。入口从项目、模板和提示词开始，再进入分镜、时间线和素材。'
            : 'A Zopia-style studio should feel like a director agent, not just a workflow demo. This build keeps the local-first pipeline, but the entry experience now starts from projects, templates, and prompt seeds before dropping into storyboard, timeline, and asset work.'}
        </p>
      </div>
      <div className="hero-stats">
        <div className="stat-card">
          <span>{zh ? '运行状态' : 'Run Status'}</span>
          <strong>{displayRunStatus(status)}</strong>
        </div>
        <div className="stat-card">
          <span>{zh ? '上次完成' : 'Last Completed'}</span>
          <strong>{formatTime(completedAt)}</strong>
        </div>
        <div className="stat-card">
          <span>{zh ? '待处理素材' : 'Pending Assets'}</span>
          <strong>{pendingAssetCount}</strong>
        </div>
      </div>
    </header>
  )
}

export function StudioHomePanel({
  activeView,
  locale,
  idea,
  canRun,
  route,
  routeCatalog,
  routeBrowser,
  onIdeaChange,
  onRun,
  onOpenBase,
  onOpenEpisode,
  onOpenSession,
  onNavigateView,
  onNewBase,
  onNewSession,
  onNewEpisode,
  onSwitchLocale,
}: {
  activeView: AppView
  locale: string
  idea: string
  canRun: boolean
  route: RouteContext
  routeCatalog?: RouteCatalogContext | null
  routeBrowser?: RouteCatalogBrowser
  onIdeaChange: (value: string) => void
  onRun: () => void
  onOpenBase: (baseId: string) => void
  onOpenEpisode: (episodeId: string) => void
  onOpenSession: (sessionId: string) => void
  onNavigateView: (view: AppView) => void
  onNewBase: () => void
  onNewSession: () => void
  onNewEpisode: () => void
  onSwitchLocale: (locale: 'zh' | 'en') => void
}) {
  const zh = locale === 'zh'
  const [activeShowcaseCategory, setActiveShowcaseCategory] =
    useState<(typeof showcaseCategories)[number]>('Featured')

  const recentSessions = getRecentSessionsForHome(route, routeBrowser, 4)
  const fallbackProjects = getFallbackProjectsForHome(recentSessions, fallbackRecentProjects, 4)

  const visibleShowcaseItems = homeShowcaseItems.filter((item) => {
    if (activeShowcaseCategory === 'All') {
      return true
    }

    if (activeShowcaseCategory === 'Featured') {
      return true
    }

    return item.category === activeShowcaseCategory
  })

  return (
    <section className="zopia-home-shell">
      <div className="zopia-home-promo">
        <div className="zopia-home-promo-copy">
          <span className="zopia-home-promo-dot" />
          <span>Top up &amp; subscribe to get bonus points</span>
        </div>
        <div className="zopia-home-promo-actions">
          <button type="button" className="zopia-home-promo-button">
            Upgrade
          </button>
          <button type="button" className="zopia-home-promo-button zopia-home-promo-button-muted">
            Top Up
          </button>
        </div>
      </div>

      <div className="zopia-home-frame">
        <aside className="zopia-home-dock" aria-label="Workspace shortcuts">
          <button
            type="button"
            className={`zopia-home-dock-button ${
              activeView === 'home' ? 'zopia-home-dock-button-active' : ''
            }`}
            aria-label="Home"
            onClick={() => onNavigateView('home')}
          >
            Z
          </button>
          <button
            type="button"
            className="zopia-home-dock-button"
            aria-label="Projects"
            onClick={() => onNavigateView('projects')}
          >
            P
          </button>
          <button
            type="button"
            className="zopia-home-dock-button"
            aria-label="Workspace"
            onClick={() => onNavigateView('workspace')}
          >
            W
          </button>
          <button
            type="button"
            className="zopia-home-dock-button"
            aria-label="Asset Library"
            onClick={() => onNavigateView('assets')}
          >
            A
          </button>
        </aside>

        <div className="zopia-home-main">
          <header className="zopia-home-toolbar">
            <button type="button" className="zopia-home-brand" onClick={() => onNavigateView('home')}>
              <span className="zopia-home-brand-mark">Z</span>
              <span>Zopia</span>
            </button>

            <div className="zopia-home-toolbar-links">
              <button
                type="button"
                className="zopia-home-toolbar-link"
                onClick={() => onNavigateView('openclaw')}
              >
                Openclaw
              </button>
              <button
                type="button"
                className="zopia-home-toolbar-link"
                onClick={() => onSwitchLocale(zh ? 'en' : 'zh')}
              >
                {zh ? 'English' : '中文'}
              </button>
              <button type="button" className="zopia-home-toolbar-link" onClick={onNewBase}>
                Contact Sales
              </button>
              <button
                type="button"
                className="zopia-home-toolbar-link"
                onClick={() => onNavigateView('download')}
              >
                Pricing
              </button>
              <button type="button" className="zopia-home-credit-pill">
                2,401
              </button>
              <button type="button" className="zopia-home-upgrade-pill" onClick={onNewEpisode}>
                Upgrade
              </button>
              <button
                type="button"
                className="zopia-home-avatar-pill"
                onClick={() => onOpenEpisode(route.episodeId)}
              >
                5
              </button>
            </div>
          </header>

          <div className="zopia-home-hero-copy">
            <h1>Zopia, Your Personal AI Film Studio.</h1>
            <p>
              One idea in. Script, storyboard, recent projects, and showcase inspiration all stay
              visible on the same homepage, like the real logged-in Zopia dashboard.
            </p>
          </div>

          <section className="zopia-composer-card">
            <span className="zopia-composer-label">Product showcase ideas</span>
            <textarea
              aria-label="Idea or script"
              className="zopia-composer-input"
              placeholder="Enter your idea or a script"
              value={idea}
              onChange={(event) => onIdeaChange(event.target.value)}
            />
            <div className="zopia-composer-actions">
              <button type="button" className="zopia-composer-secondary">
                Upload Script
              </button>
              <button type="button" className="zopia-composer-secondary">
                Upload Storyboard
              </button>
              <button type="button" className="zopia-composer-secondary">
                Kling O3
              </button>
              <button
                type="button"
                className="zopia-composer-primary"
                onClick={onRun}
                disabled={!canRun}
              >
                Create
              </button>
            </div>
            <div className="zopia-composer-chip-row">
              {starterPrompts.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  className="zopia-composer-chip"
                  onClick={() => onIdeaChange(item.prompt)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </section>

          <section className="zopia-home-section">
            <div className="zopia-home-section-head">
              <h2>Recent Projects</h2>
              <button
                type="button"
                className="zopia-home-link-button"
                onClick={() => onNavigateView('projects')}
              >
                View All &gt;
              </button>
            </div>

            <div className="zopia-home-project-grid">
              <button
                type="button"
                className="zopia-home-project-card zopia-home-project-card-new"
                onClick={onNewSession}
              >
                <div className="zopia-home-project-thumb zopia-home-project-thumb-new">
                  <span>+</span>
                </div>
                <strong>New Project</strong>
                <p>Create a fresh film workspace</p>
              </button>

              {recentSessions.map((session, index) => (
                <button
                  key={session.id}
                  type="button"
                  className={`zopia-home-project-card ${
                    session.id === route.sessionId ? 'zopia-home-project-card-active' : ''
                  }`}
                  onClick={() => onOpenSession(session.id)}
                >
                  <div className={`zopia-home-project-thumb zopia-home-project-thumb-${(index % 3) + 1}`}>
                    <span>{displayRunStatus(session.status)}</span>
                    <code>{routeCatalog?.base.title ?? getRouteLabel(route.baseId)}</code>
                  </div>
                  <div className="zopia-home-project-meta">
                    <span>Edited {index === 0 ? 'today' : `${index + 1} days ago`}</span>
                    <strong>{session.title}</strong>
                    <p>{displayRunStatus(session.status)}</p>
                  </div>
                </button>
              ))}

              {fallbackProjects.map((project, index) => (
                <article
                  key={project.title}
                  className="zopia-home-project-card zopia-home-project-card-muted"
                >
                  <div className={`zopia-home-project-thumb zopia-home-project-thumb-${(index % 3) + 1}`}>
                    <span>{project.status}</span>
                    <code>{routeCatalog?.base.title ?? getRouteLabel(route.baseId)}</code>
                  </div>
                  <div className="zopia-home-project-meta">
                    <span>{project.updatedAt}</span>
                    <strong>{project.title}</strong>
                    <p>Sample workspace</p>
                  </div>
                </article>
              ))}
            </div>
          </section>

          <section className="zopia-home-section">
            <div className="zopia-home-section-head">
              <h2>Showcase</h2>
              <div className="zopia-home-context-pills">
                <button
                  type="button"
                  className="zopia-home-context-pill"
                  onClick={() => onOpenBase(route.baseId)}
                >
                  {routeCatalog?.base.title ?? getRouteLabel(route.baseId)}
                </button>
                <button
                  type="button"
                  className="zopia-home-context-pill"
                  onClick={() => onOpenEpisode(route.episodeId)}
                >
                  {routeCatalog?.episode.title ?? getRouteLabel(route.episodeId)}
                </button>
              </div>
            </div>

            <div className="zopia-showcase-tabs" role="tablist" aria-label="Showcase categories">
              {showcaseCategories.map((category) => (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={category === activeShowcaseCategory}
                  className={`zopia-showcase-tab ${
                    category === activeShowcaseCategory ? 'zopia-showcase-tab-active' : ''
                  }`}
                  onClick={() => setActiveShowcaseCategory(category)}
                >
                  {category}
                </button>
              ))}
            </div>

            <div className="zopia-showcase-masonry">
              {visibleShowcaseItems.map((item) => (
                <article
                  key={item.title}
                  className={`zopia-showcase-card zopia-showcase-card-${item.height}`}
                  style={{ backgroundImage: buildShowcaseBackground(item.title) }}
                >
                  <div className="zopia-showcase-card-top">
                    <span>{item.tag}</span>
                    <code>{item.category}</code>
                  </div>
                  <div className="zopia-showcase-card-bottom">
                    <div>
                      <strong>{item.title}</strong>
                      <p>{item.description}</p>
                    </div>
                    <button
                      type="button"
                      className="zopia-showcase-try"
                      onClick={() => onIdeaChange(item.prompt)}
                    >
                      Try This
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </section>
        </div>
      </div>
    </section>
  )
}

export function StudioBanner({
  status,
  summary,
  canRun,
  onRun,
  onSaveSnapshot,
  onReset,
}: {
  status: AppState['run']['status']
  summary: string
  canRun: boolean
  onRun: () => void
  onSaveSnapshot: () => void
  onReset: () => void
}) {
  return (
    <section className="workflow-banner">
      <div>
        <span className={renderStatusTone(status)}>{displayRunStatus(status)}</span>
        <p>
          {summary ||
            'Turn the selected idea into a script, storyboard, timeline, and queued media assets.'}
        </p>
      </div>
      <div className="workflow-actions">
        <button
          type="button"
          className="primary-button"
          onClick={onRun}
          disabled={!canRun}
          aria-label="运行流程"
        >
          {status === 'running' ? 'Creating...' : 'Create Film'}
        </button>
        <button type="button" className="secondary-button" onClick={onSaveSnapshot}>
          Save Version
        </button>
        <button type="button" className="secondary-button" onClick={onReset}>
          Reset Demo
        </button>
      </div>
    </section>
  )
}

export function StudioSteps({ steps }: { steps: AppState['run']['steps'] }) {
  return (
    <section className="step-strip" aria-label="Workflow stages">
      {steps.length === 0 ? (
        <div className="empty-step-strip">
          Run the director flow once and this strip will show stage-by-stage progress across
          writing, entities, storyboard, timeline, and asset creation.
        </div>
      ) : (
        steps.map((step) => (
          <article key={step.id} className={`step-card step-${step.status}`}>
            <span>{displayAgentName(step.actor)}</span>
            <strong>{step.label}</strong>
            <p>{step.detail}</p>
          </article>
        ))
      )}
    </section>
  )
}

export function StudioCanvasSection({
  state,
  selectedNodeId,
  onSelectNode,
  onJumpToNode,
  onChangeGraph,
}: {
  state: AppState
  selectedNodeId: string
  onSelectNode: (nodeId: string, stageId?: WorkflowStageId) => void
  onJumpToNode: (stageId: WorkflowStageId) => void
  onChangeGraph: (graph: AppState['orchestration']) => void
}) {
  return (
    <section className="panel panel-wide canvas-panel">
      <div className="panel-heading">
        <div>
          <p className="panel-kicker">Magic Canvas</p>
          <h2 aria-label="流程编排画布">Agent orchestration canvas</h2>
        </div>
        <span className="mono-pill">Editable workflow graph</span>
      </div>
      <OrchestrationCanvas
        state={state}
        graph={state.orchestration}
        selectedNodeId={selectedNodeId}
        onSelectNode={onSelectNode}
        onJumpToNode={onJumpToNode}
        onChangeGraph={onChangeGraph}
      />
    </section>
  )
}
