import { useEffect, useState, type DragEvent, type MouseEvent } from 'react'
import { displayGenericStatus, formatDuration } from '../lib/app-helpers'
import type { AssetJob, TimelineItem } from '../types'

const pixelsPerSecond = 28
const defaultTracks = [
  { id: 'main', label: '主轨' },
  { id: 'broll', label: '辅轨' },
  { id: 'overlay', label: '叠加' },
]

interface TrimDragState {
  itemId: string
  edge: 'start' | 'end'
  startClientX: number
  deltaSeconds: number
}

interface PlacementPreview {
  itemId: string
  trackId: string
  startSeconds: number
}

function clampDuration(seconds: number) {
  return Math.max(2, Math.min(30, Math.round(seconds)))
}

function clampValue(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value))
}

function readTimelineSeconds(event: MouseEvent<HTMLDivElement> | DragEvent<HTMLDivElement>) {
  const rect = event.currentTarget.getBoundingClientRect()
  const clientX = Number.isFinite(event.clientX) ? event.clientX : 0
  const left = Number.isFinite(rect.left) ? rect.left : 0
  const scrollLeft = Number.isFinite(event.currentTarget.scrollLeft)
    ? event.currentTarget.scrollLeft
    : 0
  const rawLeft = clientX - left + scrollLeft
  const seconds = Math.round(rawLeft / pixelsPerSecond)

  return Number.isFinite(seconds) ? Math.max(0, seconds) : 0
}

function readPlayheadSeconds(event: MouseEvent<HTMLDivElement>, totalDuration: number) {
  return clampValue(readTimelineSeconds(event), 0, totalDuration)
}

function buildTrimPreview(item: TimelineItem, trimDrag: TrimDragState | null) {
  if (!trimDrag || trimDrag.itemId !== item.id) {
    return {
      startSeconds: item.startSeconds,
      durationSeconds: item.durationSeconds,
      sourceOffsetSeconds: item.sourceOffsetSeconds ?? 0,
      active: false,
    }
  }

  const delta = trimDrag.deltaSeconds
  const currentOffset = item.sourceOffsetSeconds ?? 0

  if (trimDrag.edge === 'start') {
    if (delta >= 0) {
      const trimAmount = Math.min(delta, item.durationSeconds - 2)
      return {
        startSeconds: item.startSeconds + trimAmount,
        durationSeconds: item.durationSeconds - trimAmount,
        sourceOffsetSeconds: currentOffset + trimAmount,
        active: true,
      }
    }

    const extendAmount = Math.min(Math.abs(delta), currentOffset)
    return {
      startSeconds: item.startSeconds - extendAmount,
      durationSeconds: item.durationSeconds + extendAmount,
      sourceOffsetSeconds: currentOffset - extendAmount,
      active: true,
    }
  }

  if (delta <= 0) {
    const trimAmount = Math.min(Math.abs(delta), item.durationSeconds - 2)
    return {
      startSeconds: item.startSeconds,
      durationSeconds: item.durationSeconds - trimAmount,
      sourceOffsetSeconds: currentOffset,
      active: true,
    }
  }

  return {
    startSeconds: item.startSeconds,
    durationSeconds: item.durationSeconds + delta,
    sourceOffsetSeconds: currentOffset,
    active: true,
  }
}

export function TimelineEditor({
  items,
  getVideoJob,
  onReorder,
  onTrackChange,
  onPlace,
  onDuplicate,
  onDelete,
  onInsertGapBefore,
  onCloseGapBefore,
  onDurationChange,
  onTrim,
  onSplit,
}: {
  items: TimelineItem[]
  getVideoJob: (sourceId: string) => AssetJob | undefined
  onReorder: (sourceId: string, targetId: string) => void
  onTrackChange: (itemId: string, trackId: string) => void
  onPlace: (itemId: string, trackId: string, startSeconds: number) => void
  onDuplicate: (itemId: string) => void
  onDelete: (itemId: string) => void
  onInsertGapBefore: (itemId: string, gapSeconds: number) => void
  onCloseGapBefore: (itemId: string) => void
  onDurationChange: (itemId: string, durationSeconds: number) => void
  onTrim: (itemId: string, edge: 'start' | 'end', amountSeconds: number) => void
  onSplit: (itemId: string, splitOffsetSeconds: number) => void
}) {
  const [draggingId, setDraggingId] = useState<string | null>(null)
  const [dragPlacement, setDragPlacement] = useState<PlacementPreview | null>(null)
  const [playheadSeconds, setPlayheadSeconds] = useState(0)
  const [trimDrag, setTrimDrag] = useState<TrimDragState | null>(null)
  const draggingItem = draggingId ? items.find((item) => item.id === draggingId) ?? null : null
  const previewEnd =
    dragPlacement && draggingItem
      ? dragPlacement.startSeconds + draggingItem.durationSeconds
      : 0
  const totalDuration = Math.max(
    items.reduce((max, item) => Math.max(max, item.startSeconds + item.durationSeconds), 0),
    previewEnd,
  )
  const normalizedPlayhead = clampValue(playheadSeconds, 0, totalDuration)
  const knownTracks = new Set(defaultTracks.map((track) => track.id))
  const extraTracks = items
    .map((item) => item.trackId)
    .filter((trackId, index, list) => list.indexOf(trackId) === index && !knownTracks.has(trackId))
    .map((trackId) => ({
      id: trackId,
      label: trackId,
    }))
  const trackOrder = [...defaultTracks, ...extraTracks]
  const activeItem =
    items.find(
      (item) =>
        normalizedPlayhead >= item.startSeconds &&
        normalizedPlayhead < item.startSeconds + item.durationSeconds,
    ) ?? null

  useEffect(() => {
    if (!trimDrag) {
      return
    }

    function handleMouseMove(event: globalThis.MouseEvent) {
      setTrimDrag((current) => {
        if (!current) {
          return current
        }

        return {
          ...current,
          deltaSeconds: Math.round((event.clientX - current.startClientX) / pixelsPerSecond),
        }
      })
    }

    function handleMouseUp() {
      if (!trimDrag) {
        return
      }

      const amountSeconds =
        trimDrag.edge === 'start' ? trimDrag.deltaSeconds : -trimDrag.deltaSeconds
      onTrim(trimDrag.itemId, trimDrag.edge, amountSeconds)
      setTrimDrag(null)
    }

    window.addEventListener('mousemove', handleMouseMove)
    window.addEventListener('mouseup', handleMouseUp)

    return () => {
      window.removeEventListener('mousemove', handleMouseMove)
      window.removeEventListener('mouseup', handleMouseUp)
    }
  }, [onTrim, trimDrag])

  const ticks = Array.from({ length: Math.max(totalDuration, 1) + 1 }, (_, index) => index)
  const canvasWidth = Math.max(totalDuration * pixelsPerSecond + 120, 720)

  return (
    <div className="timeline-editor">
      <div className="timeline-editor-top">
        <div className="timeline-editor-copy">
          <strong>可编辑时间线</strong>
          <p>支持拖拽换轨、按时间摆放片段、播放头定位、片段切分，以及左右边缘拖拽裁切。</p>
        </div>
        <div className="timeline-editor-stats">
          <span>{items.length} 个片段</span>
          <span>总时长 {formatDuration(totalDuration)}</span>
          <span>播放头 {formatDuration(normalizedPlayhead)}</span>
          <span>{activeItem ? `当前片段 ${activeItem.label}` : '当前片段 未命中'}</span>
        </div>
      </div>

      <div className="timeline-playhead-panel">
        <label className="timeline-playhead-field">
          <span>播放头</span>
          <input
            aria-label="播放头"
            type="range"
            min={0}
            max={Math.max(totalDuration, 1)}
            step={1}
            value={normalizedPlayhead}
            onChange={(event) => setPlayheadSeconds(Number(event.target.value))}
          />
        </label>
        <div className="timeline-inline-actions">
          <button type="button" className="ghost-button" onClick={() => setPlayheadSeconds(0)}>
            回到开头
          </button>
          <button
            type="button"
            className="ghost-button"
            onClick={() => setPlayheadSeconds(totalDuration)}
          >
            跳到结尾
          </button>
        </div>
      </div>

      <div className="timeline-ruler-shell">
        <div className="timeline-track-label timeline-track-label-head">刻度</div>
        <div
          className="timeline-ruler"
          style={{ minWidth: `${canvasWidth}px` }}
          onClick={(event) => setPlayheadSeconds(readPlayheadSeconds(event, totalDuration))}
        >
          {ticks.map((tick) => (
            <div
              key={tick}
              className="timeline-ruler-tick"
              style={{ left: `${tick * pixelsPerSecond}px` }}
            >
              <span>{tick}s</span>
            </div>
          ))}
          <div
            className="timeline-playhead"
            aria-hidden="true"
            style={{ left: `${normalizedPlayhead * pixelsPerSecond}px` }}
          />
        </div>
      </div>

      <div className="timeline-track-stack">
        {trackOrder.map((track) => (
          <div key={track.id} className="timeline-track-row">
            <div className="timeline-track-label">{track.label}</div>
            <div
              className="timeline-track-canvas"
              aria-label={`${track.label}轨道画布`}
              style={{ minWidth: `${canvasWidth}px` }}
              onClick={(event) => setPlayheadSeconds(readPlayheadSeconds(event, totalDuration))}
              onDragOver={(event) => {
                event.preventDefault()

                if (!draggingId || trimDrag) {
                  return
                }

                setDragPlacement({
                  itemId: draggingId,
                  trackId: track.id,
                  startSeconds: readTimelineSeconds(event),
                })
              }}
              onDrop={(event) => {
                event.preventDefault()

                if (!draggingId) {
                  return
                }

                onPlace(draggingId, track.id, readTimelineSeconds(event))
                setDraggingId(null)
                setDragPlacement(null)
              }}
            >
              <div
                className="timeline-playhead"
                aria-hidden="true"
                style={{ left: `${normalizedPlayhead * pixelsPerSecond}px` }}
              />
              {dragPlacement && draggingItem && dragPlacement.trackId === track.id ? (
                <div
                  className="timeline-placement-preview"
                  aria-hidden="true"
                  style={{
                    left: `${dragPlacement.startSeconds * pixelsPerSecond}px`,
                    width: `${Math.max(draggingItem.durationSeconds * pixelsPerSecond, 190)}px`,
                  }}
                >
                  <strong>{draggingItem.label}</strong>
                  <span>
                    {formatDuration(dragPlacement.startSeconds)} 至{' '}
                    {formatDuration(dragPlacement.startSeconds + draggingItem.durationSeconds)}
                  </span>
                </div>
              ) : null}
              {items
                .filter((item) => item.trackId === track.id)
                .map((item) => {
                  const videoJob = getVideoJob(item.id)
                  const splitOffset = Math.round(normalizedPlayhead - item.startSeconds)
                  const canSplit =
                    splitOffset >= 2 && item.durationSeconds - splitOffset >= 2
                  const preview = buildTrimPreview(item, trimDrag)

                  return (
                    <article
                      key={item.id}
                      className={`timeline-block ${
                        draggingId === item.id ? 'timeline-block-dragging' : ''
                      } ${preview.active ? 'timeline-block-trimming' : ''}`}
                      draggable={!trimDrag}
                      onDragStart={() => {
                        setDraggingId(item.id)
                        setDragPlacement({
                          itemId: item.id,
                          trackId: item.trackId,
                          startSeconds: item.startSeconds,
                        })
                      }}
                      onDragEnd={() => {
                        setDraggingId(null)
                        setDragPlacement(null)
                      }}
                      onDragOver={(event) => {
                        event.preventDefault()
                        event.stopPropagation()
                      }}
                      onDrop={(event) => {
                        event.preventDefault()
                        event.stopPropagation()

                        if (!draggingId || draggingId === item.id) {
                          return
                        }

                        if (draggingItem && draggingItem.trackId !== item.trackId) {
                          onPlace(draggingId, item.trackId, item.startSeconds)
                        } else {
                          onReorder(draggingId, item.id)
                        }
                        setDraggingId(null)
                        setDragPlacement(null)
                      }}
                      style={{
                        left: `${preview.startSeconds * pixelsPerSecond}px`,
                        width: `${Math.max(preview.durationSeconds * pixelsPerSecond, 190)}px`,
                      }}
                    >
                      <button
                        type="button"
                        className="timeline-trim-handle timeline-trim-handle-start"
                        aria-label={`拖拽裁切${item.label}起点`}
                        onMouseDown={(event) => {
                          event.preventDefault()
                          event.stopPropagation()
                          setTrimDrag({
                            itemId: item.id,
                            edge: 'start',
                            startClientX: event.clientX,
                            deltaSeconds: 0,
                          })
                        }}
                      />
                      <button
                        type="button"
                        className="timeline-trim-handle timeline-trim-handle-end"
                        aria-label={`拖拽裁切${item.label}终点`}
                        onMouseDown={(event) => {
                          event.preventDefault()
                          event.stopPropagation()
                          setTrimDrag({
                            itemId: item.id,
                            edge: 'end',
                            startClientX: event.clientX,
                            deltaSeconds: 0,
                          })
                        }}
                      />
                      <div className="timeline-block-top">
                        <strong>{item.label}</strong>
                        <span>
                          {formatDuration(preview.startSeconds)} 至{' '}
                          {formatDuration(preview.startSeconds + preview.durationSeconds)}
                        </span>
                      </div>
                      <p>{item.assetPrompt}</p>
                      <div className="timeline-block-meta">
                        <span>
                          状态：
                          {displayGenericStatus(videoJob?.status ?? item.assetStatus ?? 'ready')}
                        </span>
                        <span>源偏移 {formatDuration(preview.sourceOffsetSeconds)}</span>
                      </div>
                      <div className="timeline-block-meta">
                        <span>{videoJob?.outputUrl ?? item.assetUrl}</span>
                      </div>
                      <div className="timeline-block-controls">
                        <label className="timeline-inline-field">
                          <span>轨道</span>
                          <select
                            aria-label={`切换${item.label}轨道`}
                            value={item.trackId}
                            onChange={(event) => onTrackChange(item.id, event.target.value)}
                          >
                            {trackOrder.map((option) => (
                              <option key={option.id} value={option.id}>
                                {option.label}
                              </option>
                            ))}
                          </select>
                        </label>
                        <div className="timeline-inline-actions">
                          <button
                            type="button"
                            className="ghost-button"
                            aria-label={`减少${item.label}时长`}
                            onClick={() =>
                              onDurationChange(item.id, clampDuration(item.durationSeconds - 2))
                            }
                          >
                            -2 秒
                          </button>
                          <button
                            type="button"
                            className="ghost-button"
                            aria-label={`增加${item.label}时长`}
                            onClick={() =>
                              onDurationChange(item.id, clampDuration(item.durationSeconds + 2))
                            }
                          >
                            +2 秒
                          </button>
                        </div>
                      </div>
                      <div className="timeline-block-controls">
                        <div className="timeline-inline-actions">
                          <button
                            type="button"
                            className="ghost-button"
                            aria-label={`复制${item.label}`}
                            onClick={() => onDuplicate(item.id)}
                          >
                            复制片段
                          </button>
                          <button
                            type="button"
                            className="ghost-button"
                            aria-label={`删除${item.label}`}
                            onClick={() => onDelete(item.id)}
                          >
                            删除片段
                          </button>
                          <button
                            type="button"
                            className="ghost-button"
                            aria-label={`前插${item.label}2秒空白`}
                            onClick={() => onInsertGapBefore(item.id, 2)}
                          >
                            前插 2 秒空白
                          </button>
                          <button
                            type="button"
                            className="ghost-button"
                            aria-label={`收紧${item.label}前空白`}
                            onClick={() => onCloseGapBefore(item.id)}
                          >
                            收紧前空白
                          </button>
                          <button
                            type="button"
                            className="ghost-button"
                            aria-label={`移动${item.label}到播放头`}
                            onClick={() => onPlace(item.id, item.trackId, normalizedPlayhead)}
                          >
                            移到播放头
                          </button>
                          <button
                            type="button"
                            className="ghost-button"
                            aria-label={`头裁${item.label}1秒`}
                            onClick={() => onTrim(item.id, 'start', 1)}
                            disabled={item.durationSeconds <= 2}
                          >
                            头裁 1 秒
                          </button>
                          <button
                            type="button"
                            className="ghost-button"
                            aria-label={`尾裁${item.label}1秒`}
                            onClick={() => onTrim(item.id, 'end', 1)}
                            disabled={item.durationSeconds <= 2}
                          >
                            尾裁 1 秒
                          </button>
                          <button
                            type="button"
                            className="secondary-button"
                            aria-label={`在播放头切分${item.label}`}
                            onClick={() => onSplit(item.id, splitOffset)}
                            disabled={!canSplit}
                          >
                            在播放头切分
                          </button>
                        </div>
                      </div>
                    </article>
                  )
                })}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
