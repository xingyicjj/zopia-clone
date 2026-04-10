import { describe, expect, test } from 'vitest'
import type { OrchestrationGraph } from '../types'
import { createDefaultOrchestrationGraph, ensureOrchestrationGraph } from './workspace-state'

describe('workspace-state orchestration normalization', () => {
  test('creates a compact default stage layout', () => {
    const graph = createDefaultOrchestrationGraph()
    const maxX = Math.max(...graph.nodes.map((node) => node.position.x))
    expect(maxX).toBeLessThanOrEqual(1000)
    expect(graph.nodes.find((node) => node.stageId === 'idea')?.title).toBe('Idea Input')
  })

  test('normalizes legacy wide stage positions and metadata', () => {
    const legacyGraph: OrchestrationGraph = {
      nodes: [
        {
          id: 'node-idea',
          stageId: 'idea',
          kind: 'stage',
          title: 'garbled-idea',
          category: 'garbled-category',
          detail: 'garbled-detail',
          position: { x: 40, y: 80 },
        },
        {
          id: 'node-settings',
          stageId: 'settings',
          kind: 'stage',
          title: 'garbled-settings',
          category: 'garbled-category',
          detail: 'garbled-detail',
          position: { x: 340, y: 80 },
        },
        {
          id: 'node-script',
          stageId: 'script',
          kind: 'stage',
          title: 'garbled-script',
          category: 'garbled-category',
          detail: 'garbled-detail',
          position: { x: 640, y: 80 },
        },
        {
          id: 'node-entities',
          stageId: 'entities',
          kind: 'stage',
          title: 'garbled-entities',
          category: 'garbled-category',
          detail: 'garbled-detail',
          position: { x: 940, y: 20 },
        },
        {
          id: 'node-storyboard',
          stageId: 'storyboard',
          kind: 'stage',
          title: 'garbled-storyboard',
          category: 'garbled-category',
          detail: 'garbled-detail',
          position: { x: 940, y: 180 },
        },
        {
          id: 'node-timeline',
          stageId: 'timeline',
          kind: 'stage',
          title: 'garbled-timeline',
          category: 'garbled-category',
          detail: 'garbled-detail',
          position: { x: 1240, y: 180 },
        },
        {
          id: 'node-assets',
          stageId: 'assets',
          kind: 'stage',
          title: 'garbled-assets',
          category: 'garbled-category',
          detail: 'garbled-detail',
          position: { x: 1540, y: 180 },
        },
        {
          id: 'node-logs',
          stageId: 'logs',
          kind: 'stage',
          title: 'garbled-logs',
          category: 'garbled-category',
          detail: 'garbled-detail',
          position: { x: 1840, y: 180 },
        },
      ],
      edges: [
        { id: 'node-idea-node-settings', source: 'node-idea', target: 'node-settings' },
        { id: 'node-settings-node-script', source: 'node-settings', target: 'node-script' },
        { id: 'node-script-node-entities', source: 'node-script', target: 'node-entities' },
        { id: 'node-script-node-storyboard', source: 'node-script', target: 'node-storyboard' },
        { id: 'node-entities-node-storyboard', source: 'node-entities', target: 'node-storyboard' },
        { id: 'node-storyboard-node-timeline', source: 'node-storyboard', target: 'node-timeline' },
        { id: 'node-storyboard-node-assets', source: 'node-storyboard', target: 'node-assets' },
        { id: 'node-timeline-node-assets', source: 'node-timeline', target: 'node-assets' },
        { id: 'node-assets-node-logs', source: 'node-assets', target: 'node-logs' },
      ],
    }

    const normalized = ensureOrchestrationGraph(legacyGraph)
    const maxX = Math.max(...normalized.nodes.map((node) => node.position.x))
    expect(maxX).toBeLessThanOrEqual(1000)
    expect(normalized.nodes.find((node) => node.stageId === 'script')?.title).toBe('Script')
  })
})
