import type { OrchestrationEdge, OrchestrationGraph, OrchestrationNode, WorkflowStageId } from '../types'

const workflowStageIds = new Set<WorkflowStageId>([
  'idea',
  'settings',
  'script',
  'entities',
  'storyboard',
  'timeline',
  'assets',
  'logs',
])

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function readString(value: unknown, fallback = '') {
  return typeof value === 'string' ? value.trim() : fallback
}

function readNumber(value: unknown, fallback = 0) {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback
}

function parseNode(value: unknown, index: number): OrchestrationNode {
  if (!isRecord(value)) {
    throw new Error(`Node ${index + 1} is not a valid object.`)
  }

  const id = readString(value.id)

  if (!id) {
    throw new Error(`Node ${index + 1} is missing id.`)
  }

  const kind = value.kind === 'stage' || value.kind === 'custom' ? value.kind : 'custom'
  const stageId = readString(value.stageId)

  if (kind === 'stage' && !stageId) {
    throw new Error(`Stage node ${id} is missing stageId.`)
  }

  if (kind === 'custom' && stageId) {
    throw new Error(`Custom node ${id} cannot declare stageId.`)
  }

  if (stageId && !workflowStageIds.has(stageId as WorkflowStageId)) {
    throw new Error(`Node ${id} uses unknown stageId: ${stageId}.`)
  }

  const position = isRecord(value.position) ? value.position : {}

  return {
    id,
    kind,
    title: readString(value.title, id),
    category: readString(value.category, kind === 'stage' ? 'Stage' : 'Custom'),
    detail: readString(value.detail, ''),
    position: {
      x: readNumber(position.x),
      y: readNumber(position.y),
    },
    ...(stageId ? { stageId: stageId as WorkflowStageId } : {}),
  }
}

function parseEdge(value: unknown, index: number): OrchestrationEdge {
  if (!isRecord(value)) {
    throw new Error(`Edge ${index + 1} is not a valid object.`)
  }

  const source = readString(value.source)
  const target = readString(value.target)

  if (!source || !target) {
    throw new Error(`Edge ${index + 1} is missing source or target.`)
  }

  return {
    id: readString(value.id, `${source}-${target}`),
    source,
    target,
  }
}

export function buildOrchestrationDsl(graph: OrchestrationGraph) {
  return JSON.stringify(
    {
      nodes: graph.nodes.map((node) => ({
        id: node.id,
        kind: node.kind,
        title: node.title,
        category: node.category,
        detail: node.detail,
        position: {
          x: node.position.x,
          y: node.position.y,
        },
        ...(node.stageId ? { stageId: node.stageId } : {}),
      })),
      edges: graph.edges.map((edge) => ({
        id: edge.id,
        source: edge.source,
        target: edge.target,
      })),
    },
    null,
    2,
  )
}

export function parseOrchestrationDsl(input: string): OrchestrationGraph {
  let parsed: unknown

  try {
    parsed = JSON.parse(input)
  } catch {
    throw new Error('Workflow DSL is not valid JSON.')
  }

  if (!isRecord(parsed) || !Array.isArray(parsed.nodes) || !Array.isArray(parsed.edges)) {
    throw new Error('Workflow DSL must include nodes and edges arrays.')
  }

  const nodes = parsed.nodes.map(parseNode)
  const nodeIds = new Set<string>()
  const stageIds = new Set<WorkflowStageId>()

  for (const node of nodes) {
    if (nodeIds.has(node.id)) {
      throw new Error(`Duplicate node id: ${node.id}.`)
    }

    nodeIds.add(node.id)

    if (node.stageId) {
      if (stageIds.has(node.stageId)) {
        throw new Error(`Stage ${node.stageId} can only map to one node.`)
      }

      stageIds.add(node.stageId)
    }
  }

  const edges = parsed.edges.map(parseEdge)

  for (const edge of edges) {
    if (!nodeIds.has(edge.source) || !nodeIds.has(edge.target)) {
      throw new Error(`Edge ${edge.id} points to a missing node.`)
    }
  }

  return {
    nodes,
    edges,
  }
}
