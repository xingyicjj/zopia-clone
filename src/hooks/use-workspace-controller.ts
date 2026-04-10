import { useEffect, useRef, useState, type RefObject } from 'react'
import {
  pollAssetJobs,
  refreshAssetJob as refreshAssetJobRequest,
  retryAssetJob as retryAssetJobRequest,
} from '../lib/client-assets'
import { loadRouteBrowser } from '../lib/client-route-browser'
import { loadRouteCatalog } from '../lib/client-route-context'
import { updateRouteTitle } from '../lib/client-route-title'
import { loadSessionRunDetail, loadSessionRuns } from '../lib/client-session-runs'
import { loadRemoteWorkspace, saveRemoteWorkspace } from '../lib/client-workspace'
import { runClientWorkflow } from '../lib/client-workflow'
import {
  buildProjectMarkdown,
  buildStoryboardCsv,
  buildWorkflowExportJson,
  downloadTextFile,
  getExportFileStem,
} from '../lib/export'
import { applyAssetJobUpdates, createRunningSteps } from '../lib/app-helpers'
import {
  closeGapBeforeTimelineItem,
  getTrackEnd,
  insertGapBeforeTimelineItem,
  insertTimelineItem,
  placeTimelineItem,
  removeTimelineItem,
  reorderTimeline,
  resolveTimeline,
} from '../lib/timeline-layout'
import { loadWorkspace, saveWorkspace } from '../lib/storage'
import {
  cloneOrchestrationGraph,
  createInitialState,
  createSnapshot,
  snapshotToState,
} from '../lib/workspace-state'
import type {
  AppState,
  ProjectSnapshot,
  OrchestrationGraph,
  RouteCatalogBrowser,
  RouteCatalogContext,
  RouteContext,
  RouteRecordKind,
  SessionRunRecord,
  Settings,
  WorkflowStageId,
  WorkspaceState,
} from '../types'

function createSplitTimelineId(itemId: string) {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${itemId}-split-${crypto.randomUUID().slice(0, 8)}`
  }

  return `${itemId}-split-${Date.now().toString(36)}`
}

function createTimelineDuplicateId(itemId: string) {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${itemId}-copy-${crypto.randomUUID().slice(0, 8)}`
  }

  return `${itemId}-copy-${Date.now().toString(36)}`
}

function markTimelineAssetDirty<T extends AppState['timeline'][number]>(item: T): T {
  return {
    ...item,
    assetStatus: 'ready',
    assetJobId: undefined,
    externalUrl: undefined,
  }
}

export function useWorkspaceController(route: RouteContext) {
  const [workspace, setWorkspace] = useState<WorkspaceState>(() =>
    loadWorkspace(createInitialState(), { sessionId: route.sessionId }),
  )
  const [remoteWorkspaceReady, setRemoteWorkspaceReady] = useState(false)
  const [routeCatalog, setRouteCatalog] = useState<RouteCatalogContext | null>(null)
  const [routeCatalogReady, setRouteCatalogReady] = useState(false)
  const [routeBrowser, setRouteBrowser] = useState<RouteCatalogBrowser>({
    bases: [],
    episodes: [],
    sessions: [],
  })
  const [routeBrowserReady, setRouteBrowserReady] = useState(false)
  const [sessionRuns, setSessionRuns] = useState<SessionRunRecord[]>([])
  const [sessionRunsReady, setSessionRunsReady] = useState(false)
  const [selectedSessionRunId, setSelectedSessionRunId] = useState<string | null>(null)
  const [sessionRunDetail, setSessionRunDetail] = useState<ProjectSnapshot | null>(null)
  const [sessionRunDetailReady, setSessionRunDetailReady] = useState(false)
  const [compareSessionRunId, setCompareSessionRunId] = useState<string | null>(null)
  const [compareSessionRunDetail, setCompareSessionRunDetail] = useState<ProjectSnapshot | null>(
    null,
  )
  const [compareSessionRunDetailReady, setCompareSessionRunDetailReady] = useState(true)
  const [renamingKind, setRenamingKind] = useState<RouteRecordKind | null>(null)
  const [selectedCanvasNodeId, setSelectedCanvasNodeId] = useState('node-idea')
  const [assetKindFilter, setAssetKindFilter] = useState<'all' | 'image' | 'video'>('all')
  const [assetStatusFilter, setAssetStatusFilter] = useState<
    'all' | 'queued' | 'processing' | 'completed' | 'failed'
  >('all')
  const [assetBusyIds, setAssetBusyIds] = useState<string[]>([])
  const panelRefs: Record<WorkflowStageId, RefObject<HTMLElement | null>> = {
    idea: useRef<HTMLElement | null>(null),
    settings: useRef<HTMLElement | null>(null),
    script: useRef<HTMLElement | null>(null),
    entities: useRef<HTMLElement | null>(null),
    storyboard: useRef<HTMLElement | null>(null),
    timeline: useRef<HTMLElement | null>(null),
    assets: useRef<HTMLElement | null>(null),
    logs: useRef<HTMLElement | null>(null),
  }
  const syncedRunSnapshotIdRef = useRef<string | null>(null)

  const state = workspace.current

  useEffect(() => {
    const localWorkspace = loadWorkspace(createInitialState(), { sessionId: route.sessionId })
    let cancelled = false

    setWorkspace(localWorkspace)
    setRemoteWorkspaceReady(false)
    setRouteCatalog(null)
    setRouteCatalogReady(false)
    setRouteBrowser({ bases: [], episodes: [], sessions: [] })
    setRouteBrowserReady(false)
    setSessionRuns([])
    setSessionRunsReady(false)
    setSelectedSessionRunId(null)
    setSessionRunDetail(null)
    setSessionRunDetailReady(false)
    setCompareSessionRunId(null)
    setCompareSessionRunDetail(null)
    setCompareSessionRunDetailReady(true)
    setRenamingKind(null)
    syncedRunSnapshotIdRef.current = null
    setSelectedCanvasNodeId('node-idea')
    setAssetKindFilter('all')
    setAssetStatusFilter('all')

    async function hydrateRemoteWorkspace() {
      try {
        const remoteWorkspace = await loadRemoteWorkspace()

        if (!cancelled && remoteWorkspace) {
          setWorkspace(remoteWorkspace)
        }
      } catch {
        // Keep local workspace as the offline fallback.
      } finally {
        if (!cancelled) {
          setRemoteWorkspaceReady(true)
        }
      }
    }

    async function hydrateRouteCatalog() {
      try {
        const nextRouteCatalog = await loadRouteCatalog()

        if (!cancelled) {
          setRouteCatalog(nextRouteCatalog)
        }
      } catch {
        // Fall back to the URL-only route display when the local API is unavailable.
      } finally {
        if (!cancelled) {
          setRouteCatalogReady(true)
        }
      }
    }

    async function hydrateRouteBrowser() {
      try {
        const nextRouteBrowser = await loadRouteBrowser()

        if (!cancelled) {
          setRouteBrowser(nextRouteBrowser)
        }
      } catch {
        // Keep route switching UI in URL-only mode when API is unavailable.
      } finally {
        if (!cancelled) {
          setRouteBrowserReady(true)
        }
      }
    }

    void hydrateRemoteWorkspace()
    void hydrateRouteCatalog()
    void hydrateRouteBrowser()
    void refreshSessionRuns(true)

    return () => {
      cancelled = true
    }
  }, [route.sessionId])

  useEffect(() => {
    saveWorkspace(workspace, { sessionId: route.sessionId })
  }, [route.sessionId, workspace])

  async function refreshRouteData() {
    try {
      const [nextRouteCatalog, nextRouteBrowser] = await Promise.all([
        loadRouteCatalog(),
        loadRouteBrowser(),
      ])

      setRouteCatalog(nextRouteCatalog)
      setRouteCatalogReady(true)
      setRouteBrowser(nextRouteBrowser)
      setRouteBrowserReady(true)
    } catch {
      setRouteCatalogReady(true)
      setRouteBrowserReady(true)
    }
  }

  async function refreshSessionRuns(preferLatest = false) {
    try {
      const nextSessionRuns = await loadSessionRuns()
      setSessionRuns(nextSessionRuns)
      setSessionRunsReady(true)
      setSelectedSessionRunId((current) => {
        if (nextSessionRuns.length === 0) {
          return null
        }

        if (preferLatest) {
          return nextSessionRuns[0]?.snapshotId ?? null
        }

        return nextSessionRuns.some((run) => run.snapshotId === current)
          ? (current ?? nextSessionRuns[0]?.snapshotId ?? null)
          : (nextSessionRuns[0]?.snapshotId ?? null)
      })
      setCompareSessionRunId((current) =>
        current && nextSessionRuns.some((run) => run.snapshotId === current) ? current : null,
      )
    } catch {
      setSessionRunsReady(true)
    }
  }

  useEffect(() => {
    if (!selectedSessionRunId) {
      setSessionRunDetail(null)
      setSessionRunDetailReady(true)
      return
    }

    const snapshotId = selectedSessionRunId
    let cancelled = false
    setSessionRunDetailReady(false)

    async function hydrateSessionRunDetail() {
      try {
        const snapshot = await loadSessionRunDetail(snapshotId)

        if (!cancelled) {
          setSessionRunDetail(snapshot)
        }
      } catch {
        if (!cancelled) {
          setSessionRunDetail(null)
        }
      } finally {
        if (!cancelled) {
          setSessionRunDetailReady(true)
        }
      }
    }

    void hydrateSessionRunDetail()

    return () => {
      cancelled = true
    }
  }, [selectedSessionRunId])

  useEffect(() => {
    if (!compareSessionRunId) {
      setCompareSessionRunDetail(null)
      setCompareSessionRunDetailReady(true)
      return
    }

    const snapshotId = compareSessionRunId
    let cancelled = false
    setCompareSessionRunDetailReady(false)

    async function hydrateCompareSessionRunDetail() {
      try {
        const snapshot = await loadSessionRunDetail(snapshotId)

        if (!cancelled) {
          setCompareSessionRunDetail(snapshot)
        }
      } catch {
        if (!cancelled) {
          setCompareSessionRunDetail(null)
        }
      } finally {
        if (!cancelled) {
          setCompareSessionRunDetailReady(true)
        }
      }
    }

    void hydrateCompareSessionRunDetail()

    return () => {
      cancelled = true
    }
  }, [compareSessionRunId])

  useEffect(() => {
    if (!remoteWorkspaceReady) {
      return
    }

    const timerId = window.setTimeout(() => {
      void saveRemoteWorkspace(workspace)
        .then(() => {
          const latestRunSnapshotId =
            workspace.history.find((snapshot) => snapshot.source === 'run')?.snapshotId ?? null

          if (
            latestRunSnapshotId &&
            latestRunSnapshotId !== syncedRunSnapshotIdRef.current
          ) {
            syncedRunSnapshotIdRef.current = latestRunSnapshotId
            void refreshSessionRuns(true)
          }
        })
        .catch(() => {
          // Keep local cache authoritative when the local API is unavailable.
        })
    }, 300)

    return () => {
      window.clearTimeout(timerId)
    }
  }, [remoteWorkspaceReady, route.sessionId, workspace])

  useEffect(() => {
    const pendingAssetJobIds = state.assetJobs
      .filter((job) => job.status === 'queued' || job.status === 'processing')
      .map((job) => job.id)

    if (pendingAssetJobIds.length === 0) {
      return
    }

    let cancelled = false

    async function refreshAssetJobs() {
      try {
        const jobs = await pollAssetJobs(pendingAssetJobIds)

        if (cancelled || jobs.length === 0) {
          return
        }

        setWorkspace((currentWorkspace) => ({
          ...currentWorkspace,
          current: applyAssetJobUpdates(currentWorkspace.current, jobs),
        }))
      } catch {
        // Keep polling opportunistically when the local API is available.
      }
    }

    const timerId = window.setInterval(() => {
      void refreshAssetJobs()
    }, 1500)

    void refreshAssetJobs()

    return () => {
      cancelled = true
      window.clearInterval(timerId)
    }
  }, [state.assetJobs])

  function setCurrent(updater: AppState | ((current: AppState) => AppState)) {
    setWorkspace((currentWorkspace) => ({
      ...currentWorkspace,
      current:
        typeof updater === 'function' ? updater(currentWorkspace.current) : updater,
    }))
  }

  function pushSnapshot(snapshot: ProjectSnapshot) {
    setWorkspace((currentWorkspace) => ({
      ...currentWorkspace,
      history: [snapshot, ...currentWorkspace.history].slice(0, 8),
    }))
  }

  function scrollToStagePanel(nodeId: WorkflowStageId) {
    panelRefs[nodeId].current?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    })
  }

  function handleCanvasNodeSelect(nodeId: string, stageId?: WorkflowStageId) {
    setSelectedCanvasNodeId(nodeId)

    if (stageId) {
      scrollToStagePanel(stageId)
    }
  }

  function handleIdeaChange(value: string) {
    setCurrent((current) => ({
      ...current,
      idea: value,
    }))
  }

  function handleSettingChange<K extends keyof Settings>(key: K, value: Settings[K]) {
    setCurrent((current) => ({
      ...current,
      settings: {
        ...current.settings,
        [key]: value,
      },
    }))
  }

  function handleOrchestrationChange(graph: OrchestrationGraph) {
    setCurrent((current) => ({
      ...current,
      orchestration: cloneOrchestrationGraph(graph),
    }))
  }

  function handleTimelineReorder(sourceId: string, targetId: string) {
    setCurrent((current) => {
      const sourceIndex = current.timeline.findIndex((item) => item.id === sourceId)
      const targetIndex = current.timeline.findIndex((item) => item.id === targetId)

      if (sourceIndex === -1 || targetIndex === -1 || sourceIndex === targetIndex) {
        return current
      }

      return {
        ...current,
        timeline: reorderTimeline(current.timeline, sourceId, targetId),
      }
    })
  }

  function handleTimelineTrackChange(itemId: string, trackId: string) {
    setCurrent((current) => {
      const currentItem = current.timeline.find((item) => item.id === itemId)

      if (!currentItem || currentItem.trackId === trackId) {
        return current
      }

      return {
        ...current,
        timeline: resolveTimeline(
          current.timeline.map((item) =>
            item.id === itemId
              ? {
                  ...item,
                  trackId,
                  startSeconds: getTrackEnd(current.timeline, trackId, itemId),
                }
              : item,
          ),
        ),
      }
    })
  }

  function handleTimelinePlace(itemId: string, trackId: string, startSeconds: number) {
    setCurrent((current) => ({
      ...current,
      timeline: placeTimelineItem(current.timeline, itemId, trackId, startSeconds),
    }))
  }

  function handleTimelineDuplicate(itemId: string) {
    setCurrent((current) => {
      const sourceItem = current.timeline.find((item) => item.id === itemId)

      if (!sourceItem) {
        return current
      }

      const duplicateId = createTimelineDuplicateId(sourceItem.id)

      const duplicateItem = markTimelineAssetDirty({
        ...sourceItem,
        id: duplicateId,
        label: `${sourceItem.label}（复制）`,
        startSeconds: sourceItem.startSeconds + sourceItem.durationSeconds,
        assetUrl: `mock://video/${duplicateId}`,
      })

      return {
        ...current,
        timeline: insertTimelineItem(current.timeline, duplicateItem, sourceItem.id),
      }
    })
  }

  function handleTimelineDelete(itemId: string) {
    setCurrent((current) => ({
      ...current,
      timeline: removeTimelineItem(current.timeline, itemId),
    }))
  }

  function handleTimelineInsertGapBefore(itemId: string, gapSeconds: number) {
    setCurrent((current) => ({
      ...current,
      timeline: insertGapBeforeTimelineItem(current.timeline, itemId, gapSeconds),
    }))
  }

  function handleTimelineCloseGapBefore(itemId: string) {
    setCurrent((current) => ({
      ...current,
      timeline: closeGapBeforeTimelineItem(current.timeline, itemId),
    }))
  }

  function handleTimelineDurationChange(itemId: string, durationSeconds: number) {
    setCurrent((current) => ({
      ...current,
      timeline: resolveTimeline(
        current.timeline.map((item) =>
          item.id === itemId ? markTimelineAssetDirty({ ...item, durationSeconds }) : item,
        ),
      ),
    }))
  }

  function handleTimelineTrim(
    itemId: string,
    edge: 'start' | 'end',
    amountSeconds: number,
  ) {
    setCurrent((current) => ({
      ...current,
      timeline: resolveTimeline(
        current.timeline.map((item) => {
          if (item.id !== itemId) {
            return item
          }

          if (edge === 'start') {
            const offsetSeconds = item.sourceOffsetSeconds ?? 0
            const extendAmount = Math.min(Math.max(-amountSeconds, 0), offsetSeconds)
            const trimAmount = Math.min(Math.max(amountSeconds, 0), item.durationSeconds - 2)

            if (trimAmount <= 0 && extendAmount <= 0) {
              return item
            }

            return markTimelineAssetDirty({
              ...item,
              durationSeconds:
                amountSeconds >= 0
                  ? item.durationSeconds - trimAmount
                  : item.durationSeconds + extendAmount,
              sourceOffsetSeconds:
                amountSeconds >= 0 ? offsetSeconds + trimAmount : offsetSeconds - extendAmount,
            })
          }

          const nextDuration =
            amountSeconds >= 0
              ? Math.max(2, item.durationSeconds - amountSeconds)
              : Math.max(2, Math.round(item.durationSeconds - amountSeconds))

          if (nextDuration === item.durationSeconds) {
            return item
          }

          return markTimelineAssetDirty({
            ...item,
            durationSeconds: nextDuration,
          })
        }),
      ),
    }))
  }

  function handleTimelineSplit(itemId: string, splitOffsetSeconds: number) {
    setCurrent((current) => {
      const targetIndex = current.timeline.findIndex((item) => item.id === itemId)

      if (targetIndex === -1) {
        return current
      }

      const targetItem = current.timeline[targetIndex]
      const splitPoint = Math.round(splitOffsetSeconds)

      if (splitPoint < 2 || targetItem.durationSeconds - splitPoint < 2) {
        return current
      }

      const nextTimeline = [...current.timeline]
      const secondItem = markTimelineAssetDirty({
        ...targetItem,
        id: createSplitTimelineId(targetItem.id),
        label: `${targetItem.label}（续）`,
        startSeconds: targetItem.startSeconds + splitPoint,
        durationSeconds: targetItem.durationSeconds - splitPoint,
        sourceOffsetSeconds: (targetItem.sourceOffsetSeconds ?? 0) + splitPoint,
      })

      nextTimeline[targetIndex] = markTimelineAssetDirty({
        ...targetItem,
        durationSeconds: splitPoint,
      })
      nextTimeline.splice(targetIndex + 1, 0, secondItem)

      return {
        ...current,
        timeline: resolveTimeline(nextTimeline),
      }
    })
  }

  async function handleRun() {
    const idea = state.idea.trim()

    if (!idea || state.run.status === 'running') {
      return
    }

    const input = {
      idea,
      settings: { ...state.settings },
      orchestration: cloneOrchestrationGraph(state.orchestration),
    }

    setCurrent((current) => ({
      ...current,
      idea,
      run: {
        ...current.run,
        status: 'running',
        summary: '总控正在协调整个流程。',
        steps: createRunningSteps(),
      },
    }))

    try {
      const result = await runClientWorkflow(input)
      setWorkspace((currentWorkspace) => {
        const nextState: AppState = {
          idea: input.idea,
          settings: { ...input.settings },
          script: result.script,
          entities: result.entities,
          storyboard: result.storyboard,
          timeline: result.timeline,
          assetJobs: result.assetJobs,
          logs: result.logs,
          run: result.run,
          orchestration: cloneOrchestrationGraph(input.orchestration),
        }

        const snapshot = createSnapshot(nextState, undefined, 'run')

        return {
          current: nextState,
          history: [snapshot, ...currentWorkspace.history].slice(0, 8),
        }
      })
    } catch (error) {
      const message =
        error instanceof Error ? error.message : '发生未知流程错误，本次运行未完成。'

      setCurrent((current) => ({
        ...current,
        run: {
          ...current.run,
          status: 'failed',
          summary: message,
          steps: current.run.steps.map((step) =>
            step.status === 'running' ? { ...step, status: 'failed' } : step,
          ),
        },
      }))
    } finally {
      void refreshRouteData()
    }
  }

  async function handleRenameRoute(kind: RouteRecordKind, title: string) {
    const nextTitle = title.trim()

    if (!nextTitle) {
      return
    }

    setRenamingKind(kind)

    try {
      const payload = await updateRouteTitle(kind, nextTitle)

      setRouteCatalog(payload.routeCatalog)
      setRouteCatalogReady(true)
      setRouteBrowser(payload.routeBrowser)
      setRouteBrowserReady(true)
    } catch {
      await refreshRouteData()
    } finally {
      setRenamingKind(null)
    }
  }

  function handleReset() {
    const nextState = createInitialState()
    setWorkspace({
      current: nextState,
      history: workspace.history,
    })
    setSelectedCanvasNodeId('node-idea')
    setAssetKindFilter('all')
    setAssetStatusFilter('all')
  }

  function handleSaveSnapshot() {
    pushSnapshot(createSnapshot(state, undefined, 'manual'))
  }

  function handleRestoreSnapshot(snapshotId: string) {
    const snapshot = workspace.history.find(
      (historyEntry) => historyEntry.snapshotId === snapshotId,
    )

    if (!snapshot) {
      return
    }

    setCurrent(snapshotToState(snapshot))
  }

  function handleSelectSessionRun(snapshotId: string) {
    setSelectedSessionRunId(snapshotId)
    setCompareSessionRunId((current) => (current === snapshotId ? null : current))
  }

  function handleCompareSessionRun(snapshotId: string | null) {
    if (!snapshotId || snapshotId === selectedSessionRunId) {
      setCompareSessionRunId(null)
      return
    }

    setCompareSessionRunId(snapshotId)
  }

  function handleDeleteSnapshot(snapshotId: string) {
    setWorkspace((currentWorkspace) => ({
      ...currentWorkspace,
      history: currentWorkspace.history.filter(
        (historyEntry) => historyEntry.snapshotId !== snapshotId,
      ),
    }))
  }

  function handleExportJson() {
    const exportedAt = new Date().toISOString()
    downloadTextFile(
      `${getExportFileStem(state)}.json`,
      buildWorkflowExportJson(state, exportedAt),
      'application/json',
    )
  }

  function handleExportMarkdown() {
    const exportedAt = new Date().toISOString()
    downloadTextFile(
      `${getExportFileStem(state)}.md`,
      buildProjectMarkdown(state, exportedAt),
      'text/markdown;charset=utf-8',
    )
  }

  function handleExportStoryboardCsv() {
    if (state.storyboard.length === 0) {
      return
    }

    downloadTextFile(
      `${getExportFileStem(state)}-storyboard.csv`,
      buildStoryboardCsv(state.storyboard),
      'text/csv;charset=utf-8',
    )
  }

  function getImageJob(sourceId: string) {
    return state.assetJobs.find((job) => job.kind === 'image' && job.sourceId === sourceId)
  }

  function getVideoJob(sourceId: string) {
    return state.assetJobs.find((job) => job.kind === 'video' && job.sourceId === sourceId)
  }

  async function handleRefreshAssetJob(assetJobId: string) {
    setAssetBusyIds((current) => [...new Set([...current, assetJobId])])

    try {
      const job = await refreshAssetJobRequest(assetJobId)

      setWorkspace((currentWorkspace) => ({
        ...currentWorkspace,
        current: applyAssetJobUpdates(currentWorkspace.current, [job]),
      }))
    } catch {
      // Keep UI stable when the local API is unavailable.
    } finally {
      setAssetBusyIds((current) => current.filter((id) => id !== assetJobId))
    }
  }

  async function handleRetryAssetJob(assetJobId: string) {
    setAssetBusyIds((current) => [...new Set([...current, assetJobId])])

    try {
      const job = await retryAssetJobRequest(assetJobId)

      setWorkspace((currentWorkspace) => ({
        ...currentWorkspace,
        current: applyAssetJobUpdates(currentWorkspace.current, [job]),
      }))
    } catch {
      // Keep UI stable when retry fails.
    } finally {
      setAssetBusyIds((current) => current.filter((id) => id !== assetJobId))
    }
  }

  const pendingAssetCount = state.assetJobs.filter(
    (job) => job.status === 'queued' || job.status === 'processing',
  ).length
  const filteredAssetJobs = state.assetJobs.filter((job) => {
    const matchesKind = assetKindFilter === 'all' || job.kind === assetKindFilter
    const matchesStatus = assetStatusFilter === 'all' || job.status === assetStatusFilter

    return matchesKind && matchesStatus
  })
  const visibleFailedAssetJobs = filteredAssetJobs.filter((job) => job.status === 'failed')
  const visibleRefreshableAssetJobs = filteredAssetJobs.filter(
    (job) => job.status === 'queued' || job.status === 'processing',
  )

  async function handleBatchRefreshVisible() {
    await Promise.all(visibleRefreshableAssetJobs.map((job) => handleRefreshAssetJob(job.id)))
  }

  async function handleBatchRetryFailed() {
    await Promise.all(visibleFailedAssetJobs.map((job) => handleRetryAssetJob(job.id)))
  }

  return {
    route,
    workspace,
    state,
    remoteWorkspaceReady,
    routeCatalog,
    routeCatalogReady,
    routeBrowser,
    routeBrowserReady,
    sessionRuns,
    sessionRunsReady,
    selectedSessionRunId,
    sessionRunDetail,
    sessionRunDetailReady,
    compareSessionRunId,
    compareSessionRunDetail,
    compareSessionRunDetailReady,
    renamingKind,
    selectedCanvasNodeId,
    assetKindFilter,
    assetStatusFilter,
    assetBusyIds,
    pendingAssetCount,
    filteredAssetJobs,
    visibleFailedAssetJobs,
    visibleRefreshableAssetJobs,
    panelRefs,
    setAssetKindFilter,
    setAssetStatusFilter,
    handleCanvasNodeSelect,
    handleIdeaChange,
    handleSettingChange,
    handleOrchestrationChange,
    handleTimelineReorder,
    handleTimelineTrackChange,
    handleTimelinePlace,
    handleTimelineDuplicate,
    handleTimelineDelete,
    handleTimelineInsertGapBefore,
    handleTimelineCloseGapBefore,
    handleTimelineDurationChange,
    handleTimelineTrim,
    handleTimelineSplit,
    handleRenameRoute,
    handleRun,
    handleReset,
    handleSaveSnapshot,
    handleRestoreSnapshot,
    handleSelectSessionRun,
    handleCompareSessionRun,
    handleDeleteSnapshot,
    handleExportJson,
    handleExportMarkdown,
    handleExportStoryboardCsv,
    handleRefreshAssetJob,
    handleRetryAssetJob,
    handleBatchRefreshVisible,
    handleBatchRetryFailed,
    getImageJob,
    getVideoJob,
    scrollToStagePanel,
  }
}

export type WorkspaceController = ReturnType<typeof useWorkspaceController>
