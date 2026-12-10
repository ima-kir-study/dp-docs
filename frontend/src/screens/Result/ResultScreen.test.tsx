import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { MaskResponse } from '../../api/types'
import { ResultScreen } from './ResultScreen'

const result: MaskResponse = {
  document_id: 'doc-1',
  filename: 'contract_masked.docx',
  total_findings: 5,
  applied: 4,
  by_category: { email: 2, password: 1, confidential: 1 },
}

function setup(expiresAt: string | null = null) {
  const onDownload = vi.fn()
  const onRestart = vi.fn()
  render(
    <ResultScreen
      originalName="contract.docx"
      result={result}
      expiresAt={expiresAt}
      downloading={false}
      deleting={false}
      error={null}
      onDownload={onDownload}
      onRestart={onRestart}
    />,
  )
  return { onDownload, onRestart, user: userEvent.setup() }
}

describe('ResultScreen', () => {
  it('shows file names and counters', () => {
    setup()
    expect(screen.getByText('contract.docx')).toBeInTheDocument()
    expect(screen.getByText('contract_masked.docx')).toBeInTheDocument()
    expect(screen.getByText('Найдено вхождений').nextSibling).toHaveTextContent('5')
    expect(screen.getByText('Подтверждено замен').nextSibling).toHaveTextContent('4')
    expect(screen.getByText('Оставлено без изменений').nextSibling).toHaveTextContent('1')
  })

  it('lists replacements by category', () => {
    setup()
    const items = screen.getAllByRole('listitem')
    expect(items.map((item) => item.textContent)).toEqual(['Email2', 'Пароль1', 'Коммерческая информация1'])
  })

  it('calls download and restart', async () => {
    const { user, onDownload, onRestart } = setup()
    await user.click(screen.getByRole('button', { name: 'Скачать документ' }))
    await user.click(screen.getByRole('button', { name: 'Удалить файлы и начать заново' }))
    expect(onDownload).toHaveBeenCalledTimes(1)
    expect(onRestart).toHaveBeenCalledTimes(1)
  })

  it('shows minutes until automatic deletion', () => {
    setup(new Date(Date.now() + 42 * 60 * 1000).toISOString())
    expect(screen.getByText(/через 42 мин/)).toBeInTheDocument()
  })
})
