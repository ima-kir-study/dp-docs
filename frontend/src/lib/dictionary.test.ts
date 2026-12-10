import { describe, expect, it } from 'vitest'
import { mergeDictionary, parsePhrases, validateDictionaryFile } from './dictionary'

describe('dictionary', () => {
  it('parses phrases ignoring blanks and CRLF', () => {
    expect(parsePhrases(' Север-42 \r\n\r\nМаяк\n')).toEqual(['Север-42', 'Маяк'])
  })

  it('merges without duplicates and strips BOM', () => {
    expect(mergeDictionary('Север-42\nМаяк', '﻿Маяк\nОрион\n')).toBe('Север-42\nМаяк\nОрион')
  })

  it('accepts only small txt files', () => {
    expect(validateDictionaryFile(new File(['a'], 'words.TXT'))).toBeNull()
    expect(validateDictionaryFile(new File(['a'], 'words.docx'))).toBe('Словарь можно загрузить только из файла .txt')
    const big = new File(['a'], 'big.txt')
    Object.defineProperty(big, 'size', { value: 2 * 1024 * 1024 })
    expect(validateDictionaryFile(big)).toBe('Файл словаря больше 1 МБ')
  })
})
