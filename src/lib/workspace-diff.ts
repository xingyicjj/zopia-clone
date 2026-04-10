import type { AppState, ProjectSnapshot, RunStatus } from '../types'

export interface ComparisonEntry {
  label: string
  leftValue: string
  rightValue: string
  changed: boolean
}

export interface ComparisonSummary {
  entries: ComparisonEntry[]
  changedCount: number
  hasChanges: boolean
}

export interface ComparisonSubject {
  title: string
  idea: string
  runStatus: RunStatus
  storyboardTitles: string[]
  timelineLabels: string[]
  assetJobCount: number
}

function formatListPreview(values: string[]) {
  if (values.length === 0) {
    return '无'
  }

  const preview = values.slice(0, 3).join(' / ')
  return values.length > 3 ? `${preview} 等 ${values.length} 项` : preview
}

function normalize(value?: string | null) {
  return value?.trim() || '无'
}

export function buildComparisonSubject(
  state: Pick<AppState, 'idea' | 'script' | 'run' | 'storyboard' | 'timeline' | 'assetJobs'>,
  title: string,
): ComparisonSubject {
  return {
    title,
    idea: normalize(state.idea),
    runStatus: state.run.status,
    storyboardTitles: state.storyboard.map((shot) => shot.title),
    timelineLabels: state.timeline.map((item) => item.label),
    assetJobCount: state.assetJobs.length,
  }
}

export function buildProjectSnapshotSubject(snapshot: ProjectSnapshot) {
  return buildComparisonSubject(snapshot, snapshot.snapshotName)
}

export function buildCurrentWorkspaceSubject(state: AppState) {
  return buildComparisonSubject(state, '当前工作区')
}

export function buildSubjectComparison(
  left: ComparisonSubject,
  right: ComparisonSubject,
): ComparisonSummary {
  const entries: ComparisonEntry[] = [
    {
      label: '创意描述',
      leftValue: left.idea,
      rightValue: right.idea,
      changed: left.idea !== right.idea,
    },
    {
      label: '脚本标题',
      leftValue: left.title,
      rightValue: right.title,
      changed: left.title !== right.title,
    },
    {
      label: '运行状态',
      leftValue: left.runStatus,
      rightValue: right.runStatus,
      changed: left.runStatus !== right.runStatus,
    },
    {
      label: '分镜标题',
      leftValue: formatListPreview(left.storyboardTitles),
      rightValue: formatListPreview(right.storyboardTitles),
      changed:
        formatListPreview(left.storyboardTitles) !==
        formatListPreview(right.storyboardTitles),
    },
    {
      label: '时间线片段',
      leftValue: formatListPreview(left.timelineLabels),
      rightValue: formatListPreview(right.timelineLabels),
      changed:
        formatListPreview(left.timelineLabels) !== formatListPreview(right.timelineLabels),
    },
    {
      label: '素材任务数',
      leftValue: String(left.assetJobCount),
      rightValue: String(right.assetJobCount),
      changed: left.assetJobCount !== right.assetJobCount,
    },
  ]

  const changedCount = entries.filter((entry) => entry.changed).length

  return {
    entries,
    changedCount,
    hasChanges: changedCount > 0,
  }
}
