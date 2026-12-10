import type { AnalyzeResponse, Finding } from '../api/types'

const text = [
  'Контактное лицо: Иванов Иван Иванович',
  'Email: ivanov@example.com',
  'password=DemoSecret_123',
  'Копия: ivanov@example.com',
].join('\n')

function at(value: string, from = 0) {
  const start = text.indexOf(value, from)
  return { start, end: start + value.length }
}

const secondEmail = text.indexOf('ivanov@example.com') + 1

export const findings: Finding[] = [
  { id: 'finding_001', category: 'person', value: 'Иванов Иван Иванович', label: '[PERSON]', context: 'Контактное лицо: …', location: 'Абзац 1', ...at('Иванов Иван Иванович') },
  { id: 'finding_002', category: 'email', value: 'ivanov@example.com', label: '[EMAIL]', context: 'Email: …', location: 'Абзац 2', ...at('ivanov@example.com') },
  { id: 'finding_003', category: 'password', value: 'DemoSecret_123', label: '[SECRET]', context: 'password=…', location: 'Абзац 3', ...at('DemoSecret_123') },
  { id: 'finding_004', category: 'email', value: 'ivanov@example.com', label: '[EMAIL]', context: 'Копия: …', location: 'Абзац 4', ...at('ivanov@example.com', secondEmail) },
]

export const analysis: AnalyzeResponse = {
  document_id: 'doc-1',
  filename: 'contract.txt',
  expires_at: null,
  warnings: [],
  text,
  findings,
}
