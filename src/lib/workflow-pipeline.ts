import { getProviderById } from './providers'
import type {
  AssetJob,
  ExecutableWorkflowStageId,
  EntityRecord,
  RunStep,
  ScriptData,
  StoryboardShot,
  TimelineItem,
  WorkflowAgent,
  WorkflowInput,
  WorkflowLog,
  WorkflowResult,
} from '../types'

export interface WorkflowPipelineState {
  script: ScriptData | null
  entities: EntityRecord[]
  storyboard: StoryboardShot[]
  timeline: TimelineItem[]
  assetJobs: AssetJob[]
  logs: WorkflowLog[]
}

export interface WorkflowStageRunContext {
  input: WorkflowInput
  state: WorkflowPipelineState
}

export interface WorkflowStagePlugin {
  id: ExecutableWorkflowStageId
  label: string
  actor: WorkflowAgent
  detail: string
  tool: string
  run: (
    context: WorkflowStageRunContext,
  ) => Promise<Partial<WorkflowPipelineState>> | Partial<WorkflowPipelineState>
}

export type WorkflowStageOverride =
  | WorkflowStagePlugin
  | ((stage: WorkflowStagePlugin) => WorkflowStagePlugin)

export type WorkflowStageOverrides = Partial<
  Record<ExecutableWorkflowStageId, WorkflowStageOverride>
>

const executableStageFallbackOrder: ExecutableWorkflowStageId[] = [
  'settings',
  'script',
  'entities',
  'storyboard',
  'timeline',
  'assets',
]

function slugify(input: string) {
  const normalized = input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')

  return normalized || 'asset'
}

function sentence(input: string) {
  return input.replace(/\s+/g, ' ').trim()
}

export function buildScript(idea: string): ScriptData {
  const normalizedIdea = sentence(idea)
  const titleSeed = normalizedIdea.slice(0, 24)

  return {
    title: `${titleSeed} / 导演剪辑版`,
    tagline: '一个创意，串起脚本、分镜与时间线',
    premise: `概述：${normalizedIdea}。输出将围绕五镜头短视频结构展开，而不是长篇剧本。`,
    beats: [
      '0-6 秒：用最强反差或谜团开场，立刻抓住注意力。',
      '6-14 秒：交代主角是谁，以及此刻为什么必须进入现场。',
      '14-24 秒：固定会反复出现的视觉锚点，保证分镜统一。',
      '24-36 秒：抬高冲突，用一个明确动作推进剧情。',
      '36-45 秒：以悬念、反转或下一步行动号召收束。',
    ],
    voiceover: [
      '真相不是你第一次看见它的时候出现的，而是它开始重复的时候。',
      '每一帧都指向同一个人，可其中一个本不该存在。',
      '如果回放里的那个人真的是我，缺失的到底是哪一段记忆？',
    ],
  }
}

export function buildEntities(): EntityRecord[] {
  return [
    {
      id: 'entity-investigator',
      name: '林烁',
      category: 'Character',
      summary: '一名失忆调查员，拖着疲惫身躯追查被抹去的真相。',
      visualAnchor: '湿透的风衣、克制的动作、冷光下明显的倦意。',
      signatureLook: '深色羊毛大衣、旧证件卡和苍白边缘光。',
    },
    {
      id: 'entity-double',
      name: '复制体',
      category: 'Character',
      summary: '只会出现在回放和反射中的第二个主角版本。',
      visualAnchor: '相同轮廓、更平静的姿态，动作比现实慢半拍。',
      signatureLook: '带绿色监控偏色的幽灵残影。',
    },
    {
      id: 'entity-location',
      name: '旧案档案走廊',
      category: 'Location',
      summary: '封存多年的档案通道，连接所有关键揭示。',
      visualAnchor: '积水反光、应急灯、金属门和潮湿墙面。',
      signatureLook: '青绿色溢光与霓虹反射混合在混凝土表面。',
    },
    {
      id: 'entity-prop',
      name: '监控定格',
      category: 'Prop',
      summary: '反复出现的证据物，让“第二个自己”无法被否认。',
      visualAnchor: '打印时间戳、马克笔圈注和放大的局部裁切。',
      signatureLook: '台灯下高反差纸张纹理。',
    },
  ]
}

export function buildStoryboard(targetDuration: number): StoryboardShot[] {
  const beatDurations = [6, 8, 10, 12, Math.max(6, targetDuration - 36)]

  return [
    {
      id: 'shot-1',
      title: '1. 暴雨开场',
      purpose: '用第一张监控画面里的矛盾感钩住观众。',
      camera: '竖构图缓推，最后硬切到监控屏特写。',
      location: '暴雨小巷外景与监控室。',
      durationSeconds: beatDurations[0],
      keyframePrompt:
        '竖屏构图，暴雨夜黑色电影小巷，监控屏冷光，悬疑氛围，揭示前的压迫感',
      imageAssetUrl: 'mock://image/shot-1',
      videoStatus: 'mock-ready',
    },
    {
      id: 'shot-2',
      title: '2. 证据落地',
      purpose: '把主角带回重启调查的旧案现场。',
      camera: '肩位跟拍进入门口，再稳步推进走廊。',
      location: '废弃档案走廊入口。',
      durationSeconds: beatDurations[1],
      keyframePrompt:
        '调查员走入废弃走廊，湿透风衣，应急灯闪烁，冷调悬疑写实',
      imageAssetUrl: 'mock://image/shot-2',
      videoStatus: 'mock-ready',
    },
    {
      id: 'shot-3',
      title: '3. 第二个自己',
      purpose: '打出核心反转，让复制体无法被忽视。',
      camera: '监控视角切到主观反应特写。',
      location: '回放界面与证据桌。',
      durationSeconds: beatDurations[2],
      keyframePrompt:
        '监控回放里出现第二个自己，纸质证据铺满桌面，绿色屏幕偏色，戏剧化写实',
      imageAssetUrl: 'mock://image/shot-3',
      videoStatus: 'mock-ready',
    },
    {
      id: 'shot-4',
      title: '4. 走廊逼近',
      purpose: '把静态揭示推进成具备方向感的行动冲突。',
      camera: '横移跟拍后急停到人物近景。',
      location: '档案墙与走廊拐角。',
      durationSeconds: beatDurations[3],
      keyframePrompt:
        '调查员冲过档案墙，湿地面反光，紧张搜寻，高对比阴影',
      imageAssetUrl: 'mock://image/shot-4',
      videoStatus: 'mock-ready',
    },
    {
      id: 'shot-5',
      title: '5. 悬念收束',
      purpose: '用最强悬念问题收尾，留下续看动力。',
      camera: '静止极近特写，眼中映出监控画面。',
      location: '监控终端。',
      durationSeconds: beatDurations[4],
      keyframePrompt:
        '眼部极近特写，监控屏里映出第二个自己，悬念式结尾，高级预告片质感',
      imageAssetUrl: 'mock://image/shot-5',
      videoStatus: 'mock-ready',
    },
  ]
}

export function buildTimeline(storyboard: StoryboardShot[]): TimelineItem[] {
  let cursor = 0

  return storyboard.map((shot) => {
    const item: TimelineItem = {
      id: `timeline-${shot.id}`,
      label: shot.title,
      startSeconds: cursor,
      durationSeconds: shot.durationSeconds,
      sourceOffsetSeconds: 0,
      trackId: 'main',
      assetPrompt: shot.keyframePrompt,
      assetUrl: `mock://video/${slugify(shot.id)}`,
      assetStatus: 'mock-ready',
    }

    cursor += shot.durationSeconds
    return item
  })
}

export function buildAssetJobs(
  storyboard: StoryboardShot[],
  timeline: TimelineItem[],
  input: WorkflowInput,
): AssetJob[] {
  const timestamp = new Date().toISOString()

  const imageJobs = storyboard.map((shot) => ({
    id: `asset-image-${shot.id}`,
    kind: 'image',
    sourceId: shot.id,
    sourceLabel: shot.title,
    providerId: input.settings.imageProvider,
    status: 'completed',
    prompt: shot.keyframePrompt,
    outputUrl: shot.imageAssetUrl,
    providerData: {},
    mode: 'mock',
    createdAt: timestamp,
    updatedAt: timestamp,
  })) satisfies AssetJob[]

  const videoJobs = timeline.map((item) => ({
    id: `asset-video-${item.id}`,
    kind: 'video',
    sourceId: item.id,
    sourceLabel: item.label,
    providerId: input.settings.videoProvider,
    status: 'completed',
    prompt: item.assetPrompt,
    outputUrl: item.assetUrl,
    providerData: {},
    mode: 'mock',
    createdAt: timestamp,
    updatedAt: timestamp,
  })) satisfies AssetJob[]

  return [...imageJobs, ...videoJobs]
}

export function createWorkflowLog(
  logs: WorkflowLog[],
  actor: WorkflowAgent,
  tool: string,
  message: string,
): WorkflowLog[] {
  return [
    ...logs,
    {
      id: `log-${logs.length + 1}`,
      agent: actor,
      tool,
      status: 'done',
      message,
    },
  ]
}

function resolveStageOrder(stages: WorkflowStagePlugin[], input: WorkflowInput) {
  const stageById = new Map(stages.map((stage) => [stage.id, stage]))
  const fallbackIndex = new Map(
    executableStageFallbackOrder.map((stageId, index) => [stageId, index]),
  )
  const graphNodes = input.orchestration.nodes.filter(
    (node) => node.stageId && stageById.has(node.stageId as ExecutableWorkflowStageId),
  )
  const nodeToStage = new Map(
    graphNodes.map((node) => [node.id, node.stageId as ExecutableWorkflowStageId]),
  )
  const indegree = new Map<ExecutableWorkflowStageId, number>()
  const adjacency = new Map<ExecutableWorkflowStageId, Set<ExecutableWorkflowStageId>>()

  for (const stage of stages) {
    indegree.set(stage.id, 0)
    adjacency.set(stage.id, new Set())
  }

  for (const edge of input.orchestration.edges) {
    const sourceStage = nodeToStage.get(edge.source)
    const targetStage = nodeToStage.get(edge.target)

    if (!sourceStage || !targetStage || sourceStage === targetStage) {
      continue
    }

    const targets = adjacency.get(sourceStage)

    if (targets && !targets.has(targetStage)) {
      targets.add(targetStage)
      indegree.set(targetStage, (indegree.get(targetStage) ?? 0) + 1)
    }
  }

  const ready = stages
    .filter((stage) => (indegree.get(stage.id) ?? 0) === 0)
    .sort(
      (left, right) =>
        (fallbackIndex.get(left.id) ?? 0) - (fallbackIndex.get(right.id) ?? 0),
    )
  const ordered: WorkflowStagePlugin[] = []

  while (ready.length > 0) {
    const current = ready.shift()

    if (!current) {
      break
    }

    ordered.push(current)

    for (const target of adjacency.get(current.id) ?? []) {
      indegree.set(target, (indegree.get(target) ?? 1) - 1)

      if ((indegree.get(target) ?? 0) === 0) {
        const targetStage = stageById.get(target)

        if (targetStage) {
          ready.push(targetStage)
          ready.sort(
            (left, right) =>
              (fallbackIndex.get(left.id) ?? 0) - (fallbackIndex.get(right.id) ?? 0),
          )
        }
      }
    }
  }

  return ordered.length === stages.length ? ordered : stages
}

function createDefaultWorkflowStages(options?: {
  buildScript?: (
    input: WorkflowInput,
    state: WorkflowPipelineState,
  ) => Promise<ScriptData> | ScriptData
}): WorkflowStagePlugin[] {
  return [
    {
      id: 'settings',
      label: '锁定设置',
      actor: 'Supervisor',
      detail: '确认画幅比例、风格、模型路由和目标时长。',
      tool: 'save_basic_settings',
      run: ({ input, state }) => {
        const textProvider = getProviderById(input.settings.textProvider)

        return {
          logs: createWorkflowLog(
            state.logs,
            'Supervisor',
            'save_basic_settings',
            `已锁定 ${input.settings.aspectRatio}、${input.settings.visualStyle}，文本模型路由到 ${textProvider?.label ?? '未知模型'}。`,
          ),
        }
      },
    },
    {
      id: 'script',
      label: '生成脚本',
      actor: 'Screenplay Writer',
      detail: '把创意整理为节拍、钩子结构和旁白。',
      tool: 'write_file',
      run: async ({ input, state }) => {
        const script = options?.buildScript
          ? await options.buildScript(input, state)
          : buildScript(input.idea)

        return {
          script,
          logs: createWorkflowLog(
            state.logs,
            'Screenplay Writer',
            'write_file',
            '已把创意压缩成适合短视频预演的五段式脚本包。',
          ),
        }
      },
    },
    {
      id: 'entities',
      label: '提取实体',
      actor: 'Character Designer',
      detail: '提取角色、场景和反复出现的视觉锚点。',
      tool: 'create_entity_table',
      run: ({ state }) => ({
        entities: buildEntities(),
        logs: createWorkflowLog(
          state.logs,
          'Character Designer',
          'create_entity_table',
          '已整理出角色、道具和场景锚点，用于统一视觉表达。',
        ),
      }),
    },
    {
      id: 'storyboard',
      label: '生成分镜',
      actor: 'Storyboard Artist',
      detail: '把故事节拍转换成镜头、构图和提示词。',
      tool: 'create_storyboard_table',
      run: ({ input, state }) => {
        const imageProvider = getProviderById(input.settings.imageProvider)

        return {
          storyboard: buildStoryboard(input.settings.targetDuration),
          logs: createWorkflowLog(
            state.logs,
            'Storyboard Artist',
            'create_storyboard_table',
            `已为 ${imageProvider?.label ?? '未知模型'} 准备五个镜头提示词。`,
          ),
        }
      },
    },
    {
      id: 'timeline',
      label: '装配时间线',
      actor: 'Video Artist',
      detail: '把镜头整理为可编辑的剪辑时间线。',
      tool: 'build_timeline',
      run: ({ state }) => ({
        timeline: buildTimeline(state.storyboard),
        logs: createWorkflowLog(
          state.logs,
          'Video Artist',
          'build_timeline',
          '已把分镜顺序整理成可编辑的时间线片段。',
        ),
      }),
    },
    {
      id: 'assets',
      label: '排队素材',
      actor: 'Video Artist',
      detail: '生成占位素材并排队渲染任务。',
      tool: 'queue_video_assets',
      run: ({ input, state }) => {
        const videoProvider = getProviderById(input.settings.videoProvider)
        const storyboard = state.storyboard.map((shot) => ({
          ...shot,
          imageJobId: `asset-image-${shot.id}`,
          videoStatus: 'mock-ready',
        }))
        const timeline = state.timeline.map((item) => ({
          ...item,
          assetJobId: `asset-video-${item.id}`,
          assetStatus: 'mock-ready',
        }))

        return {
          storyboard,
          timeline,
          assetJobs: buildAssetJobs(storyboard, timeline, input),
          logs: createWorkflowLog(
            state.logs,
            'Video Artist',
            'queue_video_assets',
            `已为 ${videoProvider?.label ?? '未知模型'} 准备时间线占位素材。`,
          ),
        }
      },
    },
  ]
}

export function createLocalWorkflowStages(options?: {
  buildScript?: (
    input: WorkflowInput,
    state: WorkflowPipelineState,
  ) => Promise<ScriptData> | ScriptData
  overrides?: WorkflowStageOverrides
}): WorkflowStagePlugin[] {
  const stages = createDefaultWorkflowStages(options)

  return stages.map((stage) => {
    const override = options?.overrides?.[stage.id]

    if (!override) {
      return stage
    }

    return typeof override === 'function' ? override(stage) : override
  })
}

export async function runWorkflowPipeline(
  input: WorkflowInput,
  stages: WorkflowStagePlugin[],
): Promise<WorkflowResult> {
  let pipelineState: WorkflowPipelineState = {
    script: null,
    entities: [],
    storyboard: [],
    timeline: [],
    assetJobs: [],
    logs: [],
  }

  const orderedStages = resolveStageOrder(stages, input)
  const steps: RunStep[] = []

  for (const stage of orderedStages) {
    const result = await stage.run({
      input,
      state: pipelineState,
    })

    pipelineState = {
      ...pipelineState,
      ...result,
      logs: result.logs ?? pipelineState.logs,
    }

    steps.push({
      id: stage.id,
      label: stage.label,
      actor: stage.actor,
      status: 'completed',
      detail: stage.detail,
    })
  }

  if (!pipelineState.script) {
    throw new Error('流程执行完成，但没有产出脚本。')
  }

  return {
    script: pipelineState.script,
    entities: pipelineState.entities,
    storyboard: pipelineState.storyboard,
    timeline: pipelineState.timeline,
    assetJobs: pipelineState.assetJobs,
    logs: pipelineState.logs,
    run: {
      status: 'succeeded',
      completedAt: new Date().toISOString(),
      summary: '流程已完成，脚本、实体、分镜、时间线和素材任务都已准备就绪。',
      steps,
    },
  }
}
