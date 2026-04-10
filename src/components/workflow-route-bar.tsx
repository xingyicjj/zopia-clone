import { getRouteLabel } from '../lib/routes'
import type {
  RouteCatalogBrowser,
  RouteCatalogContext,
  RouteRecordKind,
  RouteContext,
} from '../types'
import { RouteTitleEditor } from './route-title-editor'

function renderSessionStatus(
  routeCatalog?: RouteCatalogContext | null,
  routeCatalogReady?: boolean,
) {
  if (routeCatalog) {
    if (routeCatalog.session.status === 'running') {
      return '运行中'
    }

    if (routeCatalog.session.status === 'succeeded') {
      return '已完成'
    }

    if (routeCatalog.session.status === 'failed') {
      return '失败'
    }

    return '待开始'
  }

  return routeCatalogReady ? '离线' : '同步中'
}

export function WorkflowRouteBar({
  route,
  routeCatalog,
  routeCatalogReady,
  routeBrowser,
  routeBrowserReady,
  renamingKind,
  onOpenBase,
  onOpenEpisode,
  onOpenSession,
  onRenameRoute,
  onNewBase,
  onNewSession,
  onNewEpisode,
  onCopyLink,
}: {
  route: RouteContext
  routeCatalog?: RouteCatalogContext | null
  routeCatalogReady?: boolean
  routeBrowser?: RouteCatalogBrowser
  routeBrowserReady?: boolean
  renamingKind?: RouteRecordKind | null
  onOpenBase: (baseId: string) => void
  onOpenEpisode: (episodeId: string) => void
  onOpenSession: (sessionId: string) => void
  onRenameRoute: (kind: RouteRecordKind, title: string) => Promise<void> | void
  onNewBase: () => void
  onNewSession: () => void
  onNewEpisode: () => void
  onCopyLink: () => void
}) {
  const baseOptions = routeBrowser?.bases ?? []
  const episodeOptions = (routeBrowser?.episodes ?? []).filter(
    (episode) => episode.baseId === route.baseId,
  )
  const sessionOptions = (routeBrowser?.sessions ?? []).filter(
    (session) => session.baseId === route.baseId && session.episodeId === route.episodeId,
  )

  const baseTitle = routeCatalog?.base.title ?? getRouteLabel(route.baseId)
  const episodeTitle = routeCatalog?.episode.title ?? getRouteLabel(route.episodeId)
  const sessionTitle = routeCatalog?.session.title ?? getRouteLabel(route.sessionId)

  return (
    <section className="route-shell">
      <div className="route-meta">
        <div className="route-card">
          <span>Series</span>
          <strong>{baseTitle}</strong>
          <RouteTitleEditor
            label="基座名称"
            value={baseTitle}
            placeholder="重命名基座"
            disabled={!routeCatalog}
            saving={renamingKind === 'base'}
            onSave={(title) => onRenameRoute('base', title)}
          />
        </div>
        <div className="route-card">
          <span>Episode</span>
          <strong>{episodeTitle}</strong>
          <RouteTitleEditor
            label="章节名称"
            value={episodeTitle}
            placeholder="重命名章节"
            disabled={!routeCatalog}
            saving={renamingKind === 'episode'}
            onSave={(title) => onRenameRoute('episode', title)}
          />
        </div>
        <div className="route-card">
          <span>Project</span>
          <strong>{sessionTitle}</strong>
          <RouteTitleEditor
            label="会话名称"
            value={sessionTitle}
            placeholder="重命名会话"
            disabled={!routeCatalog}
            saving={renamingKind === 'session'}
            onSave={(title) => onRenameRoute('session', title)}
          />
        </div>
        <div className="route-card">
          <span>服务端会话</span>
          <strong>{renderSessionStatus(routeCatalog, routeCatalogReady)}</strong>
        </div>
      </div>

      <div className="field-grid">
        <label className="field asset-filter">
          <span>最近基座</span>
          <select
            aria-label="最近基座"
            value={route.baseId}
            onChange={(event) => onOpenBase(event.target.value)}
            disabled={!routeBrowserReady || baseOptions.length === 0}
          >
            <option value={route.baseId}>{baseTitle}</option>
            {baseOptions
              .filter((base) => base.id !== route.baseId)
              .map((base) => (
                <option key={base.id} value={base.id}>
                  {base.title}
                </option>
              ))}
          </select>
        </label>

        <label className="field asset-filter">
          <span>最近章节</span>
          <select
            aria-label="最近章节"
            value={route.episodeId}
            onChange={(event) => onOpenEpisode(event.target.value)}
            disabled={!routeBrowserReady || episodeOptions.length === 0}
          >
            <option value={route.episodeId}>{episodeTitle}</option>
            {episodeOptions
              .filter((episode) => episode.id !== route.episodeId)
              .map((episode) => (
                <option key={episode.id} value={episode.id}>
                  {episode.title}
                </option>
              ))}
          </select>
        </label>

        <label className="field asset-filter">
          <span>最近会话</span>
          <select
            aria-label="最近会话"
            value={route.sessionId}
            onChange={(event) => onOpenSession(event.target.value)}
            disabled={!routeBrowserReady || sessionOptions.length === 0}
          >
            <option value={route.sessionId}>{sessionTitle}</option>
            {sessionOptions
              .filter((session) => session.id !== route.sessionId)
              .map((session) => (
                <option key={session.id} value={session.id}>
                  {session.title}
                </option>
              ))}
          </select>
        </label>
      </div>

      <div className="route-actions">
        <button type="button" className="ghost-button" onClick={onNewBase}>
          New Series
        </button>
        <button type="button" className="ghost-button" onClick={onNewEpisode}>
          New Episode
        </button>
        <button type="button" className="ghost-button" onClick={onNewSession}>
          New Project
        </button>
        <button type="button" className="ghost-button" onClick={onCopyLink}>
          Copy Link
        </button>
      </div>
    </section>
  )
}
