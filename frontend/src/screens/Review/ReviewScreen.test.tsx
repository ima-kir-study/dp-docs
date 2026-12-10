import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { analysis } from '../../test/fixtures'
import { ReviewScreen } from './ReviewScreen'

function setup(overrides: Partial<Parameters<typeof ReviewScreen>[0]> = {}) {
  const onConfirm = vi.fn()
  const onBack = vi.fn()
  const user = userEvent.setup()
  render(
    <ReviewScreen analysis={analysis} loading={false} error={null} onBack={onBack} onConfirm={onConfirm} {...overrides} />,
  )
  return { user, onConfirm, onBack }
}

function rowCheckboxes() {
  return within(screen.getByRole('table')).getAllByRole('checkbox')
}

describe('ReviewScreen', () => {
  it('selects every finding by default', async () => {
    const { user, onConfirm } = setup()
    expect(rowCheckboxes().every((box) => (box as HTMLInputElement).checked)).toBe(true)
    expect(screen.getByText('К замене 4 из 4')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Подтвердить замены' }))
    expect(onConfirm).toHaveBeenCalledWith(['finding_001', 'finding_002', 'finding_003', 'finding_004'])
  })

  it('toggles repeated values independently', async () => {
    const { user, onConfirm } = setup()
    const boxes = rowCheckboxes()

    await user.click(boxes[3])
    expect(boxes[1]).toBeChecked()
    expect(boxes[3]).not.toBeChecked()

    await user.click(screen.getByRole('button', { name: 'Подтвердить замены' }))
    expect(onConfirm).toHaveBeenCalledWith(['finding_001', 'finding_002', 'finding_003'])
  })

  it('clears and selects all', async () => {
    const { user } = setup()

    await user.click(screen.getByRole('button', { name: 'Снять все' }))
    expect(rowCheckboxes().some((box) => (box as HTMLInputElement).checked)).toBe(false)
    expect(screen.getByText('Не выбрано ни одной замены')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Подтвердить замены' })).toBeDisabled()

    await user.click(screen.getByRole('button', { name: 'Выбрать все' }))
    expect(screen.getByText('К замене 4 из 4')).toBeInTheDocument()
  })

  it('toggles a finding by clicking highlighted text', async () => {
    const { user } = setup()
    const marks = document.querySelectorAll('mark')
    expect(marks).toHaveLength(4)

    await user.click(marks[2])
    expect(rowCheckboxes()[2]).not.toBeChecked()
    expect(marks[2]).not.toHaveAttribute('data-selected')
  })

  it('shows plain text when backend gives no offsets', () => {
    const withoutOffsets = {
      ...analysis,
      findings: analysis.findings.map((f) => ({ ...f, start: undefined, end: undefined })),
    }
    setup({ analysis: withoutOffsets })
    expect(document.querySelectorAll('mark')).toHaveLength(0)
    expect(screen.getAllByRole('checkbox')).toHaveLength(4)
  })

  it('shows neutral message when nothing found', async () => {
    const { user, onBack } = setup({ analysis: { ...analysis, findings: [] } })
    expect(screen.getByText('Совпадений по заданным правилам не найдено')).toBeInTheDocument()
    expect(screen.queryByText(/безопасен/i)).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Вернуться к загрузке' }))
    expect(onBack).toHaveBeenCalled()
  })

  it('filters by category and bulk-selects only shown rows', async () => {
    const { user } = setup()

    await user.click(screen.getByRole('button', { name: /^Email/ }))
    expect(rowCheckboxes()).toHaveLength(2)

    await user.click(screen.getByRole('button', { name: 'Снять показанные' }))
    await user.click(screen.getByRole('button', { name: /^Email/ }))

    const boxes = rowCheckboxes()
    expect(boxes).toHaveLength(4)
    expect(boxes.map((box) => (box as HTMLInputElement).checked)).toEqual([true, false, true, false])
  })

  it('searches by value and context', async () => {
    const { user } = setup()

    await user.type(screen.getByRole('searchbox', { name: 'Поиск по находкам' }), 'password')
    expect(rowCheckboxes()).toHaveLength(1)

    await user.clear(screen.getByRole('searchbox', { name: 'Поиск по находкам' }))
    await user.type(screen.getByRole('searchbox', { name: 'Поиск по находкам' }), 'nothing-like-this')
    expect(screen.getByText(/По фильтру ничего не найдено/)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Сбросить фильтры' }))
    expect(rowCheckboxes()).toHaveLength(4)
  })

  it('toggles all occurrences of a value', async () => {
    const { user } = setup()
    const [first] = screen.getAllByRole('button', { name: 'Снять все вхождения значения ivanov@example.com' })

    await user.click(first)
    const boxes = rowCheckboxes()
    expect(boxes[1]).not.toBeChecked()
    expect(boxes[3]).not.toBeChecked()
    expect(boxes[0]).toBeChecked()

    await user.click(screen.getAllByRole('button', { name: 'Выбрать все вхождения значения ivanov@example.com' })[0])
    expect(rowCheckboxes()[3]).toBeChecked()
  })

  it('toggles highlighted text from keyboard', async () => {
    const { user } = setup()
    const mark = screen.getByRole('checkbox', { name: 'Пароль: DemoSecret_123' })
    expect(mark).toHaveAttribute('aria-checked', 'true')

    mark.focus()
    await user.keyboard(' ')
    expect(mark).toHaveAttribute('aria-checked', 'false')
    expect(rowCheckboxes()[2]).not.toBeChecked()

    await user.keyboard('{Enter}')
    expect(mark).toHaveAttribute('aria-checked', 'true')
  })

  it('goes back without asking when nothing changed', async () => {
    const { user, onBack } = setup()
    await user.click(screen.getByRole('button', { name: 'Назад к загрузке' }))
    expect(onBack).toHaveBeenCalledTimes(1)
  })

  it('asks before going back after edits', async () => {
    const { user, onBack } = setup()
    await user.click(rowCheckboxes()[0])
    await user.click(screen.getByRole('button', { name: 'Назад к загрузке' }))

    expect(onBack).not.toHaveBeenCalled()
    expect(screen.getByRole('alertdialog')).toHaveTextContent('Отметки будут сброшены')

    await user.click(screen.getByRole('button', { name: 'Остаться' }))
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(rowCheckboxes()[0]).not.toBeChecked()

    await user.click(screen.getByRole('button', { name: 'Назад к загрузке' }))
    await user.click(screen.getByRole('button', { name: 'Вернуться' }))
    expect(onBack).toHaveBeenCalledTimes(1)
  })

  it('reveals a finding in the text from the table', async () => {
    const { user } = setup()
    const mark = screen.getByRole('checkbox', { name: 'Пароль: DemoSecret_123' })
    const scroll = vi.spyOn(mark, 'scrollIntoView')

    await user.click(screen.getByRole('button', { name: 'Показать в тексте: Абзац 3' }))

    expect(scroll).toHaveBeenCalled()
    expect(mark).toHaveAttribute('data-active')
    expect(mark).toHaveAttribute('aria-checked', 'true')
  })

  it('navigates findings with buttons and hotkeys', async () => {
    const { user } = setup()
    expect(screen.getByText('— / 4')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Следующая находка' }))
    expect(screen.getByText('1 / 4')).toBeInTheDocument()

    await user.keyboard('j')
    expect(screen.getByText('2 / 4')).toBeInTheDocument()
    expect(rowCheckboxes()[1].closest('tr')).toHaveAttribute('data-current')

    await user.keyboard('x')
    expect(rowCheckboxes()[1]).not.toBeChecked()

    await user.keyboard('k')
    await user.keyboard('k')
    expect(screen.getByText('4 / 4')).toBeInTheDocument()
  })

  it('ignores hotkeys while typing in search', async () => {
    const { user } = setup()
    const search = screen.getByRole('searchbox', { name: 'Поиск по находкам' })
    await user.type(search, 'jx')
    expect(search).toHaveValue('jx')

    await user.clear(search)
    expect(screen.getByText('— / 4')).toBeInTheDocument()
    expect(rowCheckboxes().every((box) => (box as HTMLInputElement).checked)).toBe(true)
  })
})
