import { describe, expect, it } from 'vitest'
import { MAX_FILE_SIZE, formatSize, validateFile } from './files'

function fakeFile(name: string, size: number) {
  const file = new File(['x'], name)
  Object.defineProperty(file, 'size', { value: size })
  return file
}

describe('validateFile', () => {
  it('accepts supported formats in any case', () => {
    expect(validateFile(fakeFile('a.TXT', 10))).toBeNull()
    expect(validateFile(fakeFile('report.docx', 10))).toBeNull()
    expect(validateFile(fakeFile('scan.pdf', 10))).toBeNull()
  })

  it('rejects other formats', () => {
    expect(validateFile(fakeFile('a.doc', 10))).toBe('Формат не поддерживается')
    expect(validateFile(fakeFile('noext', 10))).toBe('Формат не поддерживается')
  })

  it('rejects files over 10 MB and empty files', () => {
    expect(validateFile(fakeFile('a.pdf', MAX_FILE_SIZE))).toBeNull()
    expect(validateFile(fakeFile('a.pdf', MAX_FILE_SIZE + 1))).toBe('Файл превышает допустимый размер')
    expect(validateFile(fakeFile('a.pdf', 0))).toBe('Не удалось прочитать документ')
  })
})

describe('formatSize', () => {
  it('formats bytes', () => {
    expect(formatSize(512)).toBe('512 Б')
    expect(formatSize(2048)).toBe('2 КБ')
    expect(formatSize(1.5 * 1024 * 1024)).toBe('1,5 МБ')
  })
})
