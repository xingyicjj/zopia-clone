import {
  displayAgentName,
  displayAssetKind,
  displayAssetMode,
  displayGenericStatus,
  displayLogStatus,
  displayRunStatus,
  formatTime,
  renderStatusTone,
} from '../lib/app-helpers'
import {
  buildCurrentWorkspaceSubject,
  buildProjectSnapshotSubject,
  buildSubjectComparison,
} from '../lib/workspace-diff'
import type { AppState, ProjectSnapshot, SessionRunRecord } from '../types'

function mapStepStatus(status: ProjectSnapshot['run']['steps'][number]['status']) {
  if (status === 'completed') {
    return 'succeeded'
  }

  if (status === 'running') {
    return 'running'
  }

  if (status === 'failed') {
    return 'failed'
  }

  return 'idle'
}

function formatSeconds(seconds: number) {
  return `${seconds}s`
}

export function SessionRunHistoryPanel({
  sessionTitle,
  sessionRuns,
  sessionRunsReady,
  selectedSessionRunId,
  sessionRunDetail,
  sessionRunDetailReady,
  compareSessionRunId,
  compareSessionRunDetail,
  compareSessionRunDetailReady,
  currentState,
  onSelectSessionRun,
  onCompareSessionRun,
  onRestoreSnapshot,
}: {
  sessionTitle?: string
  sessionRuns: SessionRunRecord[]
  sessionRunsReady: boolean
  selectedSessionRunId?: string | null
  sessionRunDetail?: ProjectSnapshot | null
  sessionRunDetailReady: boolean
  compareSessionRunId?: string | null
  compareSessionRunDetail?: ProjectSnapshot | null
  compareSessionRunDetailReady: boolean
  currentState: AppState
  onSelectSessionRun: (snapshotId: string) => void
  onCompareSessionRun: (snapshotId: string | null) => void
  onRestoreSnapshot: (snapshotId: string) => void
}) {
  const selectedRun =
    sessionRuns.find((run) => run.snapshotId === selectedSessionRunId) ?? sessionRuns[0] ?? null
  const compareRun = sessionRuns.find((run) => run.snapshotId === compareSessionRunId) ?? null
  const comparison =
    sessionRunDetail && compareSessionRunDetail
      ? buildSubjectComparison(
          buildProjectSnapshotSubject(sessionRunDetail),
          buildProjectSnapshotSubject(compareSessionRunDetail),
        )
      : sessionRunDetail
        ? buildSubjectComparison(
            buildProjectSnapshotSubject(sessionRunDetail),
            buildCurrentWorkspaceSubject(currentState),
          )
        : null

  if (sessionRuns.length === 0) {
    return (
      <section className="panel panel-wide session-runs-panel">
        <div className="panel-heading">
          <div>
            <p className="panel-kicker">Session History</p>
            <h2>{sessionTitle ? `${sessionTitle} 运行历史` : '会话运行历史'}</h2>
          </div>
          <span className="mono-pill">已记录 0 次</span>
        </div>
        <div className="empty-panel">
          {sessionRunsReady
            ? '当前会话还没有已同步的运行历史。先运行一次流程，系统会把 run 快照持久化到会话历史。'
            : '正在同步当前会话的运行历史…'}
        </div>
      </section>
    )
  }

  return (
    <section className="panel panel-wide session-runs-panel">
      <div className="panel-heading">
        <div>
          <p className="panel-kicker">Session History</p>
          <h2>{sessionTitle ? `${sessionTitle} 运行历史` : '会话运行历史'}</h2>
        </div>
        <span className="mono-pill">已记录 {sessionRuns.length} 次</span>
      </div>

      <p className="panel-intro">
        在这个版本轨道里切换历史运行、比对差异，并快速回看脚本、分镜、时间线和素材快照。
      </p>

      <div className="session-run-shell">
        <div className="session-run-list-shell">
          <div className="session-run-list-head">
            <div>
              <strong>版本浏览器</strong>
              <p>按运行结果、时间和产物规模快速定位最佳版本。</p>
            </div>
          </div>
          <div className="session-run-list">
            {sessionRuns.map((run) => (
              <button
                key={run.snapshotId}
                type="button"
                className={`session-run-item ${
                  run.snapshotId === selectedRun?.snapshotId ? 'session-run-item-active' : ''
                }`}
                onClick={() => onSelectSessionRun(run.snapshotId)}
              >
                <div className="snapshot-head">
                  <div>
                    <strong>{run.snapshotName}</strong>
                    <p>{formatTime(run.savedAt)}</p>
                  </div>
                  <span className={renderStatusTone(run.status)}>
                    {displayRunStatus(run.status)}
                  </span>
                </div>
                <p className="snapshot-idea">{run.idea}</p>
                <div className="workspace-pill-list">
                  <span className="status-pill">{run.storyboardCount} 个镜头</span>
                  <span className="status-pill">{run.assetJobCount} 条素材任务</span>
                  <span className="status-pill">{run.logCount} 条日志</span>
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="session-run-detail">
          {sessionRunDetailReady ? (
            sessionRunDetail ? (
              <>
                <div className="session-run-hero">
                  <div>
                    <p className="panel-kicker">Selected Version</p>
                    <strong>{sessionRunDetail.snapshotName}</strong>
                    <p className="snapshot-idea">
                      保存于 {formatTime(sessionRunDetail.savedAt)} |{' '}
                      {sessionRunDetail.storyboard.length} 个镜头 |{' '}
                      {sessionRunDetail.assetJobs.length} 条素材任务
                    </p>
                  </div>
                  <span className={renderStatusTone(sessionRunDetail.run.status)}>
                    {displayRunStatus(sessionRunDetail.run.status)}
                  </span>
                </div>

                <div className="session-run-stats session-run-stats-grid">
                  <article className="overview-card overview-card-strong">
                    <span>创意摘要</span>
                    <strong>{sessionRunDetail.script?.title ?? '未生成脚本标题'}</strong>
                    <p>{sessionRunDetail.idea}</p>
                  </article>
                  <article className="overview-card">
                    <span>导演总结</span>
                    <strong>{sessionRunDetail.run.summary}</strong>
                    <p>这次版本的主状态是 {displayRunStatus(sessionRunDetail.run.status)}。</p>
                  </article>
                  <article className="overview-card">
                    <span>生产规模</span>
                    <strong>{sessionRunDetail.timeline.length} 个时间线片段</strong>
                    <p>{sessionRunDetail.entities.length} 个角色 / 场景 / 道具实体</p>
                  </article>
                </div>

                <div className="session-run-compare-toolbar">
                  <label className="field">
                    <span>对比运行</span>
                    <select
                      aria-label="对比运行"
                      value={compareSessionRunId ?? ''}
                      onChange={(event) => onCompareSessionRun(event.target.value || null)}
                    >
                      <option value="">当前工作区</option>
                      {sessionRuns
                        .filter((run) => run.snapshotId !== selectedRun?.snapshotId)
                        .map((run) => (
                          <option key={run.snapshotId} value={run.snapshotId}>
                            {run.snapshotName}
                          </option>
                        ))}
                    </select>
                  </label>
                </div>

                {compareSessionRunId && !compareSessionRunDetailReady ? (
                  <div className="empty-panel">
                    正在同步对比运行「{compareRun?.snapshotName ?? compareSessionRunId}」的详情…
                  </div>
                ) : null}

                {comparison ? (
                  <div className="session-run-section">
                    <div className="snapshot-head">
                      <div>
                        <h3>{compareSessionRunDetail ? '运行版本对比' : '与当前工作区对比'}</h3>
                        <p>
                          左侧：{sessionRunDetail.snapshotName} | 右侧：
                          {compareSessionRunDetail
                            ? compareSessionRunDetail.snapshotName
                            : '当前工作区'}
                          {' | '}已检测 {comparison.changedCount} 项变化
                        </p>
                      </div>
                      <span className={comparison.hasChanges ? 'mono-pill' : 'status-pill'}>
                        {comparison.hasChanges ? '存在差异' : '完全一致'}
                      </span>
                    </div>
                    <div className="session-run-artifact-grid session-run-compare-cards">
                      {comparison.entries.map((entry) => (
                        <article
                          key={entry.label}
                          className={`snapshot-card ${
                            entry.changed ? 'session-run-diff-card' : ''
                          }`}
                        >
                          <div className="snapshot-head">
                            <strong>{entry.label}</strong>
                            <span
                              className={
                                entry.changed ? 'status-pill status-pill-running' : 'status-pill'
                              }
                            >
                              {entry.changed ? '已变化' : '一致'}
                            </span>
                          </div>
                          <div className="session-run-compare-grid">
                            <div>
                              <span className="session-run-compare-label">
                                {sessionRunDetail.snapshotName}
                              </span>
                              <p className="snapshot-idea">{entry.leftValue}</p>
                            </div>
                            <div>
                              <span className="session-run-compare-label">
                                {compareSessionRunDetail
                                  ? compareSessionRunDetail.snapshotName
                                  : '当前工作区'}
                              </span>
                              <p className="snapshot-idea">{entry.rightValue}</p>
                            </div>
                          </div>
                        </article>
                      ))}
                    </div>
                  </div>
                ) : null}

                <div className="session-run-detail-grid">
                  <div className="session-run-section">
                    <h3>执行步骤</h3>
                    {sessionRunDetail.run.steps.length > 0 ? (
                      <div className="log-list">
                        {sessionRunDetail.run.steps.map((step) => (
                          <article key={step.id} className="log-row">
                            <div className="log-row-top">
                              <strong>{step.label}</strong>
                              <span>{displayAgentName(step.actor)}</span>
                              <span className={renderStatusTone(mapStepStatus(step.status))}>
                                {displayRunStatus(mapStepStatus(step.status))}
                              </span>
                            </div>
                            <p>{step.detail}</p>
                          </article>
                        ))}
                      </div>
                    ) : (
                      <div className="empty-panel">这次运行没有额外步骤详情。</div>
                    )}
                  </div>

                  <div className="session-run-section">
                    <h3>执行日志</h3>
                    {sessionRunDetail.logs.length > 0 ? (
                      <div className="log-list">
                        {sessionRunDetail.logs.map((log) => (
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
                      <div className="empty-panel">这次运行没有保留日志。</div>
                    )}
                  </div>
                </div>

                <div className="session-run-section">
                  <h3>分镜回放</h3>
                  {sessionRunDetail.storyboard.length > 0 ? (
                    <div className="session-run-artifact-grid">
                      {sessionRunDetail.storyboard.map((shot) => (
                        <article key={shot.id} className="snapshot-card">
                          <div className="snapshot-head">
                            <div>
                              <strong>{shot.title}</strong>
                              <p>
                                {shot.location} | {shot.camera}
                              </p>
                            </div>
                            <span className="mono-pill">{formatSeconds(shot.durationSeconds)}</span>
                          </div>
                          <p className="snapshot-idea">{shot.purpose}</p>
                          <p className="snapshot-idea">{shot.keyframePrompt}</p>
                        </article>
                      ))}
                    </div>
                  ) : (
                    <div className="empty-panel">这次运行没有分镜产物。</div>
                  )}
                </div>

                <div className="session-run-section">
                  <h3>时间线回放</h3>
                  {sessionRunDetail.timeline.length > 0 ? (
                    <div className="session-run-artifact-grid">
                      {sessionRunDetail.timeline.map((item) => (
                        <article key={item.id} className="snapshot-card">
                          <div className="snapshot-head">
                            <div>
                              <strong>{item.label}</strong>
                              <p>轨道：{item.trackId}</p>
                            </div>
                            <span className="mono-pill">
                              {formatSeconds(item.startSeconds)} -{' '}
                              {formatSeconds(item.startSeconds + item.durationSeconds)}
                            </span>
                          </div>
                          <div className="session-run-artifact-meta">
                            <span>时长：{formatSeconds(item.durationSeconds)}</span>
                            <span>状态：{displayGenericStatus(item.assetStatus)}</span>
                          </div>
                          <p className="snapshot-idea">{item.assetPrompt}</p>
                        </article>
                      ))}
                    </div>
                  ) : (
                    <div className="empty-panel">这次运行没有时间线产物。</div>
                  )}
                </div>

                <div className="session-run-section">
                  <h3>素材任务快照</h3>
                  {sessionRunDetail.assetJobs.length > 0 ? (
                    <div className="session-run-artifact-grid">
                      {sessionRunDetail.assetJobs.map((job) => (
                        <article key={job.id} className="snapshot-card">
                          <div className="snapshot-head">
                            <div>
                              <strong>{job.sourceLabel}</strong>
                              <p>
                                {displayAssetKind(job.kind)} | {displayAssetMode(job.mode)}
                              </p>
                            </div>
                            <span className="mono-pill">{displayGenericStatus(job.status)}</span>
                          </div>
                          <div className="session-run-artifact-meta">
                            <span>Provider：{job.providerId}</span>
                            <span>输出：{job.outputUrl ?? '待生成'}</span>
                          </div>
                          <p className="snapshot-idea">{job.prompt}</p>
                        </article>
                      ))}
                    </div>
                  ) : (
                    <div className="empty-panel">这次运行没有素材任务快照。</div>
                  )}
                </div>

                <div className="snapshot-actions">
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={() => onRestoreSnapshot(sessionRunDetail.snapshotId)}
                  >
                    载入这次快照
                  </button>
                </div>
              </>
            ) : (
              <div className="empty-panel">
                当前已选运行的详细快照不可用，可能尚未同步到本地工作区。
              </div>
            )
          ) : (
            <div className="empty-panel">
              正在同步{selectedRun ? `「${selectedRun.snapshotName}」` : '当前运行'}的执行详情…
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
