import { afterEach, describe, expect, it, vi } from 'vitest'
import { filenameFromDisposition, httpApi } from './client'
import { ANALYZE_UNAVAILABLE, ApiError, EXPIRED_ERROR, NETWORK_ERROR } from './errors'

function jsonResponse(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('httpApi errors', () => {
  it('uses detail string from backend', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(422, { detail: 'В PDF не обнаружен доступный текст' })))
    await expect(httpApi.remove('doc')).rejects.toMatchObject({
      status: 422,
      message: 'В PDF не обнаружен доступный текст',
    })
  })

  it('falls back to status message for validation arrays', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(413, { detail: [{ msg: 'too big' }] })))
    await expect(httpApi.remove('doc')).rejects.toMatchObject({ message: 'Файл превышает допустимый размер' })
  })

  it('handles non-json error body', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('Bad Gateway', { status: 502 })))
    const error = await httpApi.remove('doc').catch((e: unknown) => e)
    expect(error).toBeInstanceOf(ApiError)
    expect((error as ApiError).status).toBe(502)
  })

  it('ignores default english detail from FastAPI', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(404, { detail: 'Not Found' })))
    await expect(httpApi.remove('doc')).rejects.toMatchObject({ status: 404, message: EXPIRED_ERROR })
  })

  it('reports missing analyze endpoint as unavailable service', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(404, { detail: 'Not Found' })))
    await expect(httpApi.analyze(new File(['x'], 'a.txt'), '')).rejects.toMatchObject({
      status: 404,
      message: ANALYZE_UNAVAILABLE,
    })
  })

  it('reports network failure', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))
    await expect(httpApi.remove('doc')).rejects.toMatchObject({ status: 0, message: NETWORK_ERROR })
  })
})

describe('httpApi requests', () => {
  it('sends selected ids to mask endpoint', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse(200, { document_id: 'a b', filename: 'x_masked.txt', total_findings: 2, applied: 1, by_category: {} }),
    )
    vi.stubGlobal('fetch', fetchMock)

    await httpApi.mask('a b', ['finding_001'])

    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('/api/documents/a%20b/mask')
    expect(init.method).toBe('POST')
    expect(JSON.parse(init.body)).toEqual({ selected_finding_ids: ['finding_001'] })
  })

  it('sends file and dictionary as form data', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(200, { document_id: '1', filename: 'a.txt', text: '', findings: [] }))
    vi.stubGlobal('fetch', fetchMock)

    await httpApi.analyze(new File(['hi'], 'a.txt'), 'Север-42')

    const body = fetchMock.mock.calls[0][1].body as FormData
    expect((body.get('file') as File).name).toBe('a.txt')
    expect(body.get('dictionary')).toBe('Север-42')
  })
})

describe('filenameFromDisposition', () => {
  it('reads plain and encoded names', () => {
    expect(filenameFromDisposition('attachment; filename="doc_masked.pdf"')).toBe('doc_masked.pdf')
    expect(filenameFromDisposition("attachment; filename*=UTF-8''%D0%B4%D0%BE%D0%BA_masked.txt")).toBe('док_masked.txt')
    expect(filenameFromDisposition(null)).toBeNull()
  })
})
