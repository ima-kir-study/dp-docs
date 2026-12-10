import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { analysis } from '../../../test/fixtures'
import { TextPreview, type PreviewMode } from './TextPreview'

function Harness({ selected, onToggle = vi.fn() }: { selected: string[]; onToggle?: (id: string) => void }) {
  const [mode, setMode] = useState<PreviewMode>('source')
  return (
    <TextPreview
      text={analysis.text}
      findings={analysis.findings}
      selected={new Set(selected)}
      activeId={null}
      mode={mode}
      onModeChange={setMode}
      onToggle={onToggle}
      registerMark={() => {}}
    />
  )
}

function previewText() {
  return document.querySelector('[data-mode]')!.textContent
}

describe('TextPreview', () => {
  it('shows original values in source mode', () => {
    render(<Harness selected={['finding_002']} />)
    expect(previewText()).toContain('Email: ivanov@example.com')
  })

  it('shows labels only for selected findings in result mode', async () => {
    const user = userEvent.setup()
    render(<Harness selected={['finding_001', 'finding_002', 'finding_003']} />)

    await user.click(screen.getByRole('button', { name: 'После замен' }))

    const text = previewText()
    expect(text).toContain('Контактное лицо: [PERSON]')
    expect(text).toContain('Email: [EMAIL]')
    expect(text).toContain('password=[SECRET]')
    expect(text).toContain('Копия: ivanov@example.com')
    expect(screen.getByRole('button', { name: 'После замен' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('toggles a finding from result mode', async () => {
    const onToggle = vi.fn()
    const user = userEvent.setup()
    render(<Harness selected={['finding_002']} onToggle={onToggle} />)

    await user.click(screen.getByRole('button', { name: 'После замен' }))
    await user.click(screen.getByText('[EMAIL]'))
    expect(onToggle).toHaveBeenCalledWith('finding_002')
  })

  it('hides mode switch without offsets', () => {
    render(
      <TextPreview
        text={analysis.text}
        findings={analysis.findings.map((f) => ({ ...f, start: null, end: null }))}
        selected={new Set()}
        activeId={null}
        mode="source"
        onModeChange={() => {}}
        onToggle={() => {}}
        registerMark={() => {}}
      />,
    )
    expect(screen.queryByRole('button', { name: 'После замен' })).not.toBeInTheDocument()
  })
})
