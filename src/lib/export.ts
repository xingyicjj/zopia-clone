import type { AppState, StoryboardShot } from '../types'

function deriveExportName(state: AppState) {
  return state.script?.title || state.idea.slice(0, 48) || 'zopia-workflow'
}

function sanitizeFileName(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
}

function csvEscape(value: string | number) {
  const normalized = String(value).replace(/"/g, '""')
  return `"${normalized}"`
}

export function getExportFileStem(state: AppState) {
  return sanitizeFileName(deriveExportName(state)) || 'zopia-workflow'
}

export function buildWorkflowExportJson(state: AppState, exportedAt: string) {
  return JSON.stringify(
    {
      version: 1,
      exportedAt,
      name: deriveExportName(state),
      state,
    },
    null,
    2,
  )
}

export function buildStoryboardCsv(storyboard: StoryboardShot[]) {
  const header = [
    'id',
    'title',
    'purpose',
    'camera',
    'location',
    'durationSeconds',
    'keyframePrompt',
    'videoStatus',
  ]

  const rows = storyboard.map((shot) =>
    [
      shot.id,
      shot.title,
      shot.purpose,
      shot.camera,
      shot.location,
      shot.durationSeconds,
      shot.keyframePrompt,
      shot.videoStatus,
    ]
      .map(csvEscape)
      .join(','),
  )

  return [header.join(','), ...rows].join('\n')
}

export function buildProjectMarkdown(state: AppState, exportedAt: string) {
  const title = deriveExportName(state)
  const beats = state.script?.beats.map((beat) => `- ${beat}`).join('\n') ?? '-'
  const voiceover =
    state.script?.voiceover.map((line) => `- ${line}`).join('\n') ?? '-'
  const entities =
    state.entities
      .map(
        (entity) =>
          `- ${entity.name} (${entity.category}): ${entity.summary} | anchor: ${entity.visualAnchor}`,
      )
      .join('\n') || '-'
  const shots =
    state.storyboard
      .map(
        (shot) =>
          `- ${shot.title} | ${shot.durationSeconds}s | ${shot.camera} | ${shot.location}`,
      )
      .join('\n') || '-'
  const timeline =
    state.timeline
      .map(
        (item) =>
          `- ${item.label} | ${item.startSeconds}s -> ${
            item.startSeconds + item.durationSeconds
          }s | ${item.assetUrl}`,
      )
      .join('\n') || '-'

  return [
    `# ${title}`,
    '',
    `Exported: ${exportedAt}`,
    `Run status: ${state.run.status}`,
    '',
    '## Premise',
    '',
    state.script?.premise ?? state.idea,
    '',
    '## Beats',
    '',
    beats,
    '',
    '## Voiceover',
    '',
    voiceover,
    '',
    '## Entities',
    '',
    entities,
    '',
    '## Storyboard',
    '',
    shots,
    '',
    '## Timeline',
    '',
    timeline,
  ].join('\n')
}

export function downloadTextFile(
  fileName: string,
  content: string,
  mimeType: string,
) {
  if (typeof document === 'undefined' || typeof URL === 'undefined') {
    return false
  }

  const blob = new Blob([content], { type: mimeType })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')

  link.href = url
  link.download = fileName
  link.style.display = 'none'
  document.body.append(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)

  return true
}
