import type { TimelineItem } from '../types'

function sortTrackItems(
  items: TimelineItem[],
  trackId: string,
) {
  return items
    .filter((item) => item.trackId === trackId)
    .sort((left, right) => left.startSeconds - right.startSeconds)
}

export function resolveTimeline(items: TimelineItem[]) {
  const trackEntries = new Map<
    string,
    Array<{
      item: TimelineItem
      index: number
    }>
  >()

  items.forEach((item, index) => {
    const entries = trackEntries.get(item.trackId) ?? []
    entries.push({ item, index })
    trackEntries.set(item.trackId, entries)
  })

  const resolved: TimelineItem[] = []

  for (const [, entries] of trackEntries) {
    let cursor = 0

    const sortedEntries = [...entries].sort(
      (left, right) =>
        left.item.startSeconds - right.item.startSeconds || left.index - right.index,
    )

    for (const entry of sortedEntries) {
      const durationSeconds = Math.max(2, Math.round(entry.item.durationSeconds))
      const requestedStart = Math.max(0, Math.round(entry.item.startSeconds))
      const startSeconds = Math.max(cursor, requestedStart)

      resolved.push({
        ...entry.item,
        startSeconds,
        durationSeconds,
      })

      cursor = startSeconds + durationSeconds
    }
  }

  return resolved
}

export function getTrackEnd(items: TimelineItem[], trackId: string, excludeItemId?: string) {
  return items.reduce((max, item) => {
    if (item.trackId !== trackId || item.id === excludeItemId) {
      return max
    }

    return Math.max(max, item.startSeconds + Math.max(2, Math.round(item.durationSeconds)))
  }, 0)
}

export function reorderTimeline(items: TimelineItem[], sourceId: string, targetId: string) {
  const sourceItem = items.find((item) => item.id === sourceId)
  const targetItem = items.find((item) => item.id === targetId)

  if (!sourceItem || !targetItem || sourceItem.trackId !== targetItem.trackId) {
    return resolveTimeline(items)
  }

  const orderedTrackItems = resolveTimeline(items).filter(
    (item) => item.trackId === sourceItem.trackId,
  )
  const sourceIndex = orderedTrackItems.findIndex((item) => item.id === sourceId)
  const targetIndex = orderedTrackItems.findIndex((item) => item.id === targetId)

  if (sourceIndex === -1 || targetIndex === -1 || sourceIndex === targetIndex) {
    return resolveTimeline(items)
  }

  const nextTrackItems = [...orderedTrackItems]
  const [movedItem] = nextTrackItems.splice(sourceIndex, 1)
  nextTrackItems.splice(targetIndex, 0, movedItem)

  const startMap = new Map<string, number>()
  let cursor = 0

  for (const item of nextTrackItems) {
    startMap.set(item.id, cursor)
    cursor += Math.max(2, Math.round(item.durationSeconds))
  }

  return resolveTimeline(
    items.map((item) =>
      item.trackId === sourceItem.trackId && startMap.has(item.id)
        ? { ...item, startSeconds: startMap.get(item.id) ?? item.startSeconds }
        : item,
    ),
  )
}

export function placeTimelineItem(
  items: TimelineItem[],
  itemId: string,
  trackId: string,
  startSeconds: number,
) {
  return resolveTimeline(
    items.map((item) =>
      item.id === itemId
        ? {
            ...item,
            trackId,
            startSeconds: Math.max(0, Math.round(startSeconds)),
          }
        : item,
    ),
  )
}

export function removeTimelineItem(items: TimelineItem[], itemId: string) {
  return resolveTimeline(items.filter((item) => item.id !== itemId))
}

export function insertGapBeforeTimelineItem(
  items: TimelineItem[],
  itemId: string,
  gapSeconds: number,
) {
  const resolvedItems = resolveTimeline(items)
  const targetItem = resolvedItems.find((item) => item.id === itemId)
  const normalizedGap = Math.max(0, Math.round(gapSeconds))

  if (!targetItem || normalizedGap === 0) {
    return resolvedItems
  }

  const trackItems = sortTrackItems(resolvedItems, targetItem.trackId)
  const targetIndex = trackItems.findIndex((item) => item.id === itemId)

  if (targetIndex === -1) {
    return resolvedItems
  }

  const affectedIds = new Set(trackItems.slice(targetIndex).map((item) => item.id))

  return resolveTimeline(
    resolvedItems.map((item) =>
      affectedIds.has(item.id)
        ? {
            ...item,
            startSeconds: item.startSeconds + normalizedGap,
          }
        : item,
    ),
  )
}

export function closeGapBeforeTimelineItem(items: TimelineItem[], itemId: string) {
  const resolvedItems = resolveTimeline(items)
  const targetItem = resolvedItems.find((item) => item.id === itemId)

  if (!targetItem) {
    return resolvedItems
  }

  const trackItems = sortTrackItems(resolvedItems, targetItem.trackId)
  const targetIndex = trackItems.findIndex((item) => item.id === itemId)

  if (targetIndex === -1) {
    return resolvedItems
  }

  const previousItem = targetIndex > 0 ? trackItems[targetIndex - 1] : null
  const previousEnd = previousItem
    ? previousItem.startSeconds + previousItem.durationSeconds
    : 0
  const gapSeconds = Math.max(0, targetItem.startSeconds - previousEnd)

  if (gapSeconds === 0) {
    return resolvedItems
  }

  const affectedIds = new Set(trackItems.slice(targetIndex).map((item) => item.id))

  return resolveTimeline(
    resolvedItems.map((item) =>
      affectedIds.has(item.id)
        ? {
            ...item,
            startSeconds: Math.max(0, item.startSeconds - gapSeconds),
          }
        : item,
    ),
  )
}

export function insertTimelineItem(
  items: TimelineItem[],
  nextItem: TimelineItem,
  insertAfterId?: string,
) {
  if (!insertAfterId) {
    return resolveTimeline([...items, nextItem])
  }

  const targetIndex = items.findIndex((item) => item.id === insertAfterId)

  if (targetIndex === -1) {
    return resolveTimeline([...items, nextItem])
  }

  const nextItems = [...items]
  nextItems.splice(targetIndex + 1, 0, nextItem)
  return resolveTimeline(nextItems)
}
