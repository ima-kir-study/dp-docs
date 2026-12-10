export const ALLOWED_EXTENSIONS = ['txt', 'docx', 'pdf'] as const
export const MAX_FILE_SIZE = 10 * 1024 * 1024

export function fileExtension(name: string): string {
  const dot = name.lastIndexOf('.')
  return dot === -1 ? '' : name.slice(dot + 1).toLowerCase()
}

export function validateFile(file: File): string | null {
  if (!(ALLOWED_EXTENSIONS as readonly string[]).includes(fileExtension(file.name))) {
    return 'Формат не поддерживается'
  }
  if (file.size > MAX_FILE_SIZE) {
    return 'Файл превышает допустимый размер'
  }
  if (file.size === 0) {
    return 'Не удалось прочитать документ'
  }
  return null
}

export function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} Б`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} КБ`
  return `${(bytes / 1024 / 1024).toFixed(1).replace('.', ',')} МБ`
}
