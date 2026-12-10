export const MAX_DICTIONARY_SIZE = 1024 * 1024

export function parsePhrases(value: string): string[] {
  return value
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
}

export function mergeDictionary(current: string, incoming: string): string {
  const seen = new Set<string>()
  const result: string[] = []
  for (const phrase of [...parsePhrases(current), ...parsePhrases(incoming.replace(/^﻿/, ''))]) {
    if (seen.has(phrase)) continue
    seen.add(phrase)
    result.push(phrase)
  }
  return result.join('\n')
}

export function validateDictionaryFile(file: File): string | null {
  if (!file.name.toLowerCase().endsWith('.txt')) return 'Словарь можно загрузить только из файла .txt'
  if (file.size > MAX_DICTIONARY_SIZE) return 'Файл словаря больше 1 МБ'
  return null
}
