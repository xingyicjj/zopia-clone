export type ProviderKind = 'text' | 'image' | 'video'

export type ProviderAccess = 'built-in' | 'free-tier' | 'trial' | 'paid'

export type RunStatus = 'idle' | 'running' | 'succeeded' | 'failed'

export type StepStatus = 'pending' | 'running' | 'completed' | 'failed'

export type WorkflowAgent =
  | 'Supervisor'
  | 'Screenplay Writer'
  | 'Character Designer'
  | 'Storyboard Artist'
  | 'Video Artist'

export type AssetKind = 'image' | 'video'

export type WorkflowStageId =
  | 'idea'
  | 'settings'
  | 'script'
  | 'entities'
  | 'storyboard'
  | 'timeline'
  | 'assets'
  | 'logs'

export type ExecutableWorkflowStageId =
  | 'settings'
  | 'script'
  | 'entities'
  | 'storyboard'
  | 'timeline'
  | 'assets'

export type AssetJobStatus =
  | 'queued'
  | 'processing'
  | 'completed'
  | 'failed'

export type OrchestrationNodeKind = 'stage' | 'custom'

export interface ProviderOption {
  id: string
  kind: ProviderKind
  label: string
  access: ProviderAccess
  summary: string
  docsUrl?: string
  envKeys: string[]
}

export interface Settings {
  aspectRatio: string
  visualStyle: string
  targetDuration: number
  textProvider: string
  imageProvider: string
  videoProvider: string
}

export interface ScriptData {
  title: string
  tagline: string
  premise: string
  beats: string[]
  voiceover: string[]
}

export interface EntityRecord {
  id: string
  name: string
  category: 'Character' | 'Location' | 'Prop'
  summary: string
  visualAnchor: string
  signatureLook: string
}

export interface StoryboardShot {
  id: string
  title: string
  purpose: string
  camera: string
  location: string
  durationSeconds: number
  keyframePrompt: string
  imageAssetUrl?: string
  imageJobId?: string
  videoStatus: string
}

export interface TimelineItem {
  id: string
  label: string
  startSeconds: number
  durationSeconds: number
  sourceOffsetSeconds?: number
  trackId: string
  assetPrompt: string
  assetUrl: string
  assetStatus?: string
  assetJobId?: string
  externalUrl?: string
}

export interface AssetJob {
  id: string
  kind: AssetKind
  sourceId: string
  sourceLabel: string
  providerId: string
  status: AssetJobStatus
  prompt: string
  outputUrl?: string
  externalUrl?: string
  error?: string
  providerData?: Record<string, string | number | boolean | null>
  mode: 'mock' | 'remote'
  ownerId?: string
  workspaceId?: string
  createdAt: string
  updatedAt: string
}

export interface WorkflowLog {
  id: string
  agent: WorkflowAgent
  tool: string
  status: 'queued' | 'done'
  message: string
}

export interface RunStep {
  id: string
  label: string
  actor: WorkflowAgent
  status: StepStatus
  detail: string
}

export interface RunSummary {
  status: RunStatus
  summary: string
  completedAt?: string
  steps: RunStep[]
}

export interface OrchestrationNode {
  id: string
  kind: OrchestrationNodeKind
  title: string
  category: string
  detail: string
  position: {
    x: number
    y: number
  }
  stageId?: WorkflowStageId
}

export interface OrchestrationEdge {
  id: string
  source: string
  target: string
}

export interface OrchestrationGraph {
  nodes: OrchestrationNode[]
  edges: OrchestrationEdge[]
}

export interface WorkflowResult {
  script: ScriptData
  entities: EntityRecord[]
  storyboard: StoryboardShot[]
  timeline: TimelineItem[]
  assetJobs: AssetJob[]
  logs: WorkflowLog[]
  run: RunSummary
}

export interface WorkflowInput {
  idea: string
  settings: Settings
  orchestration: OrchestrationGraph
}

export interface AppState {
  idea: string
  settings: Settings
  script: ScriptData | null
  entities: EntityRecord[]
  storyboard: StoryboardShot[]
  timeline: TimelineItem[]
  assetJobs: AssetJob[]
  logs: WorkflowLog[]
  run: RunSummary
  orchestration: OrchestrationGraph
}

export interface ProjectSnapshot extends AppState {
  snapshotId: string
  snapshotName: string
  savedAt: string
  source: 'run' | 'manual' | 'imported'
}

export interface WorkspaceState {
  current: AppState
  history: ProjectSnapshot[]
}

export interface WorkspaceRecord {
  ownerId: string
  workspaceId: string
  baseId?: string
  episodeId?: string
  sessionId?: string
  workspace: WorkspaceState
  createdAt: string
  updatedAt: string
}

export interface BaseRecord {
  id: string
  ownerId: string
  title: string
  createdAt: string
  updatedAt: string
}

export interface EpisodeRecord {
  id: string
  ownerId: string
  baseId: string
  title: string
  createdAt: string
  updatedAt: string
}

export interface SessionRecord {
  id: string
  ownerId: string
  baseId: string
  episodeId: string
  workspaceId: string
  title: string
  status: RunStatus
  createdAt: string
  updatedAt: string
}

export type RouteRecordKind = 'base' | 'episode' | 'session'

export type AppView =
  | 'home'
  | 'download'
  | 'openclaw'
  | 'seedance'
  | 'projects'
  | 'assets'
  | 'characters'
  | 'workspace'

export interface SessionRunRecord {
  snapshotId: string
  ownerId: string
  workspaceId: string
  baseId: string
  episodeId: string
  sessionId: string
  snapshotName: string
  scriptTitle?: string
  idea: string
  status: RunStatus
  summary: string
  storyboardCount: number
  assetJobCount: number
  logCount: number
  savedAt: string
  createdAt: string
  updatedAt: string
}

export interface RouteCatalogContext {
  base: BaseRecord
  episode: EpisodeRecord
  session: SessionRecord
}

export interface RouteCatalogBrowser {
  bases: BaseRecord[]
  episodes: EpisodeRecord[]
  sessions: SessionRecord[]
}

export interface RouteContext {
  view: AppView
  locale: string
  baseId: string
  episodeId: string
  sessionId: string
  pathname: string
  href: string
}

export interface ClientSession {
  userId: string
  token: string
  workspaceId: string
  routeCatalog?: RouteCatalogContext
}
