import {
  displayAssetKind,
  displayGenericStatus,
  displayRunStatus,
  formatTime,
} from '../lib/app-helpers'
import { getRouteLabel } from '../lib/routes'
import type {
  AppView,
  AssetJob,
  EntityRecord,
  AppState,
  RouteCatalogBrowser,
  RouteCatalogContext,
  RouteContext,
  SessionRunRecord,
  StoryboardShot,
  TimelineItem,
  WorkflowStageId,
} from '../types'

const projectTemplates = [
  {
    title: 'Script to Film',
    description: 'Expand a single story idea into script, shots, timeline, and asset queue.',
    tone: 'Narrative',
  },
  {
    title: 'Lyrics to Music Video',
    description: 'Map rhythm and emotion into recurring visual hooks and performance beats.',
    tone: 'Music',
  },
  {
    title: 'Sketches to Film',
    description: 'Start from rough frames and turn them into a consistent directed sequence.',
    tone: 'Visual',
  },
  {
    title: 'Ad Concept Sprint',
    description: 'Turn one product proposition into a short commercial with clear payoff shots.',
    tone: 'Commercial',
  },
]

function getProjectStatusCopy(status: SessionRunRecord['status'] | RouteCatalogContext['session']['status']) {
  return displayRunStatus(status)
}

function buildProjectBadge(session: RouteCatalogBrowser['sessions'][number], runs: SessionRunRecord[]) {
  const matchedRuns = runs.filter((run) => run.sessionId === session.id)

  if (matchedRuns.length === 0) {
    return 'Fresh project'
  }

  const latest = matchedRuns.sort((left, right) => right.updatedAt.localeCompare(left.updatedAt))[0]

  if (!latest) {
    return 'Fresh project'
  }

  if (latest.status === 'succeeded') {
    return `${latest.storyboardCount} shots`
  }

  if (latest.status === 'running') {
    return 'Generating now'
  }

  if (latest.status === 'failed') {
    return 'Needs retry'
  }

  return 'Draft'
}

function getAssetStatusCopy(status: AssetJob['status']) {
  if (status === 'completed') {
    return 'Ready'
  }

  if (status === 'processing') {
    return 'Rendering'
  }

  if (status === 'failed') {
    return 'Needs retry'
  }

  return 'Queued'
}

function getEntityTone(category: EntityRecord['category']) {
  if (category === 'Character') {
    return 'character'
  }

  if (category === 'Location') {
    return 'location'
  }

  return 'prop'
}

const viewTabs: AppView[] = [
  'home',
  'download',
  'openclaw',
  'seedance',
  'projects',
  'assets',
  'characters',
  'workspace',
]

function isZh(locale: string) {
  return locale === 'zh'
}

function getViewLabel(view: AppView, locale: string) {
  const zhLabels: Record<AppView, string> = {
    home: '首页',
    download: '下载应用',
    openclaw: 'OpenClaw',
    seedance: 'Seedance',
    projects: '项目',
    assets: '素材库',
    characters: '角色',
    workspace: '工作台',
  }

  const enLabels: Record<AppView, string> = {
    home: 'Home',
    download: 'Download App',
    openclaw: 'OpenClaw',
    seedance: 'Seedance',
    projects: 'Projects',
    assets: 'Asset Library',
    characters: 'Create Character',
    workspace: 'Workspace',
  }

  return isZh(locale) ? zhLabels[view] : enLabels[view]
}

const downloadPlatforms = [
  {
    title: 'macOS Desktop',
    badge: 'Recommended',
    summary: 'Full studio shell with project browsing, generator entry points, and local-first rendering workflow.',
    helper: 'Best fit for creators who want the closest feel to Zopia desktop.',
  },
  {
    title: 'Windows Desktop',
    badge: 'Available',
    summary: 'Same studio structure, tuned for long-running generation queues and export-heavy sessions.',
    helper: 'Ideal for workstation setups and iterative editing loops.',
  },
  {
    title: 'Browser Preview',
    badge: 'Current Build',
    summary: 'This clone runs as a browser-based preview while preserving project, version, and asset workflows.',
    helper: 'Useful for validating UX and orchestration before packaging.',
  },
]

const productPillars = [
  {
    title: 'Create',
    description: 'One-line ideas expand into scripts, entities, shots, timeline clips, and asset jobs.',
  },
  {
    title: 'Review',
    description: 'Version shelves, session diffs, and storyboard replay make revision tracking part of the product.',
  },
  {
    title: 'Auto-Edit',
    description: 'Timeline assembly, trim controls, and asset polling push the workflow beyond pure generation.',
  },
]

const downloadFlows = [
  {
    title: 'OpenClaw Agent',
    summary: 'Project creation, settings save, generation trigger, progress polling, and media download.',
  },
  {
    title: 'Seedance Generator',
    summary: 'A dedicated prompt-to-video surface with frame anchors, audio cues, and preset ratios.',
  },
  {
    title: 'Project Workspace',
    summary: 'A persistent studio where storyboard, timeline, assets, and run history stay connected.',
  },
]

const openclawCapabilities = [
  {
    title: 'Install Skill',
    description: 'The public page starts with installing a skill package so outside agents can drive the studio.',
  },
  {
    title: 'Create Project',
    description: 'Project creation is explicit: build base, episode, and session containers before generation starts.',
  },
  {
    title: 'Save Settings',
    description: 'Aspect ratio, style, provider routing, and generation defaults are treated as first-class API inputs.',
  },
  {
    title: 'Start Creation',
    description: 'Agent chat or generation endpoints kick off the run, then poll until assets and video exports are ready.',
  },
]

const openclawEndpoints = [
  'POST /api/base/create',
  'POST /api/base/settings',
  'POST /api/v1/agent/chat',
  'GET /api/session-runs',
]

const openclawSteps = [
  {
    title: '1. Bind credentials',
    description: 'Connect skill installation, API token storage, and project ownership before attempting generation.',
  },
  {
    title: '2. Create or select project',
    description: 'The agent needs a project container so scripts, shots, and outputs stay attached to one episode context.',
  },
  {
    title: '3. Generate and poll',
    description: 'Trigger creation, poll until complete, then inspect versions, assets, and final downloadable outputs.',
  },
]

const seedanceSpecs = [
  '16:9 / 720p / 5s',
  '首帧锚定',
  '尾帧锚定',
  '音频节奏驱动',
]

const seedanceModes = [
  {
    title: 'Text to Video',
    description: 'Start from a narrative prompt and let the model infer motion, framing, and pacing.',
  },
  {
    title: 'First / Last Frame',
    description: 'Constrain the opening and ending composition while leaving camera movement in the middle.',
  },
  {
    title: 'Audio Driven',
    description: 'Attach an audio direction so pacing and cuts follow a sonic rhythm.',
  },
]

const seedanceProfiles = [
  { title: 'Fast Draft', summary: 'Quick preview passes for blocking motion and checking composition.' },
  { title: 'Director Pass', summary: 'Balanced quality for story-driven generation and stronger prompt adherence.' },
  { title: 'Polish Pass', summary: 'Longer, cleaner motion pass aimed at export-ready hero shots.' },
]

export function StudioTopNav({
  locale,
  activeView,
  onNavigate,
  onSwitchLocale,
}: {
  locale: string
  activeView: AppView
  onNavigate: (view: AppView) => void
  onSwitchLocale: (locale: 'zh' | 'en') => void
}) {
  const zhActive = isZh(locale)

  return (
    <nav className="studio-top-nav" aria-label="Studio sections">
      {viewTabs.map((tab) => (
        <button
          key={tab}
          type="button"
          className={`studio-top-link ${tab === activeView ? 'studio-top-link-active' : ''}`}
          onClick={() => onNavigate(tab)}
        >
          {getViewLabel(tab, locale)}
        </button>
      ))}
      <button
        type="button"
        className={`studio-top-link ${zhActive ? 'studio-top-link-active' : ''}`}
        onClick={() => onSwitchLocale('zh')}
      >
        中文
      </button>
      <button
        type="button"
        className={`studio-top-link ${zhActive ? '' : 'studio-top-link-active'}`}
        onClick={() => onSwitchLocale('en')}
      >
        EN
      </button>
    </nav>
  )
}

export function DownloadAppPanel({
  onNavigateSeedance,
  onNavigateOpenClaw,
  onNavigateWorkspace,
  onNavigateProjects,
}: {
  onNavigateSeedance: () => void
  onNavigateOpenClaw: () => void
  onNavigateWorkspace: () => void
  onNavigateProjects: () => void
}) {
  return (
    <section className="studio-page-grid">
      <article className="studio-card studio-launch-card">
        <div className="studio-card-head">
          <div>
            <p className="panel-kicker">Download App</p>
            <h3>Your personal AI film studio</h3>
          </div>
          <button type="button" className="primary-button" onClick={onNavigateWorkspace}>
            Open Workspace
          </button>
        </div>
        <p className="studio-muted">
          The public Zopia entry point frames the product as a desktop film studio, not just a
          prompt box. This page mirrors that: download posture, product pillars, and clear ways to
          jump into creating, reviewing, and auto-editing.
        </p>
        <div className="studio-launch-grid">
          {downloadPlatforms.map((platform) => (
            <article key={platform.title} className="studio-template-card studio-template-card-strong">
              <span className="studio-template-index">{platform.badge}</span>
              <strong>{platform.title}</strong>
              <p>{platform.summary}</p>
              <code>{platform.helper}</code>
            </article>
          ))}
        </div>
      </article>

      <article className="studio-card">
        <div className="studio-card-head">
          <div>
            <p className="panel-kicker">Product Pillars</p>
            <h3>Create, review, and auto-edit in one flow</h3>
          </div>
        </div>
        <div className="studio-metric-grid">
          {productPillars.map((pillar) => (
            <article key={pillar.title} className="studio-metric-card">
              <span>{pillar.title}</span>
              <strong>{pillar.title}</strong>
              <p>{pillar.description}</p>
            </article>
          ))}
        </div>
      </article>

      <div className="studio-split-grid">
        <article className="studio-card">
          <div className="studio-card-head">
            <div>
              <p className="panel-kicker">Entry Points</p>
              <h3>Public product surfaces</h3>
            </div>
          </div>
          <div className="studio-run-list">
            {downloadFlows.map((flow) => (
              <article key={flow.title} className="studio-run-item">
                <span>Product Surface</span>
                <strong>{flow.title}</strong>
                <p>{flow.summary}</p>
              </article>
            ))}
          </div>
        </article>

        <article className="studio-card">
          <div className="studio-card-head">
            <div>
              <p className="panel-kicker">Start Here</p>
              <h3>Launch into the clone</h3>
            </div>
          </div>
          <div className="studio-actions studio-actions-column">
            <button type="button" className="primary-button" onClick={onNavigateOpenClaw}>
              Open OpenClaw Gateway
            </button>
            <button type="button" className="primary-button" onClick={onNavigateSeedance}>
              Open Seedance Generator
            </button>
            <button type="button" className="secondary-button" onClick={onNavigateProjects}>
              Browse Projects
            </button>
            <button type="button" className="ghost-button" onClick={onNavigateWorkspace}>
              Open Director Workspace
            </button>
          </div>
          <div className="studio-empty">
            This clone still runs in the browser, but the product framing now matches the desktop
            app posture much more closely.
          </div>
        </article>
      </div>

      <article className="studio-card">
        <div className="studio-card-head">
          <div>
            <p className="panel-kicker">Resources</p>
            <h3>Public entry details worth mirroring</h3>
          </div>
        </div>
        <div className="studio-launch-grid">
          <article className="studio-template-card">
            <span className="studio-template-index">CTA</span>
            <strong>Desktop-first download posture</strong>
            <p>Public Zopia emphasizes macOS and Windows downloads rather than dropping users directly into a web app.</p>
          </article>
          <article className="studio-template-card">
            <span className="studio-template-index">Footer</span>
            <strong>Pricing, legal, contact, resources</strong>
            <p>The public site closes with operational links, which helps the product feel complete rather than experimental.</p>
          </article>
          <article className="studio-template-card">
            <span className="studio-template-index">Support</span>
            <strong>Community and support channels</strong>
            <p>QR-style contact and support surfaces are part of the real product shell, not just the generator itself.</p>
          </article>
        </div>
      </article>
    </section>
  )
}

export function OpenClawGatewayPanel({
  onNavigateWorkspace,
  onNavigateProjects,
  onNavigateSeedance,
}: {
  onNavigateWorkspace: () => void
  onNavigateProjects: () => void
  onNavigateSeedance: () => void
}) {
  return (
    <section className="studio-page-grid">
      <article className="studio-card studio-launch-card">
        <div className="studio-card-head">
          <div>
            <p className="panel-kicker">OpenClaw</p>
            <h3>AI agent movie creation gateway</h3>
          </div>
          <button type="button" className="primary-button" onClick={onNavigateWorkspace}>
            Open Director Workspace
          </button>
        </div>
        <p className="studio-muted">
          Public OpenClaw is the gateway layer around the studio: install a skill, bind credentials,
          create a project, save settings, and let an external agent drive creation from outside
          the editing workspace.
        </p>
        <div className="studio-launch-grid">
          {openclawCapabilities.map((item) => (
            <article
              key={item.title}
              className="studio-template-card studio-template-card-strong"
            >
              <span className="studio-template-index">Capability</span>
              <strong>{item.title}</strong>
              <p>{item.description}</p>
            </article>
          ))}
        </div>
      </article>

      <div className="studio-split-grid">
        <article className="studio-card">
          <div className="studio-card-head">
            <div>
              <p className="panel-kicker">API Surface</p>
              <h3>Publicly exposed workflow endpoints</h3>
            </div>
          </div>
          <div className="studio-run-list">
            {openclawEndpoints.map((endpoint) => (
              <article key={endpoint} className="studio-run-item">
                <span>Endpoint</span>
                <strong>{endpoint}</strong>
                <p>Use this as the contract between the gateway layer and the persistent studio workspace.</p>
              </article>
            ))}
          </div>
        </article>

        <article className="studio-card">
          <div className="studio-card-head">
            <div>
              <p className="panel-kicker">Gateway Flow</p>
              <h3>How the product is supposed to be driven</h3>
            </div>
          </div>
          <div className="studio-run-list">
            {openclawSteps.map((step) => (
              <article key={step.title} className="studio-run-item">
                <span>Flow Step</span>
                <strong>{step.title}</strong>
                <p>{step.description}</p>
              </article>
            ))}
          </div>
        </article>
      </div>

      <article className="studio-card">
        <div className="studio-card-head">
          <div>
            <p className="panel-kicker">Bridge to This Clone</p>
            <h3>Where the current implementation maps</h3>
          </div>
        </div>
        <div className="studio-metric-grid">
          <article className="studio-metric-card">
            <span>Gateway Layer</span>
            <strong>Now visible</strong>
            <p>This page covers the public-facing OpenClaw role that used to be missing from the clone.</p>
          </article>
          <article className="studio-metric-card">
            <span>Project Layer</span>
            <strong>Projects view</strong>
            <p>Use the project browser as the place where created sessions, episodes, and runs are reviewed.</p>
          </article>
          <article className="studio-metric-card">
            <span>Generator Layer</span>
            <strong>Seedance view</strong>
            <p>Use the dedicated generator page for single-shot prompt-to-video entry rather than the full workspace.</p>
          </article>
          <article className="studio-metric-card">
            <span>Execution Layer</span>
            <strong>Workspace view</strong>
            <p>The workspace remains the deep director control room where script, shots, timeline, and assets converge.</p>
          </article>
        </div>
        <div className="studio-actions">
          <button type="button" className="secondary-button" onClick={onNavigateProjects}>
            Browse Project Catalog
          </button>
          <button type="button" className="ghost-button" onClick={onNavigateSeedance}>
            Open Seedance Generator
          </button>
          <button type="button" className="ghost-button" onClick={onNavigateWorkspace}>
            Jump into Workspace
          </button>
        </div>
      </article>
    </section>
  )
}

export function SeedanceStudioPanel({
  state,
  pendingAssetCount,
  onIdeaChange,
  onRun,
  onNavigateWorkspace,
  onNavigateAssets,
}: {
  state: AppState
  pendingAssetCount: number
  onIdeaChange: (value: string) => void
  onRun: () => void
  onNavigateWorkspace: () => void
  onNavigateAssets: () => void
}) {
  const ideaPreview =
    state.idea.trim() ||
    'Describe the opening frame, camera motion, subject behavior, and ending composition.'
  const recentOutputs = state.assetJobs.slice(0, 4)
  const featuredShots = state.storyboard.slice(0, 3)

  return (
    <section className="studio-page-grid">
      <article className="studio-card studio-seedance-card">
        <div className="studio-card-head">
          <div>
            <p className="panel-kicker">Seedance</p>
            <h3>Standalone video generator surface</h3>
          </div>
          <button type="button" className="primary-button" onClick={onRun}>
            Generate Video
          </button>
        </div>
        <div className="studio-launch-grid">
          {seedanceModes.map((mode) => (
            <article key={mode.title} className="studio-template-card">
              <span className="studio-template-index">Mode</span>
              <strong>{mode.title}</strong>
              <p>{mode.description}</p>
            </article>
          ))}
        </div>
      </article>

      <div className="studio-split-grid">
        <article className="studio-card">
          <div className="studio-card-head">
            <div>
              <p className="panel-kicker">Prompt Compose</p>
              <h3>Frame, motion, and timing setup</h3>
            </div>
          </div>
          <div className="dashboard-overview-grid">
            <article className="overview-card overview-card-strong">
              <span>Ratio</span>
              <strong>{state.settings.aspectRatio}</strong>
              <p>{state.settings.targetDuration} second target</p>
            </article>
            <article className="overview-card">
              <span>Visual Style</span>
              <strong>{state.settings.visualStyle}</strong>
              <p>Shared with the workspace so both surfaces stay in sync.</p>
            </article>
            <article className="overview-card">
              <span>Queue</span>
              <strong>{pendingAssetCount} pending assets</strong>
              <p>Use the asset library to inspect outputs and retry failed jobs.</p>
            </article>
          </div>
          <label className="field">
            <span>Video Prompt</span>
            <textarea
              value={state.idea}
              rows={7}
              onChange={(event) => onIdeaChange(event.target.value)}
              placeholder="Describe first frame, motion arc, pacing, and ending frame."
            />
          </label>
          <div className="studio-prompt-preview">{ideaPreview}</div>
          <div className="workspace-pill-list">
            {seedanceSpecs.map((spec) => (
              <span key={spec} className="status-pill">
                {spec}
              </span>
            ))}
          </div>
          <div className="studio-actions studio-actions-column">
            <button type="button" className="secondary-button" onClick={onNavigateWorkspace}>
              Open Full Workspace
            </button>
            <button type="button" className="ghost-button" onClick={onNavigateAssets}>
              Inspect Asset Queue
            </button>
          </div>
        </article>

        <article className="studio-card">
          <div className="studio-card-head">
            <div>
              <p className="panel-kicker">Profiles</p>
              <h3>Generation presets</h3>
            </div>
          </div>
          <div className="studio-run-list">
            {seedanceProfiles.map((profile) => (
              <article key={profile.title} className="studio-run-item">
                <span>Preset</span>
                <strong>{profile.title}</strong>
                <p>{profile.summary}</p>
              </article>
            ))}
          </div>
        </article>
      </div>

      <article className="studio-card">
        <div className="studio-card-head">
          <div>
            <p className="panel-kicker">Shot Anchors</p>
            <h3>First frame / last frame references</h3>
          </div>
        </div>
        <div className="studio-preview-grid">
          {featuredShots.length === 0 ? (
            <div className="studio-empty">
              Generate a storyboard first and the Seedance page will reuse those shots as visual
              anchors.
            </div>
          ) : (
            featuredShots.map((shot, index) => (
              <article key={shot.id} className="studio-preview-card">
                <div className={`studio-preview-frame ${index % 2 === 0 ? 'studio-preview-frame-image' : 'studio-preview-frame-video'}`}>
                  <span>{index === 0 ? 'First Frame' : index === featuredShots.length - 1 ? 'Last Frame' : 'Reference'}</span>
                  <strong>{shot.title}</strong>
                </div>
                <div className="studio-preview-meta">
                  <span>{shot.camera}</span>
                  <code>{shot.location}</code>
                </div>
                <p>{shot.keyframePrompt}</p>
              </article>
            ))
          )}
        </div>
      </article>

      <article className="studio-card">
        <div className="studio-card-head">
          <div>
            <p className="panel-kicker">Recent Outputs</p>
            <h3>Latest render results</h3>
          </div>
        </div>
        <div className="studio-asset-grid">
          {recentOutputs.length === 0 ? (
            <div className="studio-empty">No generated outputs yet. Run once to populate the generator shelf.</div>
          ) : (
            recentOutputs.map((job) => (
              <article key={job.id} className="studio-asset-card">
                <span>{displayAssetKind(job.kind)}</span>
                <strong>{job.sourceLabel}</strong>
                <p>{displayGenericStatus(job.status)}</p>
                <code>{job.providerId}</code>
              </article>
            ))
          )}
        </div>
      </article>
    </section>
  )
}

export function ProjectsOverviewPanel({
  route,
  routeCatalog,
  routeBrowser,
  sessionRuns,
  onOpenBase,
  onOpenEpisode,
  onOpenSession,
}: {
  route: RouteContext
  routeCatalog?: RouteCatalogContext | null
  routeBrowser: RouteCatalogBrowser
  sessionRuns: SessionRunRecord[]
  onOpenBase: (baseId: string) => void
  onOpenEpisode: (episodeId: string) => void
  onOpenSession: (sessionId: string) => void
}) {
  const allProjects = routeBrowser.sessions
    .slice()
    .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt))
  const projectSessions = routeBrowser.sessions
    .filter((session) => session.baseId === route.baseId && session.episodeId === route.episodeId)
    .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt))
  const featuredProjects = allProjects.slice(0, 3)
  const recentRuns = sessionRuns.slice(0, 4)

  return (
    <section className="studio-page-grid">
      <article className="studio-card">
        <div className="studio-card-head">
          <div>
            <p className="panel-kicker">Projects</p>
            <h3>Zopia-style project home</h3>
          </div>
        </div>
        <p className="studio-muted">
          The public Zopia product puts project discovery, templates, and showcase content in front
          of the raw workspace. This page now uses the existing local data model to approximate that
          structure.
        </p>
        <div className="studio-metric-grid">
          <div className="studio-metric-card">
            <span>Series</span>
            <strong>{routeBrowser.bases.length}</strong>
            <button type="button" className="ghost-button" onClick={() => onOpenBase(route.baseId)}>
              {routeCatalog?.base.title ?? getRouteLabel(route.baseId)}
            </button>
          </div>
          <div className="studio-metric-card">
            <span>Episodes in series</span>
            <strong>
              {routeBrowser.episodes.filter((episode) => episode.baseId === route.baseId).length}
            </strong>
            <button
              type="button"
              className="ghost-button"
              onClick={() => onOpenEpisode(route.episodeId)}
            >
              {routeCatalog?.episode.title ?? getRouteLabel(route.episodeId)}
            </button>
          </div>
          <div className="studio-metric-card">
            <span>Projects in episode</span>
            <strong>{projectSessions.length}</strong>
            <button
              type="button"
              className="ghost-button"
              onClick={() => onOpenSession(route.sessionId)}
            >
              {routeCatalog?.session.title ?? getRouteLabel(route.sessionId)}
            </button>
          </div>
          <div className="studio-metric-card">
            <span>Saved runs</span>
            <strong>{sessionRuns.length}</strong>
            <p>Version history stays attached to the active project.</p>
          </div>
        </div>
      </article>

      <article className="studio-card">
        <div className="studio-card-head">
          <div>
            <p className="panel-kicker">Templates</p>
            <h3>Start with ready-made project types</h3>
          </div>
        </div>
        <div className="studio-template-grid studio-template-grid-wide">
          {projectTemplates.map((template) => (
            <article key={template.title} className="studio-template-card studio-template-card-strong">
              <span className="studio-template-index">{template.tone}</span>
              <strong>{template.title}</strong>
              <p>{template.description}</p>
              <button type="button" className="ghost-button" onClick={() => onOpenSession(route.sessionId)}>
                Open in Workspace
              </button>
            </article>
          ))}
        </div>
      </article>

      <div className="studio-split-grid">
        <article className="studio-card">
          <div className="studio-card-head">
            <div>
              <p className="panel-kicker">Recent Projects</p>
              <h3>Project browser for the active episode</h3>
            </div>
          </div>
          <div className="studio-project-grid">
            {projectSessions.length === 0 ? (
              <div className="studio-empty">No projects have been created for this episode yet.</div>
            ) : (
              projectSessions.map((session) => (
                <button
                  key={session.id}
                  type="button"
                  className={`studio-project-card ${
                    session.id === route.sessionId ? 'studio-project-card-active' : ''
                  }`}
                  onClick={() => onOpenSession(session.id)}
                >
                  <span>{formatTime(session.updatedAt)}</span>
                  <strong>{session.title}</strong>
                  <p>{getProjectStatusCopy(session.status)}</p>
                  <code>{buildProjectBadge(session, sessionRuns)}</code>
                </button>
              ))
            )}
          </div>
        </article>

        <article className="studio-card">
          <div className="studio-card-head">
            <div>
              <p className="panel-kicker">Recent Runs</p>
              <h3>Version activity from the current project</h3>
            </div>
          </div>
          <div className="studio-run-list">
            {recentRuns.length === 0 ? (
              <div className="studio-empty">No saved runs yet. Generate once to build project history.</div>
            ) : (
              recentRuns.map((run) => (
                <article key={run.snapshotId} className="studio-run-item">
                  <span>{formatTime(run.savedAt)}</span>
                  <strong>{run.snapshotName}</strong>
                  <p>{run.idea}</p>
                  <code>
                    {getProjectStatusCopy(run.status)} / {run.storyboardCount} shots / {run.assetJobCount}{' '}
                    assets
                  </code>
                </article>
              ))
            )}
          </div>
        </article>
      </div>

      <article className="studio-card">
        <div className="studio-card-head">
          <div>
            <p className="panel-kicker">Showcase</p>
            <h3>Featured outputs from your local catalog</h3>
          </div>
        </div>
        <div className="studio-showcase-grid">
          {featuredProjects.length === 0 ? (
            <div className="studio-empty">
              Showcase will fill from recent projects after you create a few sessions and runs.
            </div>
          ) : (
            featuredProjects.map((session, index) => (
              <button
                key={session.id}
                type="button"
                className="studio-showcase-card"
                onClick={() => onOpenSession(session.id)}
              >
                <span>Featured {index + 1}</span>
                <strong>{session.title}</strong>
                <p>
                  {routeBrowser.bases.find((base) => base.id === session.baseId)?.title ??
                    getRouteLabel(session.baseId)}
                </p>
                <code>{buildProjectBadge(session, sessionRuns)}</code>
              </button>
            ))
          )}
        </div>
      </article>

      <article className="studio-card">
        <div className="studio-card-head">
          <div>
            <p className="panel-kicker">All Projects</p>
            <h3>Cross-series project catalog</h3>
          </div>
        </div>
        <div className="studio-catalog-grid">
          {allProjects.length === 0 ? (
            <div className="studio-empty">No projects in the catalog yet.</div>
          ) : (
            allProjects.map((session) => (
              <button
                key={session.id}
                type="button"
                className={`studio-catalog-card ${
                  session.id === route.sessionId ? 'studio-project-card-active' : ''
                }`}
                onClick={() => onOpenSession(session.id)}
              >
                <div>
                  <span>{formatTime(session.updatedAt)}</span>
                  <strong>{session.title}</strong>
                </div>
                <p>
                  {routeBrowser.bases.find((base) => base.id === session.baseId)?.title ??
                    getRouteLabel(session.baseId)}
                  {' / '}
                  {routeBrowser.episodes.find((episode) => episode.id === session.episodeId)?.title ??
                    getRouteLabel(session.episodeId)}
                </p>
                <code>{buildProjectBadge(session, sessionRuns)}</code>
              </button>
            ))
          )}
        </div>
      </article>
    </section>
  )
}

export function AssetLibraryPanel({
  assetJobs,
  storyboard,
  timeline,
}: {
  assetJobs: AssetJob[]
  storyboard: StoryboardShot[]
  timeline: TimelineItem[]
}) {
  const completedJobs = assetJobs.filter((job) => job.status === 'completed')
  const queuedJobs = assetJobs.filter((job) => job.status === 'queued' || job.status === 'processing')
  const failedJobs = assetJobs.filter((job) => job.status === 'failed')
  const featuredJobs = completedJobs.slice(0, 6)
  const watchlistJobs = queuedJobs.slice(0, 6)

  return (
    <section className="studio-page-grid">
      <article className="studio-card">
        <div className="studio-card-head">
          <div>
            <p className="panel-kicker">Asset Library</p>
            <h3>Generated media inventory</h3>
          </div>
        </div>
        <div className="studio-metric-grid">
          <div className="studio-metric-card">
            <span>Total assets</span>
            <strong>{assetJobs.length}</strong>
            <p>{storyboard.length} storyboard frames and {timeline.length} timeline clips.</p>
          </div>
          <div className="studio-metric-card">
            <span>Completed</span>
            <strong>{completedJobs.length}</strong>
            <p>Assets that are ready to review or export.</p>
          </div>
          <div className="studio-metric-card">
            <span>Failed</span>
            <strong>{failedJobs.length}</strong>
            <p>Jobs that still need refresh or retry.</p>
          </div>
          <div className="studio-metric-card">
            <span>In flight</span>
            <strong>{queuedJobs.length}</strong>
            <p>Assets still rendering through the queue and polling loop.</p>
          </div>
        </div>
      </article>

      <article className="studio-card">
        <div className="studio-card-head">
          <div>
            <p className="panel-kicker">Preview Wall</p>
            <h3>Featured ready assets</h3>
          </div>
        </div>
        <div className="studio-preview-grid">
          {featuredJobs.length === 0 ? (
            <div className="studio-empty">
              Run the workspace once to populate the asset library with storyboard frames and video
              clips.
            </div>
          ) : (
            featuredJobs.map((job) => (
              <article key={job.id} className="studio-preview-card">
                <div className={`studio-preview-frame studio-preview-frame-${job.kind}`}>
                  <span>{displayAssetKind(job.kind)}</span>
                  <strong>{getAssetStatusCopy(job.status)}</strong>
                </div>
                <div className="studio-preview-meta">
                  <span>{job.providerId}</span>
                  <code>{job.mode}</code>
                </div>
                <strong>{job.sourceLabel}</strong>
                <p>{job.prompt}</p>
              </article>
            ))
          )}
        </div>
      </article>

      <div className="studio-split-grid">
        <article className="studio-card">
          <div className="studio-card-head">
            <div>
              <p className="panel-kicker">Queue Watchlist</p>
              <h3>Assets still rendering</h3>
            </div>
          </div>
          <div className="studio-run-list">
            {watchlistJobs.length === 0 ? (
              <div className="studio-empty">No queued jobs right now.</div>
            ) : (
              watchlistJobs.map((job) => (
                <article key={job.id} className="studio-run-item">
                  <span>{displayAssetKind(job.kind)}</span>
                  <strong>{job.sourceLabel}</strong>
                  <p>{job.prompt}</p>
                  <code>{displayGenericStatus(job.status)} / {job.providerId}</code>
                </article>
              ))
            )}
          </div>
        </article>

        <article className="studio-card">
          <div className="studio-card-head">
            <div>
              <p className="panel-kicker">Failed Jobs</p>
              <h3>Retry candidates</h3>
            </div>
          </div>
          <div className="studio-run-list">
            {failedJobs.length === 0 ? (
              <div className="studio-empty">No failed jobs in the current asset library.</div>
            ) : (
              failedJobs.map((job) => (
                <article key={job.id} className="studio-run-item">
                  <span>{displayAssetKind(job.kind)}</span>
                  <strong>{job.sourceLabel}</strong>
                  <p>{job.error ?? job.prompt}</p>
                  <code>{job.providerId}</code>
                </article>
              ))
            )}
          </div>
        </article>
      </div>

      <article className="studio-card">
        <div className="studio-card-head">
          <div>
            <p className="panel-kicker">Inventory</p>
            <h3>Current asset job list</h3>
          </div>
        </div>
        <div className="studio-asset-grid">
          {assetJobs.length === 0 ? (
            <div className="studio-empty">No asset jobs yet.</div>
          ) : (
            assetJobs.map((job) => (
              <article key={job.id} className="studio-asset-card">
                <span>{displayAssetKind(job.kind)}</span>
                <strong>{job.sourceLabel}</strong>
                <p>{getAssetStatusCopy(job.status)}</p>
                <code>{job.providerId}</code>
              </article>
            ))
          )}
        </div>
      </article>
    </section>
  )
}

export function CharactersPanel({
  entities,
}: {
  entities: EntityRecord[]
}) {
  const characters = entities.filter((entity) => entity.category === 'Character')
  const locations = entities.filter((entity) => entity.category === 'Location')
  const props = entities.filter((entity) => entity.category === 'Prop')
  const featuredCharacters = characters.slice(0, 3)
  const supportingEntities = entities.filter((entity) => entity.category !== 'Character')

  return (
    <section className="studio-page-grid">
      <article className="studio-card">
        <div className="studio-card-head">
          <div>
            <p className="panel-kicker">Character Lab</p>
            <h3>Character, location, and prop anchors</h3>
          </div>
        </div>
        <div className="studio-metric-grid">
          <div className="studio-metric-card">
            <span>Characters</span>
            <strong>{characters.length}</strong>
            <p>Lead cast and recurring performers.</p>
          </div>
          <div className="studio-metric-card">
            <span>Locations</span>
            <strong>{locations.length}</strong>
            <p>World anchors that keep shots consistent.</p>
          </div>
          <div className="studio-metric-card">
            <span>Props</span>
            <strong>{props.length}</strong>
            <p>Signature objects that reinforce story continuity.</p>
          </div>
          <div className="studio-metric-card">
            <span>Consistency note</span>
            <strong>{entities.length > 0 ? 'Anchored' : 'Pending'}</strong>
            <p>Use these records as the visual canon for later assets.</p>
          </div>
        </div>
      </article>

      <div className="studio-split-grid">
        <article className="studio-card">
          <div className="studio-card-head">
            <div>
              <p className="panel-kicker">Featured Cast</p>
              <h3>Main character board</h3>
            </div>
          </div>
          <div className="studio-character-grid">
            {featuredCharacters.length === 0 ? (
              <div className="studio-empty">
                No featured characters yet. Run the director workflow to generate cast anchors.
              </div>
            ) : (
              featuredCharacters.map((entity) => (
                <article
                  key={entity.id}
                  className={`studio-character-card studio-character-card-${getEntityTone(
                    entity.category,
                  )}`}
                >
                  <div className="studio-character-avatar">
                    <span>{entity.name.slice(0, 1).toUpperCase()}</span>
                  </div>
                  <span>{entity.category}</span>
                  <strong>{entity.name}</strong>
                  <p>{entity.summary}</p>
                  <code>{entity.signatureLook}</code>
                </article>
              ))
            )}
          </div>
        </article>

        <article className="studio-card">
          <div className="studio-card-head">
            <div>
              <p className="panel-kicker">Direction Notes</p>
              <h3>Consistency guide for the project</h3>
            </div>
          </div>
          <div className="studio-run-list">
            <article className="studio-run-item">
              <span>Anchor Strategy</span>
              <strong>Lock recurring details</strong>
              <p>Use visual anchors and signature looks as the canonical reference when generating new media.</p>
            </article>
            <article className="studio-run-item">
              <span>Scene Continuity</span>
              <strong>Keep location motifs stable</strong>
              <p>Locations should preserve palette, lens logic, and spatial cues across storyboard and timeline shots.</p>
            </article>
            <article className="studio-run-item">
              <span>Prop Recall</span>
              <strong>Repeat symbolic objects</strong>
              <p>Hero props should recur at payoff moments so the generated sequence reads like one directed film.</p>
            </article>
          </div>
        </article>
      </div>

      <article className="studio-card">
        <div className="studio-card-head">
          <div>
            <p className="panel-kicker">Reference Board</p>
            <h3>All project anchors</h3>
          </div>
        </div>
        <div className="studio-character-grid studio-character-grid-wide">
          {entities.length === 0 ? (
            <div className="studio-empty">
              No character anchors yet. Run the director workflow to generate characters, locations,
              and props for this project.
            </div>
          ) : (
            supportingEntities.concat(featuredCharacters).map((entity) => (
              <article
                key={entity.id}
                className={`studio-character-card studio-character-card-${getEntityTone(
                  entity.category,
                )}`}
              >
                <span>{entity.category}</span>
                <strong>{entity.name}</strong>
                <p>{entity.summary}</p>
                <p>{entity.visualAnchor}</p>
                <code>{entity.signatureLook}</code>
              </article>
            ))
          )}
        </div>
      </article>
    </section>
  )
}

const workspaceStageMap: Array<{
  id: WorkflowStageId
  label: string
  helper: string
  count: (state: AppState) => string
}> = [
  {
    id: 'idea',
    label: 'Prompt',
    helper: 'Idea, ratio, style, duration',
    count: (state) => `${state.idea.trim().length} chars`,
  },
  {
    id: 'settings',
    label: 'Providers',
    helper: 'Text, image, and video routing',
    count: (state) =>
      `${state.settings.textProvider} / ${state.settings.imageProvider} / ${state.settings.videoProvider}`,
  },
  {
    id: 'script',
    label: 'Script',
    helper: 'Title, beats, voiceover',
    count: (state) => `${state.script?.beats.length ?? 0} beats`,
  },
  {
    id: 'entities',
    label: 'Entities',
    helper: 'Characters, props, and locations',
    count: (state) => `${state.entities.length} records`,
  },
  {
    id: 'storyboard',
    label: 'Storyboard',
    helper: 'Shot plan and prompt sheet',
    count: (state) => `${state.storyboard.length} shots`,
  },
  {
    id: 'timeline',
    label: 'Timeline',
    helper: 'Clip layout and trim controls',
    count: (state) => `${state.timeline.length} clips`,
  },
  {
    id: 'assets',
    label: 'Assets',
    helper: 'Queued media jobs and retries',
    count: (state) => `${state.assetJobs.length} jobs`,
  },
  {
    id: 'logs',
    label: 'Logs',
    helper: 'Execution trace and snapshots',
    count: (state) => `${state.logs.length} events`,
  },
]

export function WorkspaceNavigatorPanel({
  routeCatalog,
  state,
  onJumpToStage,
}: {
  routeCatalog?: RouteCatalogContext | null
  state: AppState
  onJumpToStage: (stageId: WorkflowStageId) => void
}) {
  return (
    <section className="workspace-nav-shell">
      <article className="workspace-nav-card">
        <p className="panel-kicker">Workspace Map</p>
        <h3>Director control room</h3>
        <p className="studio-muted">
          This rail turns the workspace into a navigable studio surface instead of one long page.
        </p>
        <div className="workspace-nav-list">
          {workspaceStageMap.map((stage) => (
            <button
              key={stage.id}
              type="button"
              className="workspace-nav-item"
              onClick={() => onJumpToStage(stage.id)}
            >
              <span>{stage.label}</span>
              <strong>{stage.count(state)}</strong>
              <p>{stage.helper}</p>
            </button>
          ))}
        </div>
      </article>

      <article className="workspace-nav-card workspace-nav-card-strong">
        <p className="panel-kicker">Current Project</p>
        <h3>{routeCatalog?.session.title ?? 'Workspace Session'}</h3>
        <div className="workspace-mini-stats">
          <span>{routeCatalog?.base.title ?? 'Series'}</span>
          <span>{routeCatalog?.episode.title ?? 'Episode'}</span>
        </div>
        <code>{state.settings.aspectRatio}</code>
      </article>
    </section>
  )
}
