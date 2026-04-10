import { describe, expect, test } from 'vitest'
import type { TimelineItem } from '../types'
import {
  closeGapBeforeTimelineItem,
  getTrackEnd,
  insertGapBeforeTimelineItem,
  insertTimelineItem,
  placeTimelineItem,
  removeTimelineItem,
  reorderTimeline,
  resolveTimeline,
} from './timeline-layout'

const baseItems: TimelineItem[] = [
  {
    id: 'clip-a',
    label: 'A',
    startSeconds: 0,
    durationSeconds: 6,
    sourceOffsetSeconds: 0,
    trackId: 'main',
    assetPrompt: 'A',
    assetUrl: 'mock://a',
    assetStatus: 'ready',
  },
  {
    id: 'clip-b',
    label: 'B',
    startSeconds: 2,
    durationSeconds: 8,
    sourceOffsetSeconds: 0,
    trackId: 'main',
    assetPrompt: 'B',
    assetUrl: 'mock://b',
    assetStatus: 'ready',
  },
  {
    id: 'clip-c',
    label: 'C',
    startSeconds: 12,
    durationSeconds: 5,
    sourceOffsetSeconds: 0,
    trackId: 'broll',
    assetPrompt: 'C',
    assetUrl: 'mock://c',
    assetStatus: 'ready',
  },
]

describe('timeline-layout', () => {
  test('resolves overlaps within a track while preserving explicit gaps', () => {
    const resolved = resolveTimeline([
      ...baseItems,
      {
        id: 'clip-d',
        label: 'D',
        startSeconds: 20,
        durationSeconds: 4,
        sourceOffsetSeconds: 0,
        trackId: 'main',
        assetPrompt: 'D',
        assetUrl: 'mock://d',
        assetStatus: 'ready',
      },
    ])

    const mainTrack = resolved.filter((item) => item.trackId === 'main')
    const brollTrack = resolved.filter((item) => item.trackId === 'broll')

    expect(mainTrack.map((item) => [item.id, item.startSeconds])).toEqual([
      ['clip-a', 0],
      ['clip-b', 6],
      ['clip-d', 20],
    ])
    expect(brollTrack[0].startSeconds).toBe(12)
  })

  test('reorders clips only within the same track', () => {
    const reordered = reorderTimeline(baseItems, 'clip-b', 'clip-a')

    expect(
      reordered
        .filter((item) => item.trackId === 'main')
        .map((item) => [item.id, item.startSeconds]),
    ).toEqual([
      ['clip-b', 0],
      ['clip-a', 8],
    ])
    expect(reordered.find((item) => item.id === 'clip-c')?.startSeconds).toBe(12)
  })

  test('places a clip on another track and computes the next safe position', () => {
    const moved = placeTimelineItem(baseItems, 'clip-a', 'broll', 3)

    expect(moved.find((item) => item.id === 'clip-a')).toMatchObject({
      trackId: 'broll',
      startSeconds: 3,
    })
    expect(moved.find((item) => item.id === 'clip-c')).toMatchObject({
      trackId: 'broll',
      startSeconds: 12,
    })
    expect(getTrackEnd(moved, 'broll')).toBe(17)
  })

  test('removes a clip and compacts the remaining track', () => {
    const removed = removeTimelineItem(baseItems, 'clip-a')

    expect(removed.map((item) => item.id)).toEqual(['clip-b', 'clip-c'])
    expect(removed.find((item) => item.id === 'clip-b')?.startSeconds).toBe(2)
  })

  test('inserts a new clip and resolves overlap on the destination track', () => {
    const inserted = insertTimelineItem(
      resolveTimeline(baseItems),
      {
        id: 'clip-copy',
        label: 'A copy',
        startSeconds: 6,
        durationSeconds: 6,
        sourceOffsetSeconds: 0,
        trackId: 'main',
        assetPrompt: 'A copy',
        assetUrl: 'mock://copy',
        assetStatus: 'ready',
      },
      'clip-a',
    )

    expect(
      inserted
        .filter((item) => item.trackId === 'main')
        .map((item) => [item.id, item.startSeconds]),
    ).toEqual([
      ['clip-a', 0],
      ['clip-copy', 6],
      ['clip-b', 12],
    ])
  })

  test('inserts a gap before a clip and shifts later clips on the same track', () => {
    const insertedGap = insertGapBeforeTimelineItem(resolveTimeline(baseItems), 'clip-b', 2)

    expect(
      insertedGap
        .filter((item) => item.trackId === 'main')
        .map((item) => [item.id, item.startSeconds]),
    ).toEqual([
      ['clip-a', 0],
      ['clip-b', 8],
    ])
    expect(insertedGap.find((item) => item.id === 'clip-c')?.startSeconds).toBe(12)
  })

  test('closes the existing gap before a clip without moving earlier clips', () => {
    const withGap = insertGapBeforeTimelineItem(resolveTimeline(baseItems), 'clip-b', 2)
    const compacted = closeGapBeforeTimelineItem(withGap, 'clip-b')

    expect(
      compacted
        .filter((item) => item.trackId === 'main')
        .map((item) => [item.id, item.startSeconds]),
    ).toEqual([
      ['clip-a', 0],
      ['clip-b', 6],
    ])
    expect(compacted.find((item) => item.id === 'clip-c')?.startSeconds).toBe(12)
  })
})
