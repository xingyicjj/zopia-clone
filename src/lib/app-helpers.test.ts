import { describe, expect, test } from 'vitest'
import {
  createRunningSteps,
  displayGenericStatus,
  displayRunStatus,
  formatDuration,
  formatTime,
} from './app-helpers'

describe('app-helpers labels', () => {
  test('formats duration with seconds suffix', () => {
    expect(formatDuration(10)).toBe('\u0031\u0030\u79d2')
    expect(formatDuration(10.5)).toBe('\u0031\u0030\u002e\u0035\u79d2')
  })

  test('maps run status to zh-cn labels', () => {
    expect(displayRunStatus('idle')).toBe('\u672a\u5f00\u59cb')
    expect(displayRunStatus('running')).toBe('\u8fd0\u884c\u4e2d')
    expect(displayRunStatus('succeeded')).toBe('\u5df2\u5b8c\u6210')
    expect(displayRunStatus('failed')).toBe('\u5931\u8d25')
  })

  test('maps generic statuses to zh-cn labels', () => {
    expect(displayGenericStatus('ready')).toBe('\u5c31\u7eea')
    expect(displayGenericStatus('queued')).toBe('\u6392\u961f\u4e2d')
    expect(displayGenericStatus('processing')).toBe('\u5904\u7406\u4e2d')
    expect(displayGenericStatus('completed')).toBe('\u5df2\u5b8c\u6210')
    expect(displayGenericStatus('failed')).toBe('\u5931\u8d25')
  })

  test('creates five ordered running steps', () => {
    const steps = createRunningSteps()
    expect(steps.map((step) => step.id)).toEqual([
      'settings',
      'script',
      'entities',
      'storyboard',
      'timeline',
    ])
    expect(steps.every((step) => step.status === 'running' || step.status === 'pending')).toBe(true)
  })

  test('formats empty timestamp as not-run-yet', () => {
    expect(formatTime()).toBe('\u5c1a\u672a\u8fd0\u884c')
  })
})
