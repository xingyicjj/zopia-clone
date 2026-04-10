import type { OrchestrationEdge, OrchestrationGraph, OrchestrationNode } from '../types'

function createNodeId(graph: OrchestrationGraph) {
  const existingIds = new Set(graph.nodes.map((node) => node.id))
  let index = graph.nodes.length + 1

  while (existingIds.has(`custom-node-${index}`)) {
    index += 1
  }

  return `custom-node-${index}`
}

function createEdgeId(graph: OrchestrationGraph, source: string, target: string) {
  const existingIds = new Set(graph.edges.map((edge) => edge.id))
  let suffix = 0
  let edgeId = `${source}-${target}`

  while (existingIds.has(edgeId)) {
    suffix += 1
    edgeId = `${source}-${target}-${suffix}`
  }

  return edgeId
}

function createManualNode(graph: OrchestrationGraph, position: { x: number; y: number }) {
  const customNodeCount = graph.nodes.filter((node) => node.kind === 'custom').length

  return {
    id: createNodeId(graph),
    kind: 'custom',
    title: `Manual Review ${customNodeCount + 1}`,
    category: 'Custom',
    detail: 'Use this as a manual checkpoint, extra agent step, or explanatory node.',
    position,
  } satisfies OrchestrationNode
}

function hasEdge(graph: OrchestrationGraph, source: string, target: string) {
  return graph.edges.some((edge) => edge.source === source && edge.target === target)
}

export function appendManualNode(graph: OrchestrationGraph) {
  const nextNode = createManualNode(graph, {
    x: 220 + graph.nodes.length * 36,
    y: 320 + graph.nodes.length * 18,
  })

  return {
    graph: {
      ...graph,
      nodes: [...graph.nodes, nextNode],
    },
    node: nextNode,
  }
}

export function appendManualNodeAfter(graph: OrchestrationGraph, sourceNodeId: string) {
  const sourceNode = graph.nodes.find((node) => node.id === sourceNodeId)

  if (!sourceNode) {
    return appendManualNode(graph)
  }

  const nextNode = createManualNode(graph, {
    x: sourceNode.position.x + 260,
    y: sourceNode.position.y + 32,
  })

  const nextEdges = hasEdge(graph, sourceNodeId, nextNode.id)
    ? graph.edges
    : [
        ...graph.edges,
        {
          id: createEdgeId(graph, sourceNodeId, nextNode.id),
          source: sourceNodeId,
          target: nextNode.id,
        } satisfies OrchestrationEdge,
      ]

  return {
    graph: {
      nodes: [...graph.nodes, nextNode],
      edges: nextEdges,
    },
    node: nextNode,
  }
}

export function removeGraphNode(graph: OrchestrationGraph, nodeId: string) {
  return {
    nodes: graph.nodes.filter((node) => node.id !== nodeId),
    edges: graph.edges.filter((edge) => edge.source !== nodeId && edge.target !== nodeId),
  }
}
