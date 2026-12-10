export type Category = 'email' | 'phone' | 'person' | 'password' | 'token' | 'confidential'

export interface Finding {
  id: string
  category: Category
  value: string
  label: string
  context: string
  location: string
  start?: number | null
  end?: number | null
}

export interface AnalyzeResponse {
  document_id: string
  filename: string
  expires_at?: string | null
  warnings?: string[]
  text: string
  findings: Finding[]
}

export interface MaskResponse {
  document_id: string
  filename: string
  total_findings: number
  applied: number
  by_category: Partial<Record<Category, number>>
}

export interface DownloadedFile {
  blob: Blob
  filename: string | null
}

export interface Api {
  analyze(file: File, dictionary: string, signal?: AbortSignal): Promise<AnalyzeResponse>
  mask(documentId: string, selectedIds: string[]): Promise<MaskResponse>
  download(documentId: string): Promise<DownloadedFile>
  remove(documentId: string): Promise<void>
}
