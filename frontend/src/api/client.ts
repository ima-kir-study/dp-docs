import { ApiError, NETWORK_ERROR, errorFromResponse } from './errors'
import type { AnalyzeResponse, Api, DownloadedFile, MaskResponse } from './types'

const base = import.meta.env.VITE_API_BASE ?? '/api'

async function request(path: string, init?: RequestInit): Promise<Response> {
  let response: Response
  try {
    response = await fetch(`${base}${path}`, init)
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error
    throw new ApiError(0, NETWORK_ERROR)
  }
  if (!response.ok) throw await errorFromResponse(response)
  return response
}

export function filenameFromDisposition(header: string | null): string | null {
  if (!header) return null
  const encoded = /filename\*=UTF-8''([^;]+)/i.exec(header)
  if (encoded) {
    try {
      return decodeURIComponent(encoded[1].trim())
    } catch {
      return null
    }
  }
  const plain = /filename="?([^";]+)"?/i.exec(header)
  return plain ? plain[1].trim() : null
}

export const httpApi: Api = {
  async analyze(file, dictionary, signal) {
    const body = new FormData()
    body.append('file', file)
    body.append('dictionary', dictionary)
    const response = await request('/documents/analyze', { method: 'POST', body, signal })
    return (await response.json()) as AnalyzeResponse
  },

  async mask(documentId, selectedIds) {
    const response = await request(`/documents/${encodeURIComponent(documentId)}/mask`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ selected_finding_ids: selectedIds }),
    })
    return (await response.json()) as MaskResponse
  },

  async download(documentId): Promise<DownloadedFile> {
    const response = await request(`/documents/${encodeURIComponent(documentId)}/download`)
    return {
      blob: await response.blob(),
      filename: filenameFromDisposition(response.headers.get('Content-Disposition')),
    }
  },

  async remove(documentId) {
    await request(`/documents/${encodeURIComponent(documentId)}`, { method: 'DELETE' })
  },
}
