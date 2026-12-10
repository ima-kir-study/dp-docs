import { useMemo, type KeyboardEvent, type ReactNode } from 'react'
import type { Finding } from '../../../api/types'
import { categoryTitle } from '../../../lib/categories'
import { buildSegments, canHighlight } from '../../../lib/highlight'
import styles from './TextPreview.module.css'

export type PreviewMode = 'source' | 'result'

interface TextPreviewProps {
  text: string
  findings: Finding[]
  selected: Set<string>
  activeId: string | null
  currentId?: string | null
  mode: PreviewMode
  onModeChange: (mode: PreviewMode) => void
  onToggle: (id: string) => void
  registerMark: (id: string, node: HTMLElement | null) => void
  toolbar?: ReactNode
}

export function TextPreview({
  text,
  findings,
  selected,
  activeId,
  currentId = null,
  mode,
  onModeChange,
  onToggle,
  registerMark,
  toolbar,
}: TextPreviewProps) {
  const segments = useMemo(() => buildSegments(text, findings), [text, findings])
  const highlight = useMemo(() => canHighlight(text, findings), [text, findings])

  function handleKey(event: KeyboardEvent, id: string) {
    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault()
      onToggle(id)
    }
  }

  return (
    <section aria-labelledby="preview-title">
      <div className={styles.head}>
        <h2 id="preview-title">Текст документа</h2>
        {highlight && (
          <div className={styles.controls}>
            {toolbar}
            <div className={styles.switch} role="group" aria-label="Вид текста">
              <button type="button" aria-pressed={mode === 'source'} onClick={() => onModeChange('source')}>
                Исходный
              </button>
              <button type="button" aria-pressed={mode === 'result'} onClick={() => onModeChange('result')}>
                После замен
              </button>
            </div>
          </div>
        )}
      </div>

      <div className={styles.text} tabIndex={0} data-mode={mode}>
        {highlight
          ? segments.map((segment, i) => {
              const finding = segment.finding
              if (!finding) return <span key={i}>{segment.text}</span>
              const isSelected = selected.has(finding.id)
              const replaced = mode === 'result' && isSelected
              return (
                <mark
                  key={finding.id}
                  ref={(node) => registerMark(finding.id, node)}
                  className={styles.mark}
                  data-category={finding.category}
                  data-selected={isSelected || undefined}
                  data-replaced={replaced || undefined}
                  data-active={activeId === finding.id || undefined}
                  data-current={currentId === finding.id || undefined}
                  role="checkbox"
                  tabIndex={0}
                  aria-checked={isSelected}
                  aria-label={`${categoryTitle(finding.category)}: ${segment.text}`}
                  onClick={() => onToggle(finding.id)}
                  onKeyDown={(event) => handleKey(event, finding.id)}
                  title={
                    replaced
                      ? `${segment.text} → ${finding.label}`
                      : `${categoryTitle(finding.category)} → ${finding.label}`
                  }
                >
                  {replaced ? finding.label : segment.text}
                </mark>
              )
            })
          : text}
      </div>

      {highlight && (
        <p className={styles.hint}>
          {mode === 'source'
            ? 'Залитые фрагменты будут заменены, подчёркнутые останутся. Нажмите на фрагмент, чтобы переключить.'
            : 'Так текст будет выглядеть после подтверждения. Нажмите на метку, чтобы вернуть исходное значение.'}
        </p>
      )}
    </section>
  )
}
