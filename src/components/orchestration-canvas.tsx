import { useState } from 'react'
import {
  Background,
  Controls,
  Handle,
  MarkerType,
  MiniMap,
  Position,
  ReactFlow,
  addEdge,
  applyEdgeChanges,
  applyNodeChanges,
  type Connection,
  type Edge,
  type EdgeChange,
  type Node,
  type NodeChange,
  type NodeProps,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { displayGenericStatus } from '../lib/app-helpers'
import { appendManualNode, appendManualNodeAfter, removeGraphNode } from '../lib/orchestration-graph'
import { buildOrchestrationDsl, parseOrchestrationDsl } from '../lib/orchestration-dsl'
import { cloneOrchestrationGraph, createDefaultOrchestrationGraph } from '../lib/workspace-state'
import type { AppState, OrchestrationGraph, OrchestrationNode, WorkflowStageId } from '../types'

interface CanvasNodeData extends Record<string, unknown> {
  title: string
  category: string
  status: string
  metric: string
  detail: string
  kind: OrchestrationNode['kind']
}

type CanvasFlowNode = Node<CanvasNodeData, 'stage'>

interface OrchestrationCanvasProps {
  state: AppState
  graph: OrchestrationGraph
  selectedNodeId?: string
  onSelectNode?: (nodeId: string, stageId?: WorkflowStageId) => void
  onJumpToNode?: (stageId: WorkflowStageId) => void
  onChangeGraph: (graph: OrchestrationGraph) => void
}

const panelLabelMap: Record<WorkflowStageId, string> = {
  idea: 'Idea Input',
  settings: 'Settings',
  script: 'Script',
  entities: 'Entities',
  storyboard: 'Storyboard',
  timeline: 'Timeline',
  assets: 'Assets',
  logs: 'Logs',
}

const visualStyleLabels: Record<string, string> = {
  'Cinematic Realism': 'Cinematic Realism',
  'Neo-Noir': 'Neo-Noir',
  'Anime Ink': 'Anime Ink',
  'Commercial Clean': 'Commercial Clean',
}

function statusTone(status: string) {
  switch (status) {
    case 'succeeded':
    case 'completed':
    case 'ready':
    case 'configured':
      return 'canvas-status canvas-status-success'
    case 'running':
    case 'processing':
      return 'canvas-status canvas-status-running'
    case 'failed':
      return 'canvas-status canvas-status-failed'
    default:
      return 'canvas-status'
  }
}

function StageNode({ data }: NodeProps<CanvasFlowNode>) {
  return (
    <div className={`canvas-node canvas-node-${data.kind}`}>
      <Handle type="target" position={Position.Left} className="canvas-handle" />
      <div className="canvas-node-top">
        <span className="canvas-node-category">{data.category}</span>
        <span className={statusTone(data.status)}>{displayGenericStatus(data.status)}</span>
      </div>
      <strong>{data.title}</strong>
      <p>{data.detail}</p>
      <footer>{data.metric}</footer>
      <Handle type="source" position={Position.Right} className="canvas-handle" />
    </div>
  )
}

const nodeTypes = {
  stage: StageNode,
}

function buildRuntimeMeta(state: AppState): Record<WorkflowStageId, { status: string; metric: string; detail: string }> {
  const completedAssets = state.assetJobs.filter((job) => job.status === 'completed').length
  const failedAssets = state.assetJobs.filter((job) => job.status === 'failed').length
  const processingAssets = state.assetJobs.filter(
    (job) => job.status === 'queued' || job.status === 'processing',
  ).length
  const visualStyle = visualStyleLabels[state.settings.visualStyle] ?? state.settings.visualStyle

  return {
    idea: {
      status: state.idea.trim() ? 'ready' : 'idle',
      metric: `${state.idea.trim().length} chars`,
      detail: state.idea.trim() || 'No idea prompt yet.',
    },
    settings: {
      status: 'configured',
      metric: `${state.settings.aspectRatio} | ${state.settings.targetDuration}s`,
      detail: `${visualStyle} | ${state.settings.textProvider} / ${state.settings.imageProvider} / ${state.settings.videoProvider}`,
    },
    script: {
      status: state.script ? state.run.status : 'idle',
      metric: `${state.script?.beats.length ?? 0} beats | ${state.script?.voiceover.length ?? 0} lines`,
      detail: state.script?.title ?? 'Script is not generated yet.',
    },
    entities: {
      status: state.entities.length > 0 ? 'completed' : 'idle',
      metric: `${state.entities.length} entities`,
      detail: state.entities[0]?.name
        ? `Primary anchor: ${state.entities[0].name}`
        : 'No entities extracted yet.',
    },
    storyboard: {
      status: state.storyboard.length > 0 ? 'completed' : 'idle',
      metric: `${state.storyboard.length} shots`,
      detail: state.storyboard[0]?.title ?? 'Storyboard shots will appear after a run.',
    },
    timeline: {
      status: state.timeline.length > 0 ? 'completed' : 'idle',
      metric: `${state.timeline.length} clips`,
      detail: state.timeline[0]?.label ?? 'Timeline clips will appear after a run.',
    },
    assets: {
      status:
        failedAssets > 0
          ? 'failed'
          : processingAssets > 0
            ? 'processing'
            : state.assetJobs.length > 0
              ? 'completed'
              : 'idle',
      metric: `${completedAssets} done | ${processingAssets} running | ${failedAssets} failed`,
      detail: state.assetJobs[0]?.providerId
        ? `Primary provider: ${state.assetJobs[0].providerId}`
        : 'No generation jobs yet.',
    },
    logs: {
      status: state.logs.length > 0 ? 'completed' : 'idle',
      metric: `${state.logs.length} entries`,
      detail: state.logs[0]?.message ?? 'No run logs yet.',
    },
  }
}

function graphToFlowNodes(graph: OrchestrationGraph, state: AppState, selectedNodeId?: string) {
  const runtimeMeta = buildRuntimeMeta(state)

  return graph.nodes.map((node) => {
    const runtime = node.stageId ? runtimeMeta[node.stageId] : null

    return {
      id: node.id,
      type: 'stage',
      position: { ...node.position },
      selected: node.id === selectedNodeId,
      data: {
        title: node.title,
        category: node.category,
        detail: runtime?.detail ?? node.detail,
        status: runtime?.status ?? 'custom',
        metric: runtime?.metric ?? node.detail,
        kind: node.kind,
      },
    } satisfies CanvasFlowNode
  })
}

function graphToFlowEdges(graph: OrchestrationGraph): Edge[] {
  return graph.edges.map((edge) => ({
    id: edge.id,
    source: edge.source,
    target: edge.target,
    type: 'smoothstep',
    markerEnd: {
      type: MarkerType.ArrowClosed,
    },
    style: {
      stroke: '#4f5b70',
      strokeWidth: 1.5,
    },
  }))
}

function findGraphNode(graph: OrchestrationGraph, nodeId?: string) {
  return graph.nodes.find((node) => node.id === nodeId) ?? null
}

export function OrchestrationCanvas({
  state,
  graph,
  selectedNodeId,
  onSelectNode,
  onJumpToNode,
  onChangeGraph,
}: OrchestrationCanvasProps) {
  const [dslDraft, setDslDraft] = useState(() => buildOrchestrationDsl(graph))
  const [dslDirty, setDslDirty] = useState(false)
  const [dslError, setDslError] = useState<string | null>(null)

  const runtimeMeta = buildRuntimeMeta(state)
  const selectedGraphNode = findGraphNode(graph, selectedNodeId) ?? graph.nodes[0] ?? null
  const flowNodes = graphToFlowNodes(graph, state, selectedGraphNode?.id)
  const flowEdges = graphToFlowEdges(graph)
  const dslValue = dslDirty ? dslDraft : buildOrchestrationDsl(graph)
  const selectedRuntime = selectedGraphNode?.stageId ? runtimeMeta[selectedGraphNode.stageId] : null

  function updateGraphNode(nodeId: string, patch: Partial<OrchestrationNode>) {
    onChangeGraph({
      ...graph,
      nodes: graph.nodes.map((node) =>
        node.id === nodeId
          ? {
              ...node,
              ...patch,
              position: patch.position ? { ...patch.position } : node.position,
            }
          : node,
      ),
    })
  }

  function handleNodesChange(changes: NodeChange<CanvasFlowNode>[]) {
    const nextNodes = applyNodeChanges(changes, flowNodes)
    const sourceNodes = new Map(graph.nodes.map((node) => [node.id, node]))
    const updatedNodes = nextNodes
      .map((node) => {
        const source = sourceNodes.get(node.id)

        if (!source) {
          return null
        }

        return {
          ...source,
          position: { ...node.position },
        }
      })
      .filter((node): node is OrchestrationNode => Boolean(node))

    const retainedNodes = graph.nodes.filter(
      (node) => node.kind === 'stage' && !updatedNodes.some((updatedNode) => updatedNode.id === node.id),
    )

    onChangeGraph({
      nodes: [...updatedNodes, ...retainedNodes],
      edges: graph.edges.filter((edge) => {
        const nodeIds = new Set([...updatedNodes, ...retainedNodes].map((node) => node.id))
        return nodeIds.has(edge.source) && nodeIds.has(edge.target)
      }),
    })

    for (const change of changes) {
      if (change.type === 'select' && change.selected) {
        const source = sourceNodes.get(change.id)
        onSelectNode?.(change.id, source?.stageId)
      }
    }
  }

  function handleEdgesChange(changes: EdgeChange[]) {
    const nextEdges = applyEdgeChanges(changes, flowEdges)

    onChangeGraph({
      ...graph,
      edges: nextEdges.map((edge) => ({
        id: edge.id,
        source: edge.source,
        target: edge.target,
      })),
    })
  }

  function handleConnect(connection: Connection) {
    if (!connection.source || !connection.target) {
      return
    }

    const nextEdges = addEdge(
      {
        ...connection,
        id: `${connection.source}-${connection.target}-${Date.now()}`,
        type: 'smoothstep',
        markerEnd: {
          type: MarkerType.ArrowClosed,
        },
      },
      flowEdges,
    )

    onChangeGraph({
      ...graph,
      edges: nextEdges.map((edge) => ({
        id: edge.id,
        source: edge.source,
        target: edge.target,
      })),
    })
  }

  function syncDslFromGraph() {
    setDslDraft(buildOrchestrationDsl(graph))
    setDslDirty(false)
    setDslError(null)
  }

  function handleApplyDsl() {
    try {
      const nextGraph = parseOrchestrationDsl(dslValue)
      const nextSelectedNode =
        nextGraph.nodes.find((node) => node.id === selectedGraphNode?.id) ?? nextGraph.nodes[0]

      onChangeGraph(nextGraph)
      setDslDraft(buildOrchestrationDsl(nextGraph))
      setDslDirty(false)
      setDslError(null)

      if (nextSelectedNode) {
        onSelectNode?.(nextSelectedNode.id, nextSelectedNode.stageId)
      }
    } catch (error) {
      setDslError(error instanceof Error ? error.message : 'Failed to apply workflow DSL.')
    }
  }

  async function handleCopyDsl() {
    const currentDsl = buildOrchestrationDsl(graph)

    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(currentDsl)
      setDslError(null)
      return
    }

    window.prompt('Copy current workflow DSL', currentDsl)
  }

  function handleAddNode() {
    const result = appendManualNode(graph)

    onChangeGraph(result.graph)
    onSelectNode?.(result.node.id)
  }

  function handleAddNodeAfterSelected() {
    const result = selectedGraphNode
      ? appendManualNodeAfter(graph, selectedGraphNode.id)
      : appendManualNode(graph)

    onChangeGraph(result.graph)
    onSelectNode?.(result.node.id)
  }

  function handleDeleteSelectedNode() {
    if (!selectedGraphNode || selectedGraphNode.kind !== 'custom') {
      return
    }

    const nextGraph = removeGraphNode(cloneOrchestrationGraph(graph), selectedGraphNode.id)

    onChangeGraph(nextGraph)
    onSelectNode?.(nextGraph.nodes[0]?.id ?? '')
  }

  function handleResetGraph() {
    const nextGraph = createDefaultOrchestrationGraph()
    onChangeGraph(nextGraph)
    onSelectNode?.(nextGraph.nodes[0]?.id ?? '', nextGraph.nodes[0]?.stageId)
  }

  return (
    <div className="canvas-shell">
      <div className="canvas-board" aria-label="Workflow Canvas">
        <ReactFlow
          nodes={flowNodes}
          edges={flowEdges}
          nodeTypes={nodeTypes}
          fitView
          fitViewOptions={{ padding: 0.12 }}
          nodesDraggable
          nodesConnectable
          elementsSelectable
          panOnScroll
          onNodesChange={handleNodesChange}
          onEdgesChange={handleEdgesChange}
          onConnect={handleConnect}
          onNodeClick={(_, node) => {
            const source = findGraphNode(graph, node.id)
            onSelectNode?.(node.id, source?.stageId)
          }}
        >
          <Background gap={18} size={1} color="rgba(79, 91, 112, 0.16)" />
          <MiniMap
            pannable
            zoomable
            nodeStrokeColor={() => '#101723'}
            nodeColor={(node) => (node.data?.kind === 'custom' ? '#fff1bf' : '#f8f7f1')}
            maskColor="rgba(16, 23, 35, 0.08)"
          />
          <Controls showInteractive={false} />
        </ReactFlow>
      </div>

      <aside className="canvas-detail">
        <div className="canvas-detail-toolbar">
          <p className="panel-kicker">Flow Editor</p>
          <div className="timeline-inline-actions">
            <button type="button" className="ghost-button" onClick={handleAddNode}>
              Add Custom Node
            </button>
            <button type="button" className="ghost-button" onClick={handleAddNodeAfterSelected}>
              Add Node After Selected
            </button>
          </div>
        </div>

        {selectedGraphNode ? (
          <>
            <h3>{selectedGraphNode.title}</h3>
            <div className="canvas-detail-meta">
              <span>{selectedGraphNode.category}</span>
              <span className={statusTone(selectedRuntime?.status ?? 'custom')}>
                {displayGenericStatus(selectedRuntime?.status ?? 'custom')}
              </span>
            </div>
            <label className="field">
              <span>Node Title</span>
              <input
                aria-label="Canvas Node Title"
                value={selectedGraphNode.title}
                onChange={(event) => updateGraphNode(selectedGraphNode.id, { title: event.target.value })}
              />
            </label>
            <label className="field">
              <span>Category</span>
              <input
                aria-label="Canvas Node Category"
                value={selectedGraphNode.category}
                onChange={(event) => updateGraphNode(selectedGraphNode.id, { category: event.target.value })}
              />
            </label>
            <label className="field">
              <span>Notes</span>
              <textarea
                aria-label="Canvas Node Notes"
                value={selectedGraphNode.detail}
                rows={4}
                onChange={(event) => updateGraphNode(selectedGraphNode.id, { detail: event.target.value })}
              />
            </label>
            <div className="canvas-detail-stat">{selectedRuntime?.metric ?? selectedGraphNode.detail}</div>
            <div className="canvas-detail-actions">
              {selectedGraphNode.stageId && onJumpToNode ? (
                <button
                  type="button"
                  className="ghost-button"
                  onClick={() => onJumpToNode(selectedGraphNode.stageId as WorkflowStageId)}
                >
                  {`Open ${panelLabelMap[selectedGraphNode.stageId]}`}
                </button>
              ) : null}
              {selectedGraphNode.kind === 'custom' ? (
                <button type="button" className="ghost-button" onClick={handleDeleteSelectedNode}>
                  Delete Node
                </button>
              ) : null}
              <button type="button" className="ghost-button" onClick={handleResetGraph}>
                Reset Default Flow
              </button>
            </div>
          </>
        ) : (
          <p>Select a node to view and edit its configuration.</p>
        )}

        <div className="canvas-legend">
          <h4>How It Works</h4>
          <ul>
            <li>Built-in stage nodes define the core workflow execution sequence.</li>
            <li>Custom nodes are manual checkpoints or explanatory nodes.</li>
            <li>You can drag nodes and connect edges to express dependencies.</li>
            <li>The details panel lets you rename, annotate, and delete custom nodes.</li>
          </ul>
        </div>

        <div className="canvas-dsl">
          <div className="canvas-dsl-head">
            <h4>Workflow DSL</h4>
            <span>{dslDirty ? 'Unsynced' : 'Synced'}</span>
          </div>
          <p>Edit the JSON graph directly, then apply it back to the canvas.</p>
          <label className="field">
            <span>Workflow DSL</span>
            <textarea
              aria-label="Workflow DSL"
              rows={14}
              value={dslValue}
              onChange={(event) => {
                setDslDraft(event.target.value)
                setDslDirty(true)
                setDslError(null)
              }}
            />
          </label>
          {dslError ? <div className="canvas-dsl-error">{dslError}</div> : null}
          <div className="canvas-dsl-actions">
            <button type="button" className="ghost-button" onClick={syncDslFromGraph}>
              Sync From Canvas
            </button>
            <button type="button" className="secondary-button" onClick={handleApplyDsl}>
              Apply DSL
            </button>
            <button type="button" className="ghost-button" onClick={() => void handleCopyDsl()}>
              Copy DSL
            </button>
          </div>
        </div>
      </aside>
    </div>
  )
}
