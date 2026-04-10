import { useEffect, useMemo } from 'react'
import './App.css'
import {
  AssetLibraryPanel,
  CharactersPanel,
  DownloadAppPanel,
  OpenClawGatewayPanel,
  ProjectsOverviewPanel,
  SeedanceStudioPanel,
  StudioTopNav,
  WorkspaceNavigatorPanel,
} from './components/studio-pages'
import {
  StudioBanner,
  StudioCanvasSection,
  StudioHero,
  StudioHomePanel,
  StudioSteps,
} from './components/studio-shell'
import {
  DashboardPanels,
} from './components/dashboard-sections'
import { SessionRunHistoryPanel } from './components/session-run-history-panel'
import { WorkflowRouteBar } from './components/workflow-route-bar'
import { useWorkspaceController } from './hooks/use-workspace-controller'
import {
  buildLocaleRoute,
  buildNextBaseRoute,
  buildNextEpisodeRoute,
  buildNextSessionRoute,
  buildViewRoute,
  parseRouteContext,
} from './lib/routes'
import {
  resolveAbsoluteRouteHref,
  resolveBaseRouteHref,
  resolveEpisodeRouteHref,
  resolveSessionRouteHref,
} from './lib/route-navigation'

function App() {
  const route = useMemo(() => parseRouteContext(), [])
  const controller = useWorkspaceController(route)
  const isHomeView = route.view === 'home'

  useEffect(() => {
    if (window.location.pathname + window.location.search !== route.href) {
      window.history.replaceState({}, '', route.href)
    }
  }, [route.href])

  useEffect(() => {
    document.documentElement.lang = route.locale
  }, [route.locale])

  function handleOpenRoute(href: string) {
    window.location.assign(href)
  }

  function handleOpenView(view: typeof route.view) {
    handleOpenRoute(buildViewRoute(route, view).href)
  }

  function handleSwitchLocale(locale: 'zh' | 'en') {
    handleOpenRoute(buildLocaleRoute(route, locale).href)
  }

  function handleOpenBase(baseId: string) {
    handleOpenRoute(resolveBaseRouteHref(route, controller.routeBrowser, baseId))
  }

  function handleOpenEpisode(episodeId: string) {
    handleOpenRoute(resolveEpisodeRouteHref(route, controller.routeBrowser, episodeId))
  }

  function handleOpenSession(sessionId: string) {
    handleOpenRoute(resolveSessionRouteHref(route, sessionId))
  }

  async function handleCopyLink() {
    const absoluteHref = resolveAbsoluteRouteHref(route, window.location.origin)

    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(absoluteHref)
      return
    }

    window.prompt('复制这个链接', absoluteHref)
  }

  return (
    <div className={`app-shell ${isHomeView ? 'app-shell-home' : ''}`}>
      {isHomeView ? null : (
        <>
          <StudioHero
            locale={route.locale}
            status={controller.state.run.status}
            completedAt={controller.state.run.completedAt}
            pendingAssetCount={controller.pendingAssetCount}
          />
          <StudioTopNav
            locale={route.locale}
            activeView={route.view}
            onNavigate={handleOpenView}
            onSwitchLocale={handleSwitchLocale}
          />
        </>
      )}

      {isHomeView ? (
        <StudioHomePanel
          activeView={route.view}
          idea={controller.state.idea}
          canRun={
            controller.state.run.status !== 'running' && Boolean(controller.state.idea.trim())
          }
          route={route}
          routeCatalog={controller.routeCatalog}
          routeBrowser={controller.routeBrowser}
          onIdeaChange={controller.handleIdeaChange}
          onRun={controller.handleRun}
          onOpenBase={handleOpenBase}
          onOpenEpisode={handleOpenEpisode}
          onOpenSession={handleOpenSession}
          onNavigateView={handleOpenView}
          onNewBase={() => handleOpenRoute(buildNextBaseRoute(route).href)}
          onNewSession={() => handleOpenRoute(buildNextSessionRoute(route).href)}
          onNewEpisode={() => handleOpenRoute(buildNextEpisodeRoute(route).href)}
          locale={route.locale}
          onSwitchLocale={handleSwitchLocale}
        />
      ) : null}

      {route.view === 'download' ? (
        <DownloadAppPanel
          onNavigateOpenClaw={() => handleOpenView('openclaw')}
          onNavigateSeedance={() => handleOpenView('seedance')}
          onNavigateWorkspace={() => handleOpenView('workspace')}
          onNavigateProjects={() => handleOpenView('projects')}
        />
      ) : null}

      {route.view === 'openclaw' ? (
        <OpenClawGatewayPanel
          onNavigateWorkspace={() => handleOpenView('workspace')}
          onNavigateProjects={() => handleOpenView('projects')}
          onNavigateSeedance={() => handleOpenView('seedance')}
        />
      ) : null}

      {route.view === 'seedance' ? (
        <SeedanceStudioPanel
          state={controller.state}
          pendingAssetCount={controller.pendingAssetCount}
          onIdeaChange={controller.handleIdeaChange}
          onRun={controller.handleRun}
          onNavigateWorkspace={() => handleOpenView('workspace')}
          onNavigateAssets={() => handleOpenView('assets')}
        />
      ) : null}

      {route.view === 'projects' ? (
        <>
          <WorkflowRouteBar
            route={route}
            routeCatalog={controller.routeCatalog}
            routeCatalogReady={controller.routeCatalogReady}
            routeBrowser={controller.routeBrowser}
            routeBrowserReady={controller.routeBrowserReady}
            renamingKind={controller.renamingKind}
            onOpenBase={handleOpenBase}
            onOpenEpisode={handleOpenEpisode}
            onOpenSession={handleOpenSession}
            onRenameRoute={controller.handleRenameRoute}
            onNewBase={() => handleOpenRoute(buildNextBaseRoute(route).href)}
            onNewSession={() => handleOpenRoute(buildNextSessionRoute(route).href)}
            onNewEpisode={() => handleOpenRoute(buildNextEpisodeRoute(route).href)}
            onCopyLink={() => void handleCopyLink()}
          />
          <ProjectsOverviewPanel
            route={route}
            routeCatalog={controller.routeCatalog}
            routeBrowser={controller.routeBrowser}
            sessionRuns={controller.sessionRuns}
            onOpenBase={handleOpenBase}
            onOpenEpisode={handleOpenEpisode}
            onOpenSession={handleOpenSession}
          />
          <SessionRunHistoryPanel
            sessionTitle={controller.routeCatalog?.session.title}
            sessionRuns={controller.sessionRuns}
            sessionRunsReady={controller.sessionRunsReady}
            selectedSessionRunId={controller.selectedSessionRunId}
            sessionRunDetail={controller.sessionRunDetail}
            sessionRunDetailReady={controller.sessionRunDetailReady}
            compareSessionRunId={controller.compareSessionRunId}
            compareSessionRunDetail={controller.compareSessionRunDetail}
            compareSessionRunDetailReady={controller.compareSessionRunDetailReady}
            currentState={controller.state}
            onSelectSessionRun={controller.handleSelectSessionRun}
            onCompareSessionRun={controller.handleCompareSessionRun}
            onRestoreSnapshot={controller.handleRestoreSnapshot}
          />
        </>
      ) : null}

      {route.view === 'assets' ? (
        <>
          <WorkflowRouteBar
            route={route}
            routeCatalog={controller.routeCatalog}
            routeCatalogReady={controller.routeCatalogReady}
            routeBrowser={controller.routeBrowser}
            routeBrowserReady={controller.routeBrowserReady}
            renamingKind={controller.renamingKind}
            onOpenBase={handleOpenBase}
            onOpenEpisode={handleOpenEpisode}
            onOpenSession={handleOpenSession}
            onRenameRoute={controller.handleRenameRoute}
            onNewBase={() => handleOpenRoute(buildNextBaseRoute(route).href)}
            onNewSession={() => handleOpenRoute(buildNextSessionRoute(route).href)}
            onNewEpisode={() => handleOpenRoute(buildNextEpisodeRoute(route).href)}
            onCopyLink={() => void handleCopyLink()}
          />
          <AssetLibraryPanel
            assetJobs={controller.state.assetJobs}
            storyboard={controller.state.storyboard}
            timeline={controller.state.timeline}
          />
        </>
      ) : null}

      {route.view === 'characters' ? (
        <>
          <WorkflowRouteBar
            route={route}
            routeCatalog={controller.routeCatalog}
            routeCatalogReady={controller.routeCatalogReady}
            routeBrowser={controller.routeBrowser}
            routeBrowserReady={controller.routeBrowserReady}
            renamingKind={controller.renamingKind}
            onOpenBase={handleOpenBase}
            onOpenEpisode={handleOpenEpisode}
            onOpenSession={handleOpenSession}
            onRenameRoute={controller.handleRenameRoute}
            onNewBase={() => handleOpenRoute(buildNextBaseRoute(route).href)}
            onNewSession={() => handleOpenRoute(buildNextSessionRoute(route).href)}
            onNewEpisode={() => handleOpenRoute(buildNextEpisodeRoute(route).href)}
            onCopyLink={() => void handleCopyLink()}
          />
          <CharactersPanel entities={controller.state.entities} />
        </>
      ) : null}

      {route.view === 'workspace' ? (
        <div className="workspace-studio-shell">
          <aside className="workspace-side-rail">
            <WorkspaceNavigatorPanel
              routeCatalog={controller.routeCatalog}
              state={controller.state}
              onJumpToStage={controller.scrollToStagePanel}
            />
          </aside>

          <div className="workspace-center-stack">
            <WorkflowRouteBar
              route={route}
              routeCatalog={controller.routeCatalog}
              routeCatalogReady={controller.routeCatalogReady}
              routeBrowser={controller.routeBrowser}
              routeBrowserReady={controller.routeBrowserReady}
              renamingKind={controller.renamingKind}
              onOpenBase={handleOpenBase}
              onOpenEpisode={handleOpenEpisode}
              onOpenSession={handleOpenSession}
              onRenameRoute={controller.handleRenameRoute}
              onNewBase={() => handleOpenRoute(buildNextBaseRoute(route).href)}
              onNewSession={() => handleOpenRoute(buildNextSessionRoute(route).href)}
              onNewEpisode={() => handleOpenRoute(buildNextEpisodeRoute(route).href)}
              onCopyLink={() => void handleCopyLink()}
            />
            <StudioBanner
              status={controller.state.run.status}
              summary={controller.state.run.summary}
              canRun={
                controller.state.run.status !== 'running' && Boolean(controller.state.idea.trim())
              }
              onRun={controller.handleRun}
              onSaveSnapshot={controller.handleSaveSnapshot}
              onReset={controller.handleReset}
            />
            <StudioSteps steps={controller.state.run.steps} />
            <StudioCanvasSection
              state={controller.state}
              selectedNodeId={controller.selectedCanvasNodeId}
              onSelectNode={controller.handleCanvasNodeSelect}
              onJumpToNode={controller.scrollToStagePanel}
              onChangeGraph={controller.handleOrchestrationChange}
            />
            <DashboardPanels
              state={controller.state}
              workspace={controller.workspace}
              panelRefs={controller.panelRefs}
              assetKindFilter={controller.assetKindFilter}
              assetStatusFilter={controller.assetStatusFilter}
              assetBusyIds={controller.assetBusyIds}
              filteredAssetJobs={controller.filteredAssetJobs}
              visibleFailedAssetJobs={controller.visibleFailedAssetJobs}
              visibleRefreshableAssetJobs={controller.visibleRefreshableAssetJobs}
              setAssetKindFilter={controller.setAssetKindFilter}
              setAssetStatusFilter={controller.setAssetStatusFilter}
              handleIdeaChange={controller.handleIdeaChange}
              handleSettingChange={controller.handleSettingChange}
              handleTimelineReorder={controller.handleTimelineReorder}
              handleTimelineTrackChange={controller.handleTimelineTrackChange}
              handleTimelinePlace={controller.handleTimelinePlace}
              handleTimelineDuplicate={controller.handleTimelineDuplicate}
              handleTimelineDelete={controller.handleTimelineDelete}
              handleTimelineInsertGapBefore={controller.handleTimelineInsertGapBefore}
              handleTimelineCloseGapBefore={controller.handleTimelineCloseGapBefore}
              handleTimelineDurationChange={controller.handleTimelineDurationChange}
              handleTimelineTrim={controller.handleTimelineTrim}
              handleTimelineSplit={controller.handleTimelineSplit}
              handleExportJson={controller.handleExportJson}
              handleExportMarkdown={controller.handleExportMarkdown}
              handleExportStoryboardCsv={controller.handleExportStoryboardCsv}
              handleBatchRefreshVisible={controller.handleBatchRefreshVisible}
              handleBatchRetryFailed={controller.handleBatchRetryFailed}
              handleRefreshAssetJob={controller.handleRefreshAssetJob}
              handleRetryAssetJob={controller.handleRetryAssetJob}
              handleRestoreSnapshot={controller.handleRestoreSnapshot}
              handleDeleteSnapshot={controller.handleDeleteSnapshot}
              getImageJob={controller.getImageJob}
              getVideoJob={controller.getVideoJob}
            />
          </div>

          <aside className="workspace-side-rail workspace-history-rail">
            <SessionRunHistoryPanel
              sessionTitle={controller.routeCatalog?.session.title}
              sessionRuns={controller.sessionRuns}
              sessionRunsReady={controller.sessionRunsReady}
              selectedSessionRunId={controller.selectedSessionRunId}
              sessionRunDetail={controller.sessionRunDetail}
              sessionRunDetailReady={controller.sessionRunDetailReady}
              compareSessionRunId={controller.compareSessionRunId}
              compareSessionRunDetail={controller.compareSessionRunDetail}
              compareSessionRunDetailReady={controller.compareSessionRunDetailReady}
              currentState={controller.state}
              onSelectSessionRun={controller.handleSelectSessionRun}
              onCompareSessionRun={controller.handleCompareSessionRun}
              onRestoreSnapshot={controller.handleRestoreSnapshot}
            />
          </aside>
        </div>
      ) : null}
    </div>
  )
}

export default App
