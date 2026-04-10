import { defaultSettings } from './providers'
import type {
  AppState,
  OrchestrationEdge,
  OrchestrationGraph,
  OrchestrationNode,
  ProjectSnapshot,
  WorkflowStageId,
} from '../types'

const demoIdea =
  'Create a 45-second suspense teaser: a detective with memory loss returns to an old crime scene and discovers every surveillance frame contains another version of himself.'

type StageBlueprint = {
  id: string
  stageId: WorkflowStageId
  title: string
  category: string
  detail: string
  position: OrchestrationNode['position']
}

const stageBlueprints: StageBlueprint[] = [
  {
    id: 'node-idea',
    stageId: 'idea',
    title: 'Idea Input',
    category: 'Prompt',
    detail: 'Define concept, tone, and narrative framing before generation.',
    position: { x: 80, y: 40 },
  },
  {
    id: 'node-settings',
    stageId: 'settings',
    title: 'Settings',
    category: 'Control',
    detail: 'Lock model routing, aspect ratio, style, and target duration.',
    position: { x: 80, y: 180 },
  },
  {
    id: 'node-script',
    stageId: 'script',
    title: 'Script',
    category: 'Writing',
    detail: 'Expand the idea into beats, premise, and voiceover.',
    position: { x: 80, y: 320 },
  },
  {
    id: 'node-entities',
    stageId: 'entities',
    title: 'Entities',
    category: 'Assets',
    detail: 'Extract reusable characters, locations, and visual anchors.',
    position: { x: 360, y: 260 },
  },
  {
    id: 'node-storyboard',
    stageId: 'storyboard',
    title: 'Storyboard',
    category: 'Shots',
    detail: 'Transform script into shot prompts and camera intent.',
    position: { x: 360, y: 380 },
  },
  {
    id: 'node-timeline',
    stageId: 'timeline',
    title: 'Timeline',
    category: 'Editing',
    detail: 'Assemble shots into editable clip sequencing.',
    position: { x: 640, y: 380 },
  },
  {
    id: 'node-assets',
    stageId: 'assets',
    title: 'Assets',
    category: 'Rendering',
    detail: 'Queue image and video generation jobs from storyboard and timeline.',
    position: { x: 920, y: 380 },
  },
  {
    id: 'node-logs',
    stageId: 'logs',
    title: 'Logs',
    category: 'Audit',
    detail: 'Track stage execution details and outcomes.',
    position: { x: 920, y: 520 },
  },
]

const defaultGraphEdges: Array<[string, string]> = [
  ['node-idea', 'node-settings'],
  ['node-settings', 'node-script'],
  ['node-script', 'node-entities'],
  ['node-script', 'node-storyboard'],
  ['node-entities', 'node-storyboard'],
  ['node-storyboard', 'node-timeline'],
  ['node-storyboard', 'node-assets'],
  ['node-timeline', 'node-assets'],
  ['node-assets', 'node-logs'],
]

function createSnapshotId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }

  return `snapshot-${Date.now()}`
}

function cloneScript(script: AppState['script']) {
  if (!script) {
    return null
  }

  return {
    ...script,
    beats: [...script.beats],
    voiceover: [...script.voiceover],
  }
}

function cloneOrchestrationNode(node: OrchestrationNode): OrchestrationNode {
  return {
    ...node,
    position: { ...node.position },
  }
}

function cloneOrchestrationEdge(edge: OrchestrationEdge): OrchestrationEdge {
  return { ...edge }
}

function getDefaultStageByStageId() {
  return new Map(stageBlueprints.map((blueprint) => [blueprint.stageId, blueprint]))
}

function hasLegacyWideLayout(nodes: OrchestrationNode[]) {
  const stageNodes = nodes.filter((node) => node.kind === 'stage' && node.stageId)

  if (stageNodes.length === 0) {
    return false
  }

  const xs = stageNodes.map((node) => node.position.x)
  const ys = stageNodes.map((node) => node.position.y)
  const maxX = Math.max(...xs)
  const minX = Math.min(...xs)
  const maxY = Math.max(...ys)
  const minY = Math.min(...ys)

  return maxX - minX > 1400 || maxY - minY > 900
}

function normalizeStageNode(
  node: OrchestrationNode,
  defaultByStageId: Map<WorkflowStageId, StageBlueprint>,
  forceCompactLayout: boolean,
) {
  if (!node.stageId) {
    return cloneOrchestrationNode(node)
  }

  const blueprint = defaultByStageId.get(node.stageId)
  if (!blueprint) {
    return cloneOrchestrationNode(node)
  }

  return {
    ...node,
    id: blueprint.id,
    title: blueprint.title,
    category: blueprint.category,
    detail: blueprint.detail,
    position: forceCompactLayout ? { ...blueprint.position } : { ...node.position },
  }
}

export function createDefaultOrchestrationGraph(): OrchestrationGraph {
  return {
    nodes: stageBlueprints.map((blueprint) => ({
      ...blueprint,
      kind: 'stage',
    })),
    edges: defaultGraphEdges.map(([source, target]) => ({
      id: `${source}-${target}`,
      source,
      target,
    })),
  }
}

export function cloneOrchestrationGraph(graph: OrchestrationGraph): OrchestrationGraph {
  return {
    nodes: graph.nodes.map(cloneOrchestrationNode),
    edges: graph.edges.map(cloneOrchestrationEdge),
  }
}

export function ensureOrchestrationGraph(graph?: OrchestrationGraph | null): OrchestrationGraph {
  if (!graph || !Array.isArray(graph.nodes) || !Array.isArray(graph.edges)) {
    return createDefaultOrchestrationGraph()
  }

  const defaultGraph = createDefaultOrchestrationGraph()
  const defaultByStageId = getDefaultStageByStageId()

  const stageNodes: OrchestrationNode[] = []
  const customNodes: OrchestrationNode[] = []
  const seenStageIds = new Set<WorkflowStageId>()

  for (const node of graph.nodes) {
    if (node.kind === 'stage' && node.stageId && !seenStageIds.has(node.stageId)) {
      stageNodes.push(cloneOrchestrationNode(node))
      seenStageIds.add(node.stageId)
      continue
    }

    if (node.kind === 'custom') {
      customNodes.push(cloneOrchestrationNode(node))
    }
  }

  const missingStageNodes = defaultGraph.nodes
    .filter((node) => node.stageId && !seenStageIds.has(node.stageId))
    .map(cloneOrchestrationNode)

  const mergedStageNodes = [...stageNodes, ...missingStageNodes]
  const forceCompactLayout = hasLegacyWideLayout(mergedStageNodes)
  const normalizedStageNodes = mergedStageNodes.map((node) =>
    normalizeStageNode(node, defaultByStageId, forceCompactLayout),
  )

  const canonicalStageNodes = stageBlueprints
    .map((blueprint) => normalizedStageNodes.find((node) => node.id === blueprint.id) ?? null)
    .filter((node): node is OrchestrationNode => Boolean(node))

  const nodes = [...canonicalStageNodes, ...customNodes]
  const validNodeIds = new Set(nodes.map((node) => node.id))

  const edgeMap = new Map<string, OrchestrationEdge>()
  for (const edge of graph.edges) {
    edgeMap.set(edge.id, cloneOrchestrationEdge(edge))
  }
  for (const edge of defaultGraph.edges) {
    if (!edgeMap.has(edge.id)) {
      edgeMap.set(edge.id, cloneOrchestrationEdge(edge))
    }
  }

  const edges = Array.from(edgeMap.values()).filter(
    (edge) => validNodeIds.has(edge.source) && validNodeIds.has(edge.target),
  )

  return { nodes, edges }
}

export function createInitialState(): AppState {
  return {
    idea: demoIdea,
    settings: { ...defaultSettings },
    script: null,
    entities: [],
    storyboard: [],
    timeline: [],
    assetJobs: [],
    logs: [],
    run: {
      status: 'idle',
      summary: 'Workflow has not run yet. Provide an idea and start generation.',
      steps: [],
    },
    orchestration: createDefaultOrchestrationGraph(),
  }
}

export function cloneAppState(state: AppState): AppState {
  return {
    idea: state.idea,
    settings: { ...state.settings },
    script: cloneScript(state.script),
    entities: state.entities.map((entity) => ({ ...entity })),
    storyboard: state.storyboard.map((shot) => ({ ...shot })),
    timeline: state.timeline.map((item) => ({ ...item })),
    assetJobs: state.assetJobs.map((job) => ({ ...job })),
    logs: state.logs.map((log) => ({ ...log })),
    run: {
      ...state.run,
      steps: state.run.steps.map((step) => ({ ...step })),
    },
    orchestration: cloneOrchestrationGraph(ensureOrchestrationGraph(state.orchestration)),
  }
}

export function createSnapshot(
  state: AppState,
  snapshotName?: string,
  source: ProjectSnapshot['source'] = 'manual',
): ProjectSnapshot {
  const clonedState = cloneAppState(state)
  const savedAt = clonedState.run.completedAt ?? new Date().toISOString()
  const derivedName =
    snapshotName?.trim() || clonedState.script?.title || clonedState.idea.slice(0, 48) || 'Untitled Run'

  return {
    ...clonedState,
    snapshotId: createSnapshotId(),
    snapshotName: derivedName,
    savedAt,
    source,
  }
}

export function snapshotToState(snapshot: ProjectSnapshot): AppState {
  return cloneAppState(snapshot)
}
