import { createEvent, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { UploadScreen } from './UploadScreen'

function Harness({ onSubmit = vi.fn(), error = null }: { onSubmit?: () => void; error?: string | null }) {
  const [file, setFile] = useState<File | null>(null)
  const [dictionary, setDictionary] = useState('')
  return (
    <UploadScreen
      file={file}
      dictionary={dictionary}
      loading={false}
      error={error}
      onFileChange={setFile}
      onDictionaryChange={setDictionary}
      onSubmit={onSubmit}
      onCancel={vi.fn()}
    />
  )
}

const submitName = 'Найти чувствительные данные'

describe('UploadScreen', () => {
  it('disables submit until a file is chosen', async () => {
    const onSubmit = vi.fn()
    const user = userEvent.setup()
    const { container } = render(<Harness onSubmit={onSubmit} />)

    expect(screen.getByRole('button', { name: submitName })).toBeDisabled()

    const input = container.querySelector('input[type="file"]') as HTMLInputElement
    await user.upload(input, new File(['hello'], 'contract.docx'))

    expect(screen.getByText('contract.docx')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: submitName }))
    expect(onSubmit).toHaveBeenCalledTimes(1)
  })

  it('shows format error for unsupported file', async () => {
    const user = userEvent.setup({ applyAccept: false })
    const { container } = render(<Harness />)

    const input = container.querySelector('input[type="file"]') as HTMLInputElement
    await user.upload(input, new File(['x'], 'image.png'))

    expect(screen.getByRole('alert')).toHaveTextContent('Формат не поддерживается')
    expect(screen.getByRole('button', { name: submitName })).toBeDisabled()
  })

  it('removes chosen file', async () => {
    const user = userEvent.setup()
    const { container } = render(<Harness />)

    await user.upload(container.querySelector('input[type="file"]') as HTMLInputElement, new File(['x'], 'a.txt'))
    await user.click(screen.getByRole('button', { name: 'Убрать' }))

    expect(screen.queryByText('a.txt')).not.toBeInTheDocument()
    expect(screen.getByText(/Перетащите файл/)).toBeInTheDocument()
  })

  it('counts dictionary phrases', async () => {
    const user = userEvent.setup()
    render(<Harness />)

    await user.type(screen.getByLabelText('Словарь чувствительных фраз'), 'Север-42{enter}{enter}Маяк')
    expect(screen.getByText('2 шт.')).toBeInTheDocument()
  })

  it('shows server error', () => {
    render(<Harness error="В PDF не обнаружен доступный текст. Сканы не поддерживаются" />)
    expect(screen.getByRole('alert')).toHaveTextContent('Сканы не поддерживаются')
  })

  it('loads dictionary phrases from txt file', async () => {
    const user = userEvent.setup()
    render(<Harness />)

    await user.type(screen.getByLabelText('Словарь чувствительных фраз'), 'Север-42')
    await user.upload(screen.getByLabelText('Файл словаря'), new File(['Север-42\nОрион\n'], 'words.txt', { type: 'text/plain' }))

    expect(await screen.findByText('2 шт.')).toBeInTheDocument()
    expect(screen.getByLabelText('Словарь чувствительных фраз')).toHaveValue('Север-42\nОрион')
  })

  it('rejects non-txt dictionary file', async () => {
    const user = userEvent.setup({ applyAccept: false })
    render(<Harness />)

    await user.upload(screen.getByLabelText('Файл словаря'), new File(['x'], 'words.docx'))
    expect(screen.getByRole('alert')).toHaveTextContent('только из файла .txt')
  })

  it('accepts a file dropped anywhere on the page', () => {
    render(<Harness />)
    const file = new File(['x'], 'dropped.pdf')
    const dataTransfer = { types: ['Files'], files: [file] }

    const enter = createEvent.dragEnter(window, { dataTransfer })
    fireEvent(window, enter)
    expect(screen.getByText('Отпустите файл, чтобы загрузить')).toBeInTheDocument()

    const drop = createEvent.drop(window, { dataTransfer })
    fireEvent(window, drop)

    expect(drop.defaultPrevented).toBe(true)
    expect(screen.queryByText('Отпустите файл, чтобы загрузить')).not.toBeInTheDocument()
    expect(screen.getByText('dropped.pdf')).toBeInTheDocument()
  })
})
