import { describe, expect, it } from 'vitest'
import type { Finding } from '../api/types'
import { buildSegments, canHighlight } from './highlight'

function finding(id: string, start?: number, end?: number): Finding {
  return { id, category: 'email', value: '', label: '[EMAIL]', context: '', location: '', start, end }
}

describe('buildSegments', () => {
  it('splits text around findings in order', () => {
    const text = 'a: x@y.ru, b: z@w.ru'
    const segments = buildSegments(text, [finding('2', 14, 20), finding('1', 3, 9)])
    expect(segments.map((s) => [s.text, s.finding?.id])).toEqual([
      ['a: ', undefined],
      ['x@y.ru', '1'],
      [', b: ', undefined],
      ['z@w.ru', '2'],
    ])
  })

  it('skips overlapping and invalid ranges', () => {
    const text = 'abcdefgh'
    const segments = buildSegments(text, [finding('1', 0, 4), finding('2', 2, 6), finding('3', 6, 99), finding('4')])
    expect(segments.map((s) => [s.text, s.finding?.id])).toEqual([
      ['abcd', '1'],
      ['efgh', undefined],
    ])
  })

  it('returns whole text when there are no findings', () => {
    expect(buildSegments('hello', [])).toEqual([{ text: 'hello' }])
  })
})

describe('canHighlight', () => {
  it('requires at least one valid range', () => {
    expect(canHighlight('hello', [finding('1')])).toBe(false)
    expect(canHighlight('hello', [finding('1', 0, 2)])).toBe(true)
  })
})
