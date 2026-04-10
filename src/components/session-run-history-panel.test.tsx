import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test, vi } from 'vitest'
import { createInitialState } from '../lib/workspace-state'
import { SessionRunHistoryPanel } from './session-run-history-panel'

const zh = {
  sessionTitle: '\u7248\u672c A',
  runAName: '\u7b2c\u4e00\u7248',
  runBName: '\u7b2c\u4e8c\u7248',
  scriptTitleA: '\u96e8\u591c\u8eab\u4efd\u8c1c\u9898',
  scriptTitleB: '\u5e7f\u544a\u7248\u8eab\u4efd\u8c1c\u9898',
  ideaA: '\u751f\u6210\u4e00\u652f\u60ac\u7591\u77ed\u7247',
  ideaB: '\u751f\u6210\u4e00\u652f\u5e7f\u544a\u7248\u77ed\u7247',
  currentIdea: '\u5f53\u524d\u6539\u6210\u4e86\u5e7f\u544a\u7248\u521b\u610f',
  summary: '\u672c\u6b21\u6d41\u7a0b\u5df2\u6210\u529f\u5b8c\u6210\u3002',
  compareCurrent: '\u4e0e\u5f53\u524d\u5de5\u4f5c\u533a\u5bf9\u6bd4',
  compareRuns: '\u8fd0\u884c\u7248\u672c\u5bf9\u6bd4',
  compareSelect: '\u5bf9\u6bd4\u8fd0\u884c',
  currentWorkspace: '\u5f53\u524d\u5de5\u4f5c\u533a',
  restoreSnapshot: '\u8f7d\u5165\u8fd9\u6b21\u5feb\u7167',
  ideaLabel: '\u521b\u610f\u63cf\u8ff0',
  hasChanges: '\u5b58\u5728\u5dee\u5f02',
  syncingHistory:
    '\u6b63\u5728\u540c\u6b65\u5f53\u524d\u4f1a\u8bdd\u7684\u8fd0\u884c\u5386\u53f2\u2026',
  emptyHistory:
    '\u5f53\u524d\u4f1a\u8bdd\u8fd8\u6ca1\u6709\u5df2\u540c\u6b65\u7684\u8fd0\u884c\u5386\u53f2\u3002\u5148\u8fd0\u884c\u4e00\u6b21\u6d41\u7a0b\uff0c\u7cfb\u7edf\u4f1a\u628a run \u5feb\u7167\u6301\u4e45\u5316\u5230\u4f1a\u8bdd\u5386\u53f2\u3002',
}

const runA = {
  snapshotId: 'run-1',
  ownerId: 'user-1',
  workspaceId: 'base_demo:episode_alpha:session_beta',
  baseId: 'base_demo',
  episodeId: 'episode_alpha',
  sessionId: 'session_beta',
  snapshotName: zh.runAName,
  scriptTitle: zh.scriptTitleA,
  idea: zh.ideaA,
  status: 'succeeded' as const,
  summary: zh.summary,
  storyboardCount: 5,
  assetJobCount: 10,
  logCount: 6,
  savedAt: '2026-04-09T01:02:03.000Z',
  createdAt: '2026-04-09T01:02:03.000Z',
  updatedAt: '2026-04-09T01:02:03.000Z',
}

const runB = {
  ...runA,
  snapshotId: 'run-2',
  snapshotName: zh.runBName,
  idea: zh.ideaB,
  savedAt: '2026-04-09T01:12:03.000Z',
  createdAt: '2026-04-09T01:12:03.000Z',
  updatedAt: '2026-04-09T01:12:03.000Z',
}

function createSnapshotDetail(snapshotId: string, snapshotName: string, idea: string) {
  const isRunA = snapshotId === 'run-1'

  return {
    snapshotId,
    snapshotName,
    savedAt: '2026-04-09T01:02:03.000Z',
    source: 'run' as const,
    idea,
    settings: {
      aspectRatio: '9:16',
      visualStyle: 'Cinematic Realism',
      targetDuration: 45,
      textProvider: 'local-text',
      imageProvider: 'local-image',
      videoProvider: 'local-video',
    },
    script: {
      title: isRunA ? zh.scriptTitleA : zh.scriptTitleB,
      tagline: '\u540c\u4e00\u5f20\u8138\uff0c\u51fa\u73b0\u4e24\u6b21',
      premise: '\u8c03\u67e5\u5458\u56de\u5230\u65e7\u6848\u73b0\u573a\u3002',
      beats: ['\u5f00\u573a', '\u53cd\u8f6c'],
      voiceover: ['\u771f\u76f8\u6b63\u5728\u6539\u5199\u4f60'],
    },
    entities: [],
    storyboard: [
      {
        id: `shot-${snapshotId}`,
        title: isRunA ? '\u96e8\u591c\u8857\u53e3' : '\u54c1\u724c\u6a71\u7a97',
        purpose: '\u5f00\u573a\u5efa\u7acb\u6c1b\u56f4',
        camera: '\u63a8\u955c',
        location: '\u8857\u89d2',
        durationSeconds: 5,
        keyframePrompt: '\u5173\u952e\u5e27\u63d0\u793a\u8bcd',
        videoStatus: 'queued',
      },
    ],
    timeline: [
      {
        id: `timeline-${snapshotId}`,
        label: isRunA ? '1. \u96e8\u591c\u5f00\u573a' : '1. \u54c1\u724c\u5f00\u573a',
        startSeconds: 0,
        durationSeconds: 5,
        trackId: 'main',
        assetPrompt: '\u5173\u952e\u5e27\u63d0\u793a\u8bcd',
        assetUrl: `mock://video/${snapshotId}`,
        assetStatus: 'queued',
      },
    ],
    assetJobs: [
      {
        id: `asset-${snapshotId}`,
        kind: 'image' as const,
        sourceId: `shot-${snapshotId}`,
        sourceLabel: isRunA ? '\u96e8\u591c\u8857\u53e3' : '\u54c1\u724c\u6a71\u7a97',
        providerId: 'local-image',
        status: 'completed' as const,
        prompt: '\u5173\u952e\u5e27\u63d0\u793a\u8bcd',
        outputUrl: `mock://image/${snapshotId}`,
        mode: 'mock' as const,
        createdAt: '2026-04-09T01:02:03.000Z',
        updatedAt: '2026-04-09T01:02:03.000Z',
      },
    ],
    logs: [
      {
        id: `log-${snapshotId}`,
        agent: 'Supervisor' as const,
        tool: 'planner',
        status: 'done' as const,
        message: '\u5de5\u4f5c\u6d41\u5b8c\u6210\u3002',
      },
    ],
    run: {
      status: 'succeeded' as const,
      summary: zh.summary,
      completedAt: '2026-04-09T01:02:03.000Z',
      steps: [
        {
          id: 'script',
          label: '\u751f\u6210\u811a\u672c',
          actor: 'Screenplay Writer' as const,
          status: 'completed' as const,
          detail: '\u5df2\u751f\u6210\u811a\u672c\u521d\u7a3f\u3002',
        },
      ],
    },
    orchestration: {
      nodes: [],
      edges: [],
    },
  }
}

describe('SessionRunHistoryPanel', () => {
  test('defaults to comparing the selected run against the current workspace', async () => {
    const user = userEvent.setup()
    const onRestoreSnapshot = vi.fn()
    const onCompareSessionRun = vi.fn()

    render(
      <SessionRunHistoryPanel
        sessionTitle={zh.sessionTitle}
        sessionRunsReady
        sessionRuns={[runA, runB]}
        selectedSessionRunId="run-1"
        sessionRunDetailReady
        compareSessionRunId={null}
        compareSessionRunDetail={null}
        compareSessionRunDetailReady
        currentState={{
          ...createInitialState(),
          idea: zh.currentIdea,
          script: {
            title: '\u5f53\u524d\u811a\u672c',
            tagline: '\u65b0\u7248',
            premise: '\u65b0\u7248 premise',
            beats: ['\u5f00\u573a'],
            voiceover: ['\u65b0\u7248\u65c1\u767d'],
          },
        }}
        sessionRunDetail={createSnapshotDetail('run-1', zh.runAName, zh.ideaA)}
        onSelectSessionRun={vi.fn()}
        onCompareSessionRun={onCompareSessionRun}
        onRestoreSnapshot={onRestoreSnapshot}
      />,
    )

    expect(
      screen.getByRole('heading', { name: `${zh.sessionTitle} \u8fd0\u884c\u5386\u53f2` }),
    ).toBeInTheDocument()
    expect(screen.getByText(zh.compareCurrent)).toBeInTheDocument()
    expect(screen.getAllByText(zh.runAName).length).toBeGreaterThan(0)
    expect(screen.getByRole('option', { name: zh.runBName })).toBeInTheDocument()
    expect(screen.getByRole('option', { name: zh.currentWorkspace })).toBeInTheDocument()

    await user.selectOptions(screen.getByLabelText(zh.compareSelect), 'run-2')

    expect(onCompareSessionRun).toHaveBeenCalledWith('run-2')

    await user.click(screen.getByRole('button', { name: zh.restoreSnapshot }))

    expect(onRestoreSnapshot).toHaveBeenCalledWith('run-1')
  })

  test('switches to run-vs-run comparison when a second run is selected', () => {
    render(
      <SessionRunHistoryPanel
        sessionTitle={zh.sessionTitle}
        sessionRunsReady
        sessionRuns={[runA, runB]}
        selectedSessionRunId="run-1"
        sessionRunDetailReady
        compareSessionRunId="run-2"
        compareSessionRunDetail={createSnapshotDetail('run-2', zh.runBName, zh.ideaB)}
        compareSessionRunDetailReady
        currentState={createInitialState()}
        sessionRunDetail={createSnapshotDetail('run-1', zh.runAName, zh.ideaA)}
        onSelectSessionRun={vi.fn()}
        onCompareSessionRun={vi.fn()}
        onRestoreSnapshot={vi.fn()}
      />,
    )

    expect(screen.getByText(zh.compareRuns)).toBeInTheDocument()
    expect(screen.getAllByText(zh.runAName).length).toBeGreaterThan(0)
    expect(screen.getAllByText(zh.runBName).length).toBeGreaterThan(0)
    expect(screen.getByText(zh.ideaLabel)).toBeInTheDocument()
    expect(screen.getByText(zh.hasChanges)).toBeInTheDocument()
  })

  test('renders empty state before and after sync', () => {
    const { rerender } = render(
      <SessionRunHistoryPanel
        sessionRuns={[]}
        sessionRunsReady={false}
        sessionRunDetailReady={false}
        compareSessionRunDetailReady
        currentState={createInitialState()}
        onSelectSessionRun={vi.fn()}
        onCompareSessionRun={vi.fn()}
        onRestoreSnapshot={vi.fn()}
      />,
    )

    expect(screen.getByText(zh.syncingHistory)).toBeInTheDocument()

    rerender(
      <SessionRunHistoryPanel
        sessionRuns={[]}
        sessionRunsReady
        sessionRunDetailReady
        compareSessionRunDetailReady
        currentState={createInitialState()}
        onSelectSessionRun={vi.fn()}
        onCompareSessionRun={vi.fn()}
        onRestoreSnapshot={vi.fn()}
      />,
    )

    expect(screen.getByText(zh.emptyHistory)).toBeInTheDocument()
  })
})
