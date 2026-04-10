import type { RefObject } from 'react'
import {
  accessToneMap,
  defaultSettings,
  getProviderById,
  kindLabels,
  providerCatalog,
} from '../lib/providers'
import {
  displayAgentName,
  displayAssetKind,
  displayAssetMode,
  displayEntityCategory,
  displayGenericStatus,
  displayLogStatus,
  displayRunStatus,
  displaySnapshotSource,
  formatDuration,
  formatTime,
  renderStatusTone,
} from '../lib/app-helpers'
import { TimelineEditor } from './timeline-editor'
import type {
  AppState,
  AssetJob,
  ProjectSnapshot,
  ProviderKind,
  Settings,
  WorkflowStageId,
  WorkspaceState,
} from '../types'

const visualStyleOptions = [
  { value: 'Cinematic Realism', label: '电影写实' },
  { value: 'Neo-Noir', label: '新黑色电影' },
  { value: 'Anime Ink', label: '动漫墨线' },
  { value: 'Commercial Clean', label: '商业极简' },
]

function renderProviders(
  state: AppState,
  handleSettingChange: <K extends keyof Settings>(key: K, value: Settings[K]) => void,
  kind: ProviderKind,
) {
  return providerCatalog
    .filter((provider) => provider.kind === kind)
    .map((provider) => {
      const selectedId =
        kind === 'text'
          ? state.settings.textProvider
          : kind === 'image'
            ? state.settings.imageProvider
            : state.settings.videoProvider
      const checked = provider.id === selectedId

      return (
        <label
          key={provider.id}
          className={`provider-card ${checked ? 'provider-card-selected' : ''}`}
        >
          <div className="provider-card-top">
            <div>
              <strong>{provider.label}</strong>
              <span className={`access-pill access-pill-${provider.access}`}>
                {accessToneMap[provider.access]}
              </span>
            </div>
            <input
              type="radio"
              name={`${kind}-provider`}
              checked={checked}
              onChange={() => {
                if (kind === 'text') {
                  handleSettingChange('textProvider', provider.id)
                  return
                }

                if (kind === 'image') {
                  handleSettingChange('imageProvider', provider.id)
                  return
                }

                handleSettingChange('videoProvider', provider.id)
              }}
            />
          </div>
          <p>{provider.summary}</p>
          <div className="provider-meta">
            <span>{provider.envKeys.join(', ') || '无需配置'}</span>
            {provider.docsUrl ? (
              <a href={provider.docsUrl} target="_blank" rel="noreferrer">
                官方文档
              </a>
            ) : null}
          </div>
        </label>
      )
    })
}

interface DashboardPanelsProps {
  state: AppState
  workspace: WorkspaceState
  panelRefs: Record<WorkflowStageId, RefObject<HTMLElement | null>>
  assetKindFilter: 'all' | 'image' | 'video'
  assetStatusFilter: 'all' | 'queued' | 'processing' | 'completed' | 'failed'
  assetBusyIds: string[]
  filteredAssetJobs: AssetJob[]
  visibleFailedAssetJobs: AssetJob[]
  visibleRefreshableAssetJobs: AssetJob[]
  setAssetKindFilter: (value: 'all' | 'image' | 'video') => void
  setAssetStatusFilter: (
    value: 'all' | 'queued' | 'processing' | 'completed' | 'failed',
  ) => void
  handleIdeaChange: (value: string) => void
  handleSettingChange: <K extends keyof Settings>(key: K, value: Settings[K]) => void
  handleTimelineReorder: (sourceId: string, targetId: string) => void
  handleTimelineTrackChange: (itemId: string, trackId: string) => void
  handleTimelinePlace: (itemId: string, trackId: string, startSeconds: number) => void
  handleTimelineDuplicate: (itemId: string) => void
  handleTimelineDelete: (itemId: string) => void
  handleTimelineInsertGapBefore: (itemId: string, gapSeconds: number) => void
  handleTimelineCloseGapBefore: (itemId: string) => void
  handleTimelineDurationChange: (itemId: string, durationSeconds: number) => void
  handleTimelineTrim: (itemId: string, edge: 'start' | 'end', amountSeconds: number) => void
  handleTimelineSplit: (itemId: string, splitOffsetSeconds: number) => void
  handleExportJson: () => void
  handleExportMarkdown: () => void
  handleExportStoryboardCsv: () => void
  handleBatchRefreshVisible: () => Promise<void>
  handleBatchRetryFailed: () => Promise<void>
  handleRefreshAssetJob: (assetJobId: string) => Promise<void>
  handleRetryAssetJob: (assetJobId: string) => Promise<void>
  handleRestoreSnapshot: (snapshotId: string) => void
  handleDeleteSnapshot: (snapshotId: string) => void
  getImageJob: (sourceId: string) => AssetJob | undefined
  getVideoJob: (sourceId: string) => AssetJob | undefined
}

export function DashboardPanels({
  state,
  workspace,
  panelRefs,
  assetKindFilter,
  assetStatusFilter,
  assetBusyIds,
  filteredAssetJobs,
  visibleFailedAssetJobs,
  visibleRefreshableAssetJobs,
  setAssetKindFilter,
  setAssetStatusFilter,
  handleIdeaChange,
  handleSettingChange,
  handleTimelineReorder,
  handleTimelineTrackChange,
  handleTimelinePlace,
  handleTimelineDuplicate,
  handleTimelineDelete,
  handleTimelineInsertGapBefore,
  handleTimelineCloseGapBefore,
  handleTimelineDurationChange,
  handleTimelineTrim,
  handleTimelineSplit,
  handleExportJson,
  handleExportMarkdown,
  handleExportStoryboardCsv,
  handleBatchRefreshVisible,
  handleBatchRetryFailed,
  handleRefreshAssetJob,
  handleRetryAssetJob,
  handleRestoreSnapshot,
  handleDeleteSnapshot,
  getImageJob,
  getVideoJob,
}: DashboardPanelsProps) {
  const ideaRef = panelRefs.idea
  const settingsRef = panelRefs.settings
  const scriptRef = panelRefs.script
  const entitiesRef = panelRefs.entities
  const storyboardRef = panelRefs.storyboard
  const timelineRef = panelRefs.timeline
  const assetsRef = panelRefs.assets
  const logsRef = panelRefs.logs

  const completedAssetCount = state.assetJobs.filter((job) => job.status === 'completed').length
  const queuedAssetCount = state.assetJobs.filter(
    (job) => job.status === 'queued' || job.status === 'processing',
  ).length
  const failedAssetCount = state.assetJobs.filter((job) => job.status === 'failed').length
  const entityCounts = {
    character: state.entities.filter((entity) => entity.category === 'Character').length,
    location: state.entities.filter((entity) => entity.category === 'Location').length,
    prop: state.entities.filter((entity) => entity.category === 'Prop').length,
  }
  const selectedProviderLabels = [
    getProviderById(state.settings.textProvider)?.label ?? state.settings.textProvider,
    getProviderById(state.settings.imageProvider)?.label ?? state.settings.imageProvider,
    getProviderById(state.settings.videoProvider)?.label ?? state.settings.videoProvider,
  ]
  const selectedVisualStyle =
    visualStyleOptions.find((option) => option.value === state.settings.visualStyle)?.label ??
    state.settings.visualStyle

  return (
    <main className="dashboard-grid">
      {/* eslint-disable-next-line react-hooks/refs */}
      <section ref={ideaRef} className="panel panel-idea">
        <div className="panel-heading">
          <div>
            <p className="panel-kicker">Director Brief</p>
            <h2>创意与基础设置</h2>
          </div>
          <span className="mono-pill">Zopia 式起稿台</span>
        </div>

        <div className="dashboard-overview-grid">
          <article className="overview-card overview-card-strong">
            <span>当前目标</span>
            <strong>{state.idea.trim() ? '已锁定故事方向' : '等待输入一句话创意'}</strong>
            <p>
              {state.idea.trim()
                ? '从一句话创意直接推导脚本、分镜、时间线和素材排队。'
                : '输入一个角色、世界观和结果，工作区会自动扩展成完整制作链路。'}
            </p>
          </article>
          <article className="overview-card">
            <span>输出规格</span>
            <strong>
              {state.settings.aspectRatio} / {state.settings.targetDuration} 秒
            </strong>
            <p>{selectedVisualStyle}</p>
          </article>
          <article className="overview-card">
            <span>制作进度</span>
            <strong>
              {state.storyboard.length} 镜头 / {state.timeline.length} 片段
            </strong>
            <p>{displayRunStatus(state.run.status)}</p>
          </article>
        </div>

        <label className="field">
          <span>创意描述</span>
          <textarea
            aria-label="创意描述"
            value={state.idea}
            onChange={(event) => handleIdeaChange(event.target.value)}
            rows={6}
            placeholder="描述你要制作的预告片、广告、短剧或营销视频概念。"
          />
        </label>

        <div className="field-grid">
          <label className="field">
            <span>画幅比例</span>
            <select
              value={state.settings.aspectRatio}
              onChange={(event) => handleSettingChange('aspectRatio', event.target.value)}
            >
              <option value="9:16">9:16 竖屏</option>
              <option value="16:9">16:9 横屏</option>
              <option value="1:1">1:1 方形</option>
            </select>
          </label>

          <label className="field">
            <span>视觉风格</span>
            <select
              value={state.settings.visualStyle}
              onChange={(event) => handleSettingChange('visualStyle', event.target.value)}
            >
              {visualStyleOptions.map((style) => (
                <option key={style.value} value={style.value}>
                  {style.label}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span>目标时长</span>
            <input
              type="number"
              min={15}
              max={90}
              value={state.settings.targetDuration}
              onChange={(event) =>
                handleSettingChange(
                  'targetDuration',
                  Number(event.target.value) || defaultSettings.targetDuration,
                )
              }
            />
          </label>
        </div>

        <p className="panel-intro">
          这块区域对应 Zopia 的一句话成片入口。先锁定创意、风格和输出规格，再让后面的脚本、
          分镜、时间线和素材队列自动接力。
        </p>
      </section>

      {/* eslint-disable-next-line react-hooks/refs */}
      <section ref={settingsRef} className="panel panel-providers">
        <div className="panel-heading">
          <div>
            <p className="panel-kicker">Director Stack</p>
            <h2>可插拔模型路由</h2>
          </div>
          <span className="mono-pill">本地优先 / 可切真模</span>
        </div>

        <div className="dashboard-provider-summary">
          <article className="overview-card overview-card-strong">
            <span>当前编排栈</span>
            <strong>{selectedProviderLabels.join(' / ')}</strong>
            <p>文本负责生成脚本，图片负责关键帧，视频负责镜头运动与出片。</p>
          </article>
        </div>

        <div className="provider-group">
          <div className="provider-group-head">
            <h3>{kindLabels.text}</h3>
            <span>先把故事结构跑通，再决定是否切到更强的在线模型。</span>
          </div>
          <div className="provider-list">{renderProviders(state, handleSettingChange, 'text')}</div>
        </div>

        <div className="provider-group">
          <div className="provider-group-head">
            <h3>{kindLabels.image}</h3>
            <span>关键帧先验证角色和镜头风格，再决定要不要提交真实生成。</span>
          </div>
          <div className="provider-list">{renderProviders(state, handleSettingChange, 'image')}</div>
        </div>

        <div className="provider-group">
          <div className="provider-group-head">
            <h3>{kindLabels.video}</h3>
            <span>视频层保留排队、重试和回刷逻辑，贴近完整生产环境。</span>
          </div>
          <div className="provider-list">{renderProviders(state, handleSettingChange, 'video')}</div>
        </div>
      </section>

      <section className="panel">
        <div className="panel-heading">
          <div>
            <p className="panel-kicker">Versioning</p>
            <h2>保存、恢复与导出</h2>
          </div>
          <span className="mono-pill">{workspace.history.length} 个本地版本</span>
        </div>

        <div className="workspace-note">
          当前工作区会自动保存到本地，保留最近 8 个快照；当本地 API 可用时，还会自动轮询排队中的素材任务。
        </div>

        <div className="dashboard-overview-grid">
          <article className="overview-card">
            <span>最近运行</span>
            <strong>{formatTime(state.run.completedAt)}</strong>
            <p>{state.run.summary || '还没有生成本次导演摘要。'}</p>
          </article>
          <article className="overview-card">
            <span>素材队列</span>
            <strong>
              {completedAssetCount} 完成 / {queuedAssetCount} 处理中
            </strong>
            <p>{failedAssetCount > 0 ? `${failedAssetCount} 条需要重试` : '当前没有失败任务'}</p>
          </article>
          <article className="overview-card">
            <span>导出格式</span>
            <strong>JSON / Markdown / CSV</strong>
            <p>对外同步、归档交接或导入其他剪辑工作流时直接使用。</p>
          </article>
        </div>

        <div className="button-grid">
          <button type="button" className="secondary-button" onClick={handleExportJson}>
            导出 JSON
          </button>
          <button type="button" className="secondary-button" onClick={handleExportMarkdown}>
            导出 Markdown
          </button>
          <button
            type="button"
            className="secondary-button"
            onClick={handleExportStoryboardCsv}
            disabled={state.storyboard.length === 0}
          >
            导出分镜 CSV
          </button>
        </div>
      </section>

      {/* eslint-disable-next-line react-hooks/refs */}
      <section ref={scriptRef} className="panel">
        <div className="panel-heading">
          <div>
            <p className="panel-kicker">Story Package</p>
            <h2>脚本包</h2>
          </div>
          <span className="mono-pill">
            {state.script ? `${state.script.beats.length} 个节拍` : '等待脚本'}
          </span>
        </div>

        {state.script ? (
          <div className="script-shell">
            <div className="script-summary-grid">
              <article className="overview-card overview-card-strong">
                <span>主标题</span>
                <strong>{state.script.title}</strong>
                <p>{state.script.tagline}</p>
              </article>
              <article className="overview-card">
                <span>剧情前提</span>
                <strong>{state.script.beats.length} 个关键节拍</strong>
                <p>{state.script.premise}</p>
              </article>
            </div>

            <div className="script-columns">
              <div className="script-column-card">
                <h3>剧情节拍</h3>
                <ol>
                  {state.script.beats.map((beat) => (
                    <li key={beat}>{beat}</li>
                  ))}
                </ol>
              </div>
              <div className="script-column-card">
                <h3>旁白台词</h3>
                <ul>
                  {state.script.voiceover.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        ) : (
          <div className="empty-panel">运行流程后，这里会生成脚本包。</div>
        )}
      </section>

      {/* eslint-disable-next-line react-hooks/refs */}
      <section ref={entitiesRef} className="panel">
        <div className="panel-heading">
          <div>
            <p className="panel-kicker">Cast Bible</p>
            <h2>角色与场景</h2>
          </div>
          <span className="mono-pill">{state.entities.length} 个实体</span>
        </div>

        {state.entities.length > 0 ? (
          <>
            <div className="workspace-pill-list">
              <span className="status-pill">{entityCounts.character} 角色</span>
              <span className="status-pill">{entityCounts.location} 场景</span>
              <span className="status-pill">{entityCounts.prop} 道具</span>
            </div>
            <div className="entity-grid">
              {state.entities.map((entity) => (
                <article key={entity.id} className="entity-card">
                  <div className="entity-card-top">
                    <strong>{entity.name}</strong>
                    <span>{displayEntityCategory(entity.category)}</span>
                  </div>
                  <p>{entity.summary}</p>
                  <ul>
                    <li>视觉锚点：{entity.visualAnchor}</li>
                    <li>标志造型：{entity.signatureLook}</li>
                  </ul>
                </article>
              ))}
            </div>
          </>
        ) : (
          <div className="empty-panel">角色、场景和道具会显示在这里。</div>
        )}
      </section>

      {/* eslint-disable-next-line react-hooks/refs */}
      <section ref={storyboardRef} className="panel panel-wide">
        <div className="panel-heading">
          <div>
            <p className="panel-kicker">Scene Planner</p>
            <h2>分镜表</h2>
          </div>
          <span className="mono-pill">
            {state.storyboard.length > 0 ? `${state.storyboard.length} 个镜头` : '等待分镜'}
          </span>
        </div>

        <p className="panel-intro">
          用表格确认镜头目标、机位、时长和关键帧提示词。它对应 Zopia 里从脚本直接落到镜头计划的中间层。
        </p>

        {state.storyboard.length > 0 ? (
          <div className="table-shell">
            <table>
              <thead>
                <tr>
                  <th>镜头</th>
                  <th>用途</th>
                  <th>机位</th>
                  <th>时长</th>
                  <th>提示词</th>
                  <th>状态</th>
                </tr>
              </thead>
              <tbody>
                {state.storyboard.map((shot) => {
                  const imageJob = getImageJob(shot.id)
                  const videoJob = getVideoJob(`timeline-${shot.id}`)

                  return (
                    <tr key={shot.id}>
                      <td>
                        <strong>{shot.title}</strong>
                        <p>{shot.location}</p>
                      </td>
                      <td>{shot.purpose}</td>
                      <td>{shot.camera}</td>
                      <td>{formatDuration(shot.durationSeconds)}</td>
                      <td>{shot.keyframePrompt}</td>
                      <td>
                        <div className="status-stack">
                          <span>图片：{displayGenericStatus(imageJob?.status ?? 'ready')}</span>
                          <span>
                            视频：{displayGenericStatus(videoJob?.status ?? shot.videoStatus)}
                          </span>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-panel">尚未生成分镜输出。</div>
        )}
      </section>

      {/* eslint-disable-next-line react-hooks/refs */}
      <section ref={timelineRef} className="panel panel-wide">
        <div className="panel-heading">
          <div>
            <p className="panel-kicker">Edit Desk</p>
            <h2>剪辑时间线</h2>
          </div>
          <span className="mono-pill">
            {state.timeline.length > 0 ? `${state.timeline.length} 个片段` : '等待时间线'}
          </span>
        </div>

        <p className="panel-intro">
          在这里拖拽轨道、调整时长、插空、裁切和切分，让镜头计划快速变成可执行的成片时间线。
        </p>

        {state.timeline.length > 0 ? (
          <TimelineEditor
            items={state.timeline}
            getVideoJob={getVideoJob}
            onReorder={handleTimelineReorder}
            onTrackChange={handleTimelineTrackChange}
            onPlace={handleTimelinePlace}
            onDuplicate={handleTimelineDuplicate}
            onDelete={handleTimelineDelete}
            onInsertGapBefore={handleTimelineInsertGapBefore}
            onCloseGapBefore={handleTimelineCloseGapBefore}
            onDurationChange={handleTimelineDurationChange}
            onTrim={handleTimelineTrim}
            onSplit={handleTimelineSplit}
          />
        ) : (
          <div className="empty-panel">尚未生成时间线输出。</div>
        )}
      </section>

      {/* eslint-disable-next-line react-hooks/refs */}
      <section ref={assetsRef} className="panel panel-wide">
        <div className="panel-heading">
          <div>
            <p className="panel-kicker">Asset Queue</p>
            <h2>素材任务</h2>
          </div>
          <span className="mono-pill">{state.assetJobs.length} 条追踪中</span>
        </div>

        {state.assetJobs.length > 0 ? (
          <>
            <div className="asset-summary-cards">
              <article className="overview-card overview-card-strong">
                <span>当前可见</span>
                <strong>{filteredAssetJobs.length} 条结果</strong>
                <p>先筛选，再批量回刷或重试。</p>
              </article>
              <article className="overview-card">
                <span>可刷新</span>
                <strong>{visibleRefreshableAssetJobs.length} 条</strong>
                <p>适合在外部模型出图后重新同步状态。</p>
              </article>
              <article className="overview-card">
                <span>失败任务</span>
                <strong>{visibleFailedAssetJobs.length} 条</strong>
                <p>{visibleFailedAssetJobs.length > 0 ? '可以一键批量重试。' : '当前无失败项。'}</p>
              </article>
            </div>

            <div className="asset-toolbar">
              <div className="asset-filters">
                <label className="field asset-filter">
                  <span>类型</span>
                  <select
                    aria-label="素材类型筛选"
                    value={assetKindFilter}
                    onChange={(event) =>
                      setAssetKindFilter(event.target.value as 'all' | 'image' | 'video')
                    }
                  >
                    <option value="all">全部</option>
                    <option value="image">图片</option>
                    <option value="video">视频</option>
                  </select>
                </label>
                <label className="field asset-filter">
                  <span>状态</span>
                  <select
                    aria-label="素材状态筛选"
                    value={assetStatusFilter}
                    onChange={(event) =>
                      setAssetStatusFilter(
                        event.target.value as
                          | 'all'
                          | 'queued'
                          | 'processing'
                          | 'completed'
                          | 'failed',
                      )
                    }
                  >
                    <option value="all">全部</option>
                    <option value="queued">排队中</option>
                    <option value="processing">处理中</option>
                    <option value="completed">已完成</option>
                    <option value="failed">失败</option>
                  </select>
                </label>
              </div>
              <div className="asset-batch-actions">
                <button
                  type="button"
                  className="ghost-button"
                  onClick={() => {
                    setAssetKindFilter('all')
                    setAssetStatusFilter('all')
                  }}
                >
                  清空筛选
                </button>
                <button
                  type="button"
                  className="ghost-button"
                  onClick={() => void handleBatchRefreshVisible()}
                  disabled={visibleRefreshableAssetJobs.length === 0}
                >
                  刷新当前结果
                </button>
                <button
                  type="button"
                  className="ghost-button"
                  onClick={() => void handleBatchRetryFailed()}
                  disabled={visibleFailedAssetJobs.length === 0}
                >
                  重试失败项
                </button>
              </div>
            </div>

            <div className="asset-summary">
              <span>{filteredAssetJobs.length} 条可见</span>
              <span>{visibleRefreshableAssetJobs.length} 条可刷新</span>
              <span>{visibleFailedAssetJobs.length} 条失败</span>
            </div>

            <div className="history-list">
              {filteredAssetJobs.map((job) => {
                const provider = getProviderById(job.providerId)

                return (
                  <article key={job.id} className="snapshot-card">
                    <div className="snapshot-head">
                      <div>
                        <strong>{job.sourceLabel}</strong>
                        <p>
                          {displayAssetKind(job.kind)} | {provider?.label ?? job.providerId} |{' '}
                          {displayAssetMode(job.mode)}
                        </p>
                      </div>
                      <span className="mono-pill">{displayGenericStatus(job.status)}</span>
                    </div>
                    <p className="snapshot-idea">{job.prompt}</p>
                    <div className="snapshot-actions">
                      <span className="asset-url">{job.outputUrl ?? '等待产出...'}</span>
                      {job.error ? <span className="asset-error">{job.error}</span> : null}
                    </div>
                    <div className="snapshot-actions">
                      <button
                        type="button"
                        className="ghost-button"
                        onClick={() => void handleRefreshAssetJob(job.id)}
                        disabled={assetBusyIds.includes(job.id)}
                      >
                        {assetBusyIds.includes(job.id) ? '刷新中...' : '刷新'}
                      </button>
                      <button
                        type="button"
                        className="ghost-button"
                        onClick={() => void handleRetryAssetJob(job.id)}
                        disabled={assetBusyIds.includes(job.id)}
                      >
                        {assetBusyIds.includes(job.id) ? '处理中...' : '重试'}
                      </button>
                      {job.externalUrl ? (
                        <a
                          className="ghost-button link-button"
                          href={job.externalUrl}
                          target="_blank"
                          rel="noreferrer"
                        >
                          打开远端
                        </a>
                      ) : null}
                    </div>
                  </article>
                )
              })}
            </div>
          </>
        ) : (
          <div className="empty-panel">第一次运行后，这里会出现素材任务。</div>
        )}
      </section>

      {/* eslint-disable-next-line react-hooks/refs */}
      <section ref={logsRef} className="panel panel-wide">
        <div className="panel-heading">
          <div>
            <p className="panel-kicker">Run Trace</p>
            <h2>运行日志</h2>
          </div>
          <span className="mono-pill">{state.logs.length} 条</span>
        </div>

        {state.logs.length > 0 ? (
          <div className="log-list">
            {state.logs.map((log) => (
              <article key={log.id} className="log-row">
                <div className="log-row-top">
                  <strong>{displayAgentName(log.agent)}</strong>
                  <span>{log.tool}</span>
                  <span className={`log-status log-status-${log.status}`}>
                    {displayLogStatus(log.status)}
                  </span>
                </div>
                <p>{log.message}</p>
              </article>
            ))}
          </div>
        ) : (
          <div className="empty-panel">
            这里会显示各个流程节点调用了哪些工具，以及执行结果。
          </div>
        )}
      </section>

      <section className="panel panel-wide">
        <div className="panel-heading">
          <div>
            <p className="panel-kicker">Version Shelf</p>
            <h2>快照历史</h2>
          </div>
          <span className="mono-pill">已保存 {workspace.history.length} 条</span>
        </div>

        {workspace.history.length > 0 ? (
          <div className="history-list">
            {workspace.history.map((snapshot: ProjectSnapshot) => (
              <article key={snapshot.snapshotId} className="snapshot-card">
                <div className="snapshot-head">
                  <div>
                    <strong>{snapshot.snapshotName}</strong>
                    <p>
                      保存于 {formatTime(snapshot.savedAt)} | {snapshot.storyboard.length} 个镜头
                      {' | '}
                      {displaySnapshotSource(snapshot.source)}
                    </p>
                  </div>
                  <span className={renderStatusTone(snapshot.run.status)}>
                    {displayRunStatus(snapshot.run.status)}
                  </span>
                </div>
                <p className="snapshot-idea">{snapshot.idea}</p>
                <div className="snapshot-actions">
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={() => handleRestoreSnapshot(snapshot.snapshotId)}
                  >
                    载入快照
                  </button>
                  <button
                    type="button"
                    className="ghost-button"
                    onClick={() => handleDeleteSnapshot(snapshot.snapshotId)}
                  >
                    删除
                  </button>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="empty-panel">还没有快照。运行一次流程，或手动保存当前工作区。</div>
        )}
      </section>
    </main>
  )
}
