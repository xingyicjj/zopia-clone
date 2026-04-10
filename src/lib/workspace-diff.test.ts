import { describe, expect, test } from 'vitest'
import { createInitialState, createSnapshot } from './workspace-state'
import {
  buildCurrentWorkspaceSubject,
  buildProjectSnapshotSubject,
  buildSubjectComparison,
} from './workspace-diff'

describe('workspace-diff', () => {
  test('reports changed fields between a snapshot and current workspace', () => {
    const snapshotState = {
      ...createInitialState(),
      idea: '历史版本创意',
      script: {
        title: '历史脚本',
        tagline: '旧版',
        premise: '旧版 premise',
        beats: ['开场'],
        voiceover: ['旧旁白'],
      },
      storyboard: [
        {
          id: 'shot-1',
          title: '旧镜头',
          purpose: '旧 purpose',
          camera: '推镜',
          location: '旧场景',
          durationSeconds: 5,
          keyframePrompt: '旧 prompt',
          videoStatus: 'queued',
        },
      ],
      timeline: [
        {
          id: 'timeline-1',
          label: '旧片段',
          startSeconds: 0,
          durationSeconds: 5,
          trackId: 'main',
          assetPrompt: '旧 prompt',
          assetUrl: 'mock://video/old',
        },
      ],
      assetJobs: [],
      run: {
        status: 'succeeded' as const,
        summary: '历史已完成',
        steps: [],
      },
    }
    const snapshot = createSnapshot(snapshotState, '历史版', 'run')
    const currentState = {
      ...createInitialState(),
      idea: '当前版本创意',
      script: {
        title: '当前脚本',
        tagline: '新版',
        premise: '新版 premise',
        beats: ['开场'],
        voiceover: ['新旁白'],
      },
      storyboard: [
        {
          id: 'shot-2',
          title: '新镜头',
          purpose: '新 purpose',
          camera: '摇镜',
          location: '新场景',
          durationSeconds: 6,
          keyframePrompt: '新 prompt',
          videoStatus: 'completed',
        },
      ],
      timeline: [],
      assetJobs: [
        {
          id: 'asset-1',
          kind: 'image' as const,
          sourceId: 'shot-2',
          sourceLabel: '新镜头',
          providerId: 'local-image',
          status: 'completed' as const,
          prompt: '新 prompt',
          mode: 'mock' as const,
          createdAt: '2026-04-09T00:00:00.000Z',
          updatedAt: '2026-04-09T00:00:00.000Z',
        },
      ],
      run: {
        status: 'idle' as const,
        summary: '当前未运行',
        steps: [],
      },
    }

    const summary = buildSubjectComparison(
      buildProjectSnapshotSubject(snapshot),
      buildCurrentWorkspaceSubject(currentState),
    )

    expect(summary.hasChanges).toBe(true)
    expect(summary.changedCount).toBeGreaterThanOrEqual(4)
    expect(summary.entries.find((entry) => entry.label === '创意描述')?.changed).toBe(true)
    expect(summary.entries.find((entry) => entry.label === '脚本标题')?.rightValue).toBe(
      '当前工作区',
    )
  })

  test('supports comparing two historical snapshots directly', () => {
    const base = createInitialState()
    const left = createSnapshot(
      {
        ...base,
        idea: '版本 A',
        storyboard: [
          {
            id: 'shot-a',
            title: '镜头 A',
            purpose: 'A',
            camera: '推镜',
            location: 'A',
            durationSeconds: 5,
            keyframePrompt: 'A',
            videoStatus: 'queued',
          },
        ],
      },
      '第一版',
      'run',
    )
    const right = createSnapshot(
      {
        ...base,
        idea: '版本 B',
        storyboard: [
          {
            id: 'shot-b',
            title: '镜头 B',
            purpose: 'B',
            camera: '摇镜',
            location: 'B',
            durationSeconds: 6,
            keyframePrompt: 'B',
            videoStatus: 'completed',
          },
        ],
      },
      '第二版',
      'run',
    )

    const summary = buildSubjectComparison(
      buildProjectSnapshotSubject(left),
      buildProjectSnapshotSubject(right),
    )

    expect(summary.hasChanges).toBe(true)
    expect(summary.entries.find((entry) => entry.label === '脚本标题')?.leftValue).toBe('第一版')
    expect(summary.entries.find((entry) => entry.label === '脚本标题')?.rightValue).toBe('第二版')
  })
})
