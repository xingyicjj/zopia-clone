import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, test, vi } from 'vitest'
import App from './App'

describe('App', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  test('runs the workflow and creates a restorable snapshot', async () => {
    const user = userEvent.setup()
    render(<App />)

    const ideaField = screen.getByLabelText('创意描述')
    const originalIdea = '暴雨夜悬疑预告片'

    await user.clear(ideaField)
    await user.type(ideaField, originalIdea)
    await user.click(screen.getByRole('button', { name: '运行流程' }))

    expect(await screen.findByRole('heading', { name: '分镜表' })).toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: '流程编排画布' })).toBeInTheDocument()
    expect(await screen.findByText('Asset Queue')).toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: '素材任务' })).toBeInTheDocument()
    expect((await screen.findAllByText(/图片：已完成/)).length).toBeGreaterThan(0)

    await user.selectOptions(screen.getByLabelText('素材类型筛选'), 'video')
    expect(await screen.findByText('5 条可见')).toBeInTheDocument()

    await user.selectOptions(screen.getByLabelText('素材状态筛选'), 'completed')
    expect(await screen.findByText('0 条失败')).toBeInTheDocument()

    const loadSnapshotButton = await screen.findByRole('button', {
      name: '载入快照',
    })

    await user.clear(ideaField)
    await user.type(ideaField, '临时覆盖内容')
    await user.click(loadSnapshotButton)

    expect(screen.getByLabelText('创意描述')).toHaveValue(originalIdea)
  }, 10000)

  test('shows route browser controls and server session state', async () => {
    render(<App />)

    expect(await screen.findByText('服务端会话')).toBeInTheDocument()
    expect(await screen.findByText(/待开始|离线|同步中/)).toBeInTheDocument()
    expect(await screen.findByLabelText('最近基座')).toBeInTheDocument()
    expect(await screen.findByLabelText('最近章节')).toBeInTheDocument()
    expect(await screen.findByLabelText('最近会话')).toBeInTheDocument()
  })

  test('syncs canvas selection to the related panel', async () => {
    const scrollSpy = vi.spyOn(HTMLElement.prototype, 'scrollIntoView')

    render(<App />)

    const scriptNode = screen
      .getAllByText('Script')
      .find((element) => element.closest('.react-flow__node'))
      ?.closest('.react-flow__node')

    expect(scriptNode).not.toBeNull()

    fireEvent.click(scriptNode as HTMLElement)

    expect(await screen.findByRole('button', { name: 'Open Script' })).toBeInTheDocument()
    expect(scrollSpy).toHaveBeenLastCalledWith({
      behavior: 'smooth',
      block: 'start',
    })

    scrollSpy.mockRestore()
  })

  test('edits timeline duration and track after a run', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: '运行流程' }))

    const durationButton = await screen.findByRole('button', {
      name: '增加1. 暴雨开场时长',
    })
    await user.click(durationButton)

    expect(await screen.findByText(/总时长 47秒/)).toBeInTheDocument()

    await user.selectOptions(screen.getByLabelText('切换1. 暴雨开场轨道'), 'broll')
    expect(screen.getByDisplayValue('辅轨')).toBeInTheDocument()
    expect(await screen.findByText(/总时长 47秒/)).toBeInTheDocument()
  }, 10000)

  test('splits and trims the timeline around the playhead', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: '运行流程' }))

    fireEvent.change(await screen.findByLabelText('播放头', {}, { timeout: 5000 }), {
      target: { value: '3' },
    })

    await user.click(
      await screen.findByRole('button', { name: '在播放头切分1. 暴雨开场' }),
    )

    expect((await screen.findAllByText('6 个片段')).length).toBeGreaterThan(0)
    expect(
      await screen.findByRole('button', { name: '头裁1. 暴雨开场（续）1秒' }),
    ).toBeInTheDocument()

    await user.click(
      await screen.findByRole('button', { name: '头裁1. 暴雨开场（续）1秒' }),
    )

    expect(await screen.findByText(/总时长 45秒/)).toBeInTheDocument()
    expect(await screen.findByText('源偏移 4秒')).toBeInTheDocument()
  }, 10000)

  test('drags a trim handle to resize a clip', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: '运行流程' }))

    const trimHandle = await screen.findByRole('button', {
      name: '拖拽裁切1. 暴雨开场终点',
    })

    fireEvent.mouseDown(trimHandle, { clientX: 280 })
    fireEvent.mouseMove(window, { clientX: 224 })
    fireEvent.mouseUp(window)

    expect(await screen.findByText(/总时长 45秒/)).toBeInTheDocument()
  }, 10000)

  test('places a clip at the playhead', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: '运行流程' }))

    fireEvent.change(await screen.findByLabelText('播放头', {}, { timeout: 5000 }), {
      target: { value: '12' },
    })
    await user.click(
      await screen.findByRole('button', {
        name: '移动1. 暴雨开场到播放头',
      }),
    )

    const updatedClipBlock = (
      await screen.findByRole('button', {
        name: '拖拽裁切1. 暴雨开场终点',
      })
    ).closest('.timeline-block')

    expect(updatedClipBlock).not.toBeNull()
    expect(Number.parseInt((updatedClipBlock as HTMLElement).style.left, 10)).toBeGreaterThanOrEqual(
      336,
    )
  }, 10000)

  test('duplicates and deletes a timeline clip', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: '运行流程' }))
    expect((await screen.findAllByText('5 个片段')).length).toBeGreaterThan(0)
    await user.click(
      await screen.findByRole('button', {
        name: '复制1. 暴雨开场',
      }, { timeout: 10000 }),
    )

    expect(await screen.findByText('1. 暴雨开场（复制）')).toBeInTheDocument()
    expect((await screen.findAllByText('6 个片段')).length).toBeGreaterThan(0)

    await user.click(
      await screen.findByRole('button', {
        name: '删除1. 暴雨开场（复制）',
      }),
    )

    expect(screen.queryByText('1. 暴雨开场（复制）')).not.toBeInTheDocument()
    expect((await screen.findAllByText('5 个片段')).length).toBeGreaterThan(0)
  }, 10000)

  test('inserts and closes a timeline gap before a clip', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: '运行流程' }))

    const insertGapButton = await screen.findByRole('button', {
      name: '前插2. 证据落地2秒空白',
    })
    const initialBlock = insertGapButton.closest('.timeline-block')

    expect(initialBlock).not.toBeNull()
    expect((initialBlock as HTMLElement).style.left).toBe('168px')

    await user.click(insertGapButton)

    expect(await screen.findByText(/总时长 47秒/)).toBeInTheDocument()

    const movedBlock = (
      await screen.findByRole('button', {
        name: '前插2. 证据落地2秒空白',
      })
    ).closest('.timeline-block')

    expect(movedBlock).not.toBeNull()
    expect((movedBlock as HTMLElement).style.left).toBe('224px')

    await user.click(
      await screen.findByRole('button', {
        name: '收紧2. 证据落地前空白',
      }),
    )

    expect(await screen.findByText(/总时长 45秒/)).toBeInTheDocument()

    const compactedBlock = (
      await screen.findByRole('button', {
        name: '前插2. 证据落地2秒空白',
      })
    ).closest('.timeline-block')

    expect(compactedBlock).not.toBeNull()
    expect((compactedBlock as HTMLElement).style.left).toBe('168px')
  }, 10000)

  test('applies orchestration dsl changes back to the canvas', async () => {
    const user = userEvent.setup()
    render(<App />)

    const dslField = screen.getByLabelText('Workflow DSL')
    const sourceDsl = JSON.parse((dslField as HTMLTextAreaElement).value) as {
      nodes: Array<{
        id: string
        kind: 'stage' | 'custom'
        title: string
        category: string
        detail: string
        position: { x: number; y: number }
        stageId?: string
      }>
      edges: Array<{ id: string; source: string; target: string }>
    }

    sourceDsl.nodes.push({
      id: 'custom-review',
      kind: 'custom',
      title: '人工复核',
      category: '检查',
      detail: '确认时间线和素材状态',
      position: { x: 420, y: 360 },
    })
    sourceDsl.edges.push({
      id: 'node-assets-custom-review',
      source: 'node-assets',
      target: 'custom-review',
    })

    fireEvent.change(dslField, {
      target: {
        value: JSON.stringify(sourceDsl, null, 2),
      },
    })
    await user.click(screen.getByRole('button', { name: 'Apply DSL' }))

    expect(await screen.findByText('人工复核')).toBeInTheDocument()
  })

  test('adds and removes a linked custom node from the canvas inspector', async () => {
    const user = userEvent.setup()
    render(<App />)

    const scriptNode = (await screen.findAllByText('Script'))
      .find((element) => element.closest('.react-flow__node'))
      ?.closest('.react-flow__node')

    expect(scriptNode).not.toBeNull()

    fireEvent.click(scriptNode as HTMLElement)
    await user.click(screen.getByRole('button', { name: 'Add Node After Selected' }))

    expect(await screen.findByDisplayValue('Manual Review 1')).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('Canvas Node Title'), {
      target: {
        value: '人工复核',
      },
    })

    expect(await screen.findByDisplayValue('人工复核')).toBeInTheDocument()

    const dslField = screen.getByLabelText('Workflow DSL') as HTMLTextAreaElement
    expect(dslField.value).toContain('"source": "node-script"')
    expect(dslField.value).toContain('"title": "人工复核"')

    await user.click(screen.getByRole('button', { name: 'Delete Node' }))

    expect(screen.queryByDisplayValue('人工复核')).not.toBeInTheDocument()
    expect((screen.getByLabelText('Workflow DSL') as HTMLTextAreaElement).value).not.toContain(
      '"title": "人工复核"',
    )
  })
})
