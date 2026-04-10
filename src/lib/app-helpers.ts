import type { AppState, AssetJob, ProjectSnapshot, RunStatus, RunStep } from '../types'

export function formatTime(timestamp?: string) {
  if (!timestamp) {
    return '尚未运行'
  }

  return new Intl.DateTimeFormat('zh-CN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(timestamp))
}

export function formatDuration(seconds: number) {
  return `${seconds.toFixed(1).replace('.0', '')}秒`
}

export function renderStatusTone(status: RunStatus) {
  switch (status) {
    case 'running':
      return 'status-pill status-pill-running'
    case 'succeeded':
      return 'status-pill status-pill-success'
    case 'failed':
      return 'status-pill status-pill-failed'
    default:
      return 'status-pill'
  }
}

export function displayRunStatus(status: RunStatus) {
  switch (status) {
    case 'running':
      return '运行中'
    case 'succeeded':
      return '已完成'
    case 'failed':
      return '失败'
    default:
      return '未开始'
  }
}

export function displayGenericStatus(status?: string) {
  switch (status) {
    case 'ready':
      return '就绪'
    case 'configured':
      return '已配置'
    case 'empty':
      return '未填充'
    case 'idle':
      return '未开始'
    case 'pending':
      return '待执行'
    case 'queued':
      return '排队中'
    case 'processing':
    case 'running':
      return '处理中'
    case 'completed':
    case 'succeeded':
      return '已完成'
    case 'failed':
      return '失败'
    case 'mock-ready':
      return '模拟就绪'
    case 'custom':
      return '自定义'
    default:
      return status ?? '未知'
  }
}

export function displayAgentName(actor: RunStep['actor']) {
  switch (actor) {
    case 'Supervisor':
      return '总控'
    case 'Screenplay Writer':
      return '脚本编排'
    case 'Character Designer':
      return '角色设计'
    case 'Storyboard Artist':
      return '分镜设计'
    case 'Video Artist':
      return '视频剪辑'
    default:
      return actor
  }
}

export function displayEntityCategory(category: string) {
  switch (category) {
    case 'Character':
      return '角色'
    case 'Location':
      return '场景'
    case 'Prop':
      return '道具'
    default:
      return category
  }
}

export function displayAssetKind(kind: AssetJob['kind']) {
  return kind === 'image' ? '图片' : '视频'
}

export function displayAssetMode(mode: AssetJob['mode']) {
  return mode === 'remote' ? '远程' : '模拟'
}

export function displayLogStatus(status: string) {
  switch (status) {
    case 'queued':
      return '排队中'
    case 'done':
      return '已完成'
    default:
      return status
  }
}

export function displaySnapshotSource(source: ProjectSnapshot['source']) {
  switch (source) {
    case 'run':
      return '流程运行'
    case 'manual':
      return '手动保存'
    case 'imported':
      return '导入快照'
    default:
      return source
  }
}

function mergeAssetJobs(currentJobs: AppState['assetJobs'], incomingJobs: AppState['assetJobs']) {
  const map = new Map(currentJobs.map((job) => [job.id, job]))

  for (const job of incomingJobs) {
    map.set(job.id, job)
  }

  return Array.from(map.values())
}

export function applyAssetJobUpdates(
  state: AppState,
  incomingJobs: AppState['assetJobs'],
): AppState {
  const assetJobs = mergeAssetJobs(state.assetJobs, incomingJobs)
  const imageJobs = new Map(
    assetJobs
      .filter((job) => job.kind === 'image')
      .map((job) => [job.sourceId, job] as const),
  )
  const videoJobs = new Map(
    assetJobs
      .filter((job) => job.kind === 'video')
      .map((job) => [job.sourceId, job] as const),
  )

  return {
    ...state,
    assetJobs,
    storyboard: state.storyboard.map((shot) => {
      const imageJob = imageJobs.get(shot.id)
      const videoJob = videoJobs.get(`timeline-${shot.id}`)

      return {
        ...shot,
        imageJobId: imageJob?.id ?? shot.imageJobId,
        imageAssetUrl: imageJob?.outputUrl ?? shot.imageAssetUrl,
        videoStatus: videoJob?.status ?? shot.videoStatus,
      }
    }),
    timeline: state.timeline.map((item) => {
      const videoJob = videoJobs.get(item.id)

      return {
        ...item,
        assetJobId: videoJob?.id ?? item.assetJobId,
        assetStatus: videoJob?.status ?? item.assetStatus,
        assetUrl: videoJob?.outputUrl ?? item.assetUrl,
        externalUrl: videoJob?.externalUrl ?? item.externalUrl,
      }
    }),
  }
}

export function createRunningSteps(): RunStep[] {
  return [
    {
      id: 'settings',
      label: '锁定设置',
      actor: 'Supervisor',
      status: 'running',
      detail: '确认画幅比例、风格、模型路由和目标时长。',
    },
    {
      id: 'script',
      label: '生成脚本',
      actor: 'Screenplay Writer',
      status: 'pending',
      detail: '把创意整理为节拍、钩子结构和旁白。',
    },
    {
      id: 'entities',
      label: '抽取实体',
      actor: 'Character Designer',
      status: 'pending',
      detail: '提取角色、场景和反复出现的视觉锚点。',
    },
    {
      id: 'storyboard',
      label: '生成分镜',
      actor: 'Storyboard Artist',
      status: 'pending',
      detail: '把脚本转成镜头、构图和提示词。',
    },
    {
      id: 'timeline',
      label: '装配时间线',
      actor: 'Video Artist',
      status: 'pending',
      detail: '把镜头整理为可编辑的剪辑时间线。',
    },
  ]
}
