import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from './App'

vi.mock('./api', async (importOriginal) => {
  const original = await importOriginal<typeof import('./api')>()
  const { mockApi } = await import('./api/mock')
  return { ...original, api: mockApi }
})

const saveBlob = vi.fn()
vi.mock('./lib/download', () => ({ saveBlob: (...args: unknown[]) => saveBlob(...args) }))

const wait = { timeout: 3000 }

beforeEach(() => {
  saveBlob.mockClear()
})

describe('App', () => {
  it('starts on upload step', () => {
    render(<App />)
    expect(screen.getByText('Загрузка').closest('li')).toHaveAttribute('aria-current', 'step')
  })

  it('runs the demo scenario end to end', async () => {
    const user = userEvent.setup()
    const { container } = render(<App />)

    await user.upload(container.querySelector('input[type="file"]') as HTMLInputElement, new File(['x'], 'demo.pdf'))
    await user.type(screen.getByLabelText('Словарь чувствительных фраз'), 'Север-42')
    await user.click(screen.getByRole('button', { name: 'Найти чувствительные данные' }))

    expect(await screen.findByRole('heading', { name: 'Проверка найденного' }, wait)).toBeInTheDocument()
    expect(screen.getByText(/изображения не проверялись/)).toBeInTheDocument()

    const boxes = within(screen.getByRole('table')).getAllByRole('checkbox')
    await user.click(boxes[0])
    await user.click(screen.getByRole('button', { name: 'Подтвердить замены' }))

    expect(await screen.findByRole('heading', { name: 'Документ обработан' }, wait)).toBeInTheDocument()
    expect(screen.getByText('demo_masked.pdf')).toBeInTheDocument()
    expect(screen.getByText('Оставлено без изменений').nextSibling).toHaveTextContent('1')

    await user.click(screen.getByRole('button', { name: 'Скачать документ' }))
    await vi.waitFor(() => expect(saveBlob).toHaveBeenCalledWith(expect.any(Blob), 'demo_masked.pdf'), wait)

    await user.click(screen.getByRole('button', { name: 'Удалить файлы и начать заново' }))
    expect(await screen.findByRole('heading', { name: 'Загрузка документа' }, wait)).toBeInTheDocument()
    expect(screen.getByLabelText('Словарь чувствительных фраз')).toHaveValue('')
  })

  it('cancels running analysis', async () => {
    const user = userEvent.setup()
    const { container } = render(<App />)

    await user.upload(container.querySelector('input[type="file"]') as HTMLInputElement, new File(['x'], 'demo.txt'))
    await user.click(screen.getByRole('button', { name: 'Найти чувствительные данные' }))
    await user.click(screen.getByRole('button', { name: 'Отменить' }))

    expect(await screen.findByRole('button', { name: 'Найти чувствительные данные' })).toBeEnabled()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    await new Promise((resolve) => setTimeout(resolve, 900))
    expect(screen.getByRole('heading', { name: 'Загрузка документа' })).toBeInTheDocument()
  })

  it('shows backend error and stays on upload', async () => {
    const user = userEvent.setup()
    const { container } = render(<App />)

    await user.upload(container.querySelector('input[type="file"]') as HTMLInputElement, new File(['x'], 'scan.pdf'))
    await user.click(screen.getByRole('button', { name: 'Найти чувствительные данные' }))

    expect(await screen.findByRole('alert', {}, wait)).toHaveTextContent('Сканы не поддерживаются')
    expect(screen.getByRole('heading', { name: 'Загрузка документа' })).toBeInTheDocument()
  })
})
