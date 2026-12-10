import { describe, expect, it } from 'vitest'
import { mockApi } from './mock'

describe('mockApi', () => {
  it('runs the full flow and keeps unselected values', async () => {
    const analysis = await mockApi.analyze(new File(['x'], 'demo.txt'), 'Север-42')
    const emails = analysis.findings.filter((f) => f.value === 'ivanov@example.com')
    expect(emails).toHaveLength(2)

    const selected = analysis.findings.filter((f) => f.id !== emails[1].id).map((f) => f.id)
    const result = await mockApi.mask(analysis.document_id, selected)
    expect(result.filename).toBe('demo_masked.txt')
    expect(result.applied).toBe(analysis.findings.length - 1)

    const file = await mockApi.download(analysis.document_id)
    const text = await file.blob.text()
    expect(text).toContain('Email: [EMAIL]')
    expect(text).toContain('ivanov@example.com')
    expect(text).not.toContain('Север-42')
  })

  it('rejects unknown ids', async () => {
    const analysis = await mockApi.analyze(new File(['x'], 'demo.txt'), '')
    await expect(mockApi.mask(analysis.document_id, ['nope'])).rejects.toMatchObject({ status: 400 })
  })
})
