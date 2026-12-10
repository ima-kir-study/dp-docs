import type { Finding } from '../api/types'

export interface Segment {
  text: string
  finding?: Finding
}

function hasRange(finding: Finding, length: number): finding is Finding & { start: number; end: number } {
  return (
    typeof finding.start === 'number' &&
    typeof finding.end === 'number' &&
    finding.start >= 0 &&
    finding.end > finding.start &&
    finding.end <= length
  )
}

export function canHighlight(text: string, findings: Finding[]): boolean {
  return findings.some((finding) => hasRange(finding, text.length))
}

export function buildSegments(text: string, findings: Finding[]): Segment[] {
  const ranged = findings
    .filter((finding) => hasRange(finding, text.length))
    .sort((a, b) => a.start! - b.start! || b.end! - a.end!)

  const segments: Segment[] = []
  let cursor = 0

  for (const finding of ranged) {
    const start = finding.start!
    const end = finding.end!
    if (start < cursor) continue
    if (start > cursor) segments.push({ text: text.slice(cursor, start) })
    segments.push({ text: text.slice(start, end), finding })
    cursor = end
  }

  if (cursor < text.length) segments.push({ text: text.slice(cursor) })
  return segments
}
