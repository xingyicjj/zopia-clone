import { describe, expect, test } from 'vitest'
import { buildOrchestrationDsl, parseOrchestrationDsl } from './orchestration-dsl'

describe('orchestration dsl', () => {
  test('serializes and parses a graph roundtrip', () => {
    const source = {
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
          id: 'custom-review',
          kind: 'custom' as const,
          title: 'Manual QA',
          category: 'Review',
          detail: 'Validate script and shot sequence.',
          position: { x: 420, y: 180 },
        },
      ],
      edges: [
        {
          id: 'node-script-custom-review',
          source: 'node-script',
          target: 'custom-review',
        },
      ],
    }

    const dsl = buildOrchestrationDsl(source)
    expect(parseOrchestrationDsl(dsl)).toEqual(source)
  })

  test('rejects edges that point to missing nodes', () => {
    expect(() =>
      parseOrchestrationDsl(`{
        "nodes": [
          {
            "id": "node-script",
            "kind": "stage",
            "title": "Script",
            "category": "Writing",
            "detail": "Generate script.",
            "position": { "x": 0, "y": 0 },
            "stageId": "script"
          }
        ],
        "edges": [
          {
            "id": "broken-edge",
            "source": "node-script",
            "target": "missing-node"
          }
        ]
      }`),
    ).toThrow('Edge broken-edge points to a missing node.')
  })
})
