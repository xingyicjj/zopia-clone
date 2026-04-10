import { describe, expect, test } from 'vitest'
import { appendManualNodeAfter, removeGraphNode } from './orchestration-graph'

const baseGraph = {
  nodes: [
    {
      id: 'node-script',
      kind: 'stage' as const,
      title: 'Script',
      category: 'Writing',
      detail: 'Generate script.',
      position: { x: 120, y: 80 },
      stageId: 'script' as const,
    },
    {
      id: 'node-assets',
      kind: 'stage' as const,
      title: 'Assets',
      category: 'Rendering',
      detail: 'Generate assets.',
      position: { x: 420, y: 80 },
      stageId: 'assets' as const,
    },
  ],
  edges: [
    {
      id: 'node-script-node-assets',
      source: 'node-script',
      target: 'node-assets',
    },
  ],
}

describe('orchestration-graph', () => {
  test('appends a linked custom node after the selected node', () => {
    const result = appendManualNodeAfter(baseGraph, 'node-script')

    expect(result.node.title).toBe('Manual Review 1')
    expect(result.node.position).toEqual({ x: 380, y: 112 })
    expect(result.graph.edges).toEqual([
      ...baseGraph.edges,
      {
        id: 'node-script-custom-node-3',
        source: 'node-script',
        target: 'custom-node-3',
      },
    ])
  })

  test('removes a node and its incident edges', () => {
    const withCustomNode = appendManualNodeAfter(baseGraph, 'node-script').graph
    const removed = removeGraphNode(withCustomNode, 'custom-node-3')

    expect(removed.nodes.map((node) => node.id)).toEqual(['node-script', 'node-assets'])
    expect(removed.edges).toEqual(baseGraph.edges)
  })
})
