import { describe, expect, test } from 'vitest'
import type { ScriptData } from '../src/types'
import { coerceScriptData, extractJsonObject } from './remote-script'

const fallback: ScriptData = {
  title: 'Fallback',
  tagline: 'Fallback tagline',
  premise: 'Fallback premise',
  beats: ['a', 'b', 'c', 'd', 'e'],
  voiceover: ['x', 'y', 'z'],
}

describe('remote-script helpers', () => {
  test('extractJsonObject parses fenced JSON payloads', () => {
    const parsed = extractJsonObject(
      '```json\n{"title":"T","tagline":"Tag","premise":"P","beats":["1","2","3","4","5"],"voiceover":["a","b","c"]}\n```',
    )

    expect(parsed.title).toBe('T')
    expect(parsed.beats).toHaveLength(5)
  })

  test('coerceScriptData falls back when arrays are malformed', () => {
    const script = coerceScriptData(
      {
        title: 'Remote',
        beats: ['1'],
        voiceover: [],
      },
      fallback,
    )

    expect(script.title).toBe('Remote')
    expect(script.beats).toEqual(fallback.beats)
    expect(script.voiceover).toEqual(fallback.voiceover)
  })
})
