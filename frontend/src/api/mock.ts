import { ApiError, EXPIRED_ERROR } from './errors'
import type { AnalyzeResponse, Api, Category, Finding, MaskResponse } from './types'

const sampleText = [
  'Договор оказания услуг № 17/26',
  'Контактное лицо: Иванов Иван Иванович',
  'Email: ivanov@example.com',
  'Телефон: +7 (999) 123-45-67',
  'Резервный телефон: 8 912 000-11-22',
  'Код договора: 4815-1623-0042',
  'Доступ к стенду: password=DemoSecret_123',
  'token=tk_test_9f8e7d6c',
  'api_key=ak_demo_42xyz',
  'Закрытый проект: Север-42',
  'Копию отправить на ivanov@example.com и petrova@example.org',
  'ФИО: Петрова Анна Сергеевна',
  'Проект Север-42 стартует в январе.',
].join('\n')

const rules: { category: Category; label: string; values: string[] }[] = [
  { category: 'email', label: '[EMAIL]', values: ['ivanov@example.com', 'petrova@example.org'] },
  { category: 'phone', label: '[PHONE]', values: ['+7 (999) 123-45-67', '8 912 000-11-22'] },
  { category: 'person', label: '[PERSON]', values: ['Иванов Иван Иванович', 'Петрова Анна Сергеевна'] },
  { category: 'password', label: '[SECRET]', values: ['DemoSecret_123'] },
  { category: 'token', label: '[SECRET]', values: ['tk_test_9f8e7d6c', 'ak_demo_42xyz'] },
]

interface StoredDocument {
  analysis: AnalyzeResponse
  result: MaskResponse | null
  selected: Set<string>
}

const documents = new Map<string, StoredDocument>()

function wait(ms: number, signal?: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, ms)
    signal?.addEventListener('abort', () => {
      clearTimeout(timer)
      reject(new DOMException('Aborted', 'AbortError'))
    })
  })
}

function findAll(text: string, value: string): number[] {
  const positions: number[] = []
  let index = text.indexOf(value)
  while (index !== -1) {
    positions.push(index)
    index = text.indexOf(value, index + value.length)
  }
  return positions
}

function lineInfo(text: string, offset: number) {
  const lineStart = text.lastIndexOf('\n', offset - 1) + 1
  const lineEnd = text.indexOf('\n', offset)
  const line = text.slice(lineStart, lineEnd === -1 ? undefined : lineEnd)
  const number = text.slice(0, offset).split('\n').length
  return { line, number }
}

function buildFindings(text: string, dictionary: string[]): Finding[] {
  const all = [
    ...rules,
    { category: 'confidential' as const, label: '[CONFIDENTIAL]', values: dictionary },
  ]
  const raw: Omit<Finding, 'id'>[] = []

  for (const rule of all) {
    for (const value of rule.values) {
      for (const start of findAll(text, value)) {
        const { line, number } = lineInfo(text, start)
        raw.push({
          category: rule.category,
          value,
          label: rule.label,
          context: line.length > 80 ? `${line.slice(0, 77)}…` : line,
          location: `Абзац ${number}`,
          start,
          end: start + value.length,
        })
      }
    }
  }

  return raw
    .sort((a, b) => (a.start ?? 0) - (b.start ?? 0))
    .map((finding, i) => ({ ...finding, id: `finding_${String(i + 1).padStart(3, '0')}` }))
}

function maskedName(filename: string) {
  const dot = filename.lastIndexOf('.')
  if (dot <= 0) return `${filename}_masked`
  return `${filename.slice(0, dot)}_masked${filename.slice(dot)}`
}

function getDocument(id: string) {
  const doc = documents.get(id)
  if (!doc) throw new ApiError(404, EXPIRED_ERROR)
  return doc
}

export const mockApi: Api = {
  async analyze(file, dictionary, signal) {
    await wait(700, signal)

    const name = file.name.toLowerCase()
    if (name.includes('scan')) {
      throw new ApiError(422, 'В PDF не обнаружен доступный текст. Сканы не поддерживаются')
    }

    const phrases = dictionary
      .split('\n')
      .map((phrase) => phrase.trim())
      .filter(Boolean)
    const text = name.includes('empty') ? 'Обычный текст без чувствительных данных.' : sampleText
    const id = crypto.randomUUID()

    const analysis: AnalyzeResponse = {
      document_id: id,
      filename: file.name,
      expires_at: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
      warnings: name.endsWith('.pdf')
        ? ['Обработан только доступный текст, изображения не проверялись']
        : [],
      text,
      findings: buildFindings(text, phrases),
    }
    documents.set(id, { analysis, result: null, selected: new Set() })
    return analysis
  },

  async mask(documentId, selectedIds) {
    await wait(500)
    const doc = getDocument(documentId)
    const known = new Set(doc.analysis.findings.map((f) => f.id))
    const unknown = selectedIds.filter((id) => !known.has(id))
    if (unknown.length > 0) {
      throw new ApiError(400, `Неизвестные идентификаторы: ${unknown.join(', ')}`)
    }

    const byCategory: MaskResponse['by_category'] = {}
    for (const finding of doc.analysis.findings) {
      if (selectedIds.includes(finding.id)) {
        byCategory[finding.category] = (byCategory[finding.category] ?? 0) + 1
      }
    }

    doc.selected = new Set(selectedIds)
    doc.result = {
      document_id: documentId,
      filename: maskedName(doc.analysis.filename),
      total_findings: doc.analysis.findings.length,
      applied: selectedIds.length,
      by_category: byCategory,
    }
    return doc.result
  },

  async download(documentId) {
    await wait(200)
    const doc = getDocument(documentId)
    if (!doc.result) throw new ApiError(409, 'Документ ещё не обработан')

    let text = doc.analysis.text
    const selected = doc.analysis.findings
      .filter((f) => doc.selected.has(f.id))
      .sort((a, b) => (b.start ?? 0) - (a.start ?? 0))
    for (const f of selected) {
      text = text.slice(0, f.start ?? 0) + f.label + text.slice(f.end ?? 0)
    }

    return {
      blob: new Blob([text], { type: 'text/plain;charset=utf-8' }),
      filename: doc.result.filename,
    }
  },

  async remove(documentId) {
    await wait(150)
    documents.delete(documentId)
  },
}
