import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import type { AnalyzeResponse, Category } from '../../api/types'
import { Alert } from '../../components/Alert/Alert'
import { Button } from '../../components/Button/Button'
import { CategoryTag } from '../../components/CategoryTag/CategoryTag'
import { categoryOrder, categoryTitle } from '../../lib/categories'
import { buildSegments, canHighlight } from '../../lib/highlight'
import styles from './ReviewScreen.module.css'

interface ReviewScreenProps {
  analysis: AnalyzeResponse
  loading: boolean
  error: string | null
  onBack: () => void
  onConfirm: (selectedIds: string[]) => void
}

export function ReviewScreen({ analysis, loading, error, onBack, onConfirm }: ReviewScreenProps) {
  const { findings, text, filename } = analysis
  const [selected, setSelected] = useState<Set<string>>(() => new Set(findings.map((f) => f.id)))
  const [activeId, setActiveId] = useState<string | null>(null)
  const [categories, setCategories] = useState<Set<Category>>(() => new Set())
  const [query, setQuery] = useState('')
  const [confirmingBack, setConfirmingBack] = useState(false)
  const rowRefs = useRef(new Map<string, HTMLTableRowElement>())

  const segments = useMemo(() => buildSegments(text, findings), [text, findings])
  const highlight = useMemo(() => canHighlight(text, findings), [text, findings])

  const categoryCounts = useMemo(() => {
    const counts = new Map<Category, number>()
    for (const f of findings) counts.set(f.category, (counts.get(f.category) ?? 0) + 1)
    return categoryOrder.filter((c) => counts.has(c)).map((c) => ({ category: c, count: counts.get(c)! }))
  }, [findings])

  const idsByValue = useMemo(() => {
    const map = new Map<string, string[]>()
    for (const f of findings) map.set(f.value, [...(map.get(f.value) ?? []), f.id])
    return map
  }, [findings])

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return findings.filter(
      (f) =>
        (categories.size === 0 || categories.has(f.category)) &&
        (!needle || f.value.toLowerCase().includes(needle) || f.context.toLowerCase().includes(needle)),
    )
  }, [findings, categories, query])

  useEffect(() => {
    if (!activeId) return
    const timer = setTimeout(() => setActiveId(null), 1200)
    return () => clearTimeout(timer)
  }, [activeId])

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function setMany(ids: string[], value: boolean) {
    setSelected((prev) => {
      const next = new Set(prev)
      for (const id of ids) {
        if (value) next.add(id)
        else next.delete(id)
      }
      return next
    })
  }

  function toggleCategory(category: Category) {
    setCategories((prev) => {
      const next = new Set(prev)
      if (next.has(category)) next.delete(category)
      else next.add(category)
      return next
    })
  }

  function resetFilters() {
    setCategories(new Set())
    setQuery('')
  }

  function handleMarkKey(event: KeyboardEvent, id: string) {
    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault()
      focusRow(id)
    }
  }

  function focusRow(id: string) {
    toggle(id)
    setActiveId(id)
    rowRefs.current.get(id)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }

  const allIds = findings.map((f) => f.id)
  const edited = selected.size !== findings.length

  function handleBack() {
    if (edited) setConfirmingBack(true)
    else onBack()
  }
  const visibleIds = visible.map((f) => f.id)
  const filtered = categories.size > 0 || query.trim() !== ''
  const allChecked = visibleIds.length > 0 && visibleIds.every((id) => selected.has(id))
  const someChecked = visibleIds.some((id) => selected.has(id))

  if (findings.length === 0) {
    return (
      <div className={styles.screen}>
        <header className={styles.head}>
          <h1>Проверка найденного</h1>
          <p className={styles.meta}>{filename}</p>
        </header>
        {analysis.warnings?.map((warning) => (
          <Alert key={warning} tone="warning">
            {warning}
          </Alert>
        ))}
        <div className={styles.empty}>
          <p className={styles.emptyTitle}>Совпадений по заданным правилам не найдено</p>
          <p className={styles.emptyText}>
            Это не означает, что документ не содержит чувствительных данных. Проверьте его вручную
            или дополните словарь.
          </p>
          <Button onClick={onBack} disabled={loading}>
            Вернуться к загрузке
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className={styles.screen}>
      <header className={styles.head}>
        <h1>Проверка найденного</h1>
        <p className={styles.meta}>
          <span className={styles.metaFile}>{filename}</span>
          <span>найдено {findings.length}</span>
        </p>
      </header>

      {analysis.warnings?.map((warning) => (
        <Alert key={warning} tone="warning">
          {warning}
        </Alert>
      ))}

      <section className={styles.preview} aria-labelledby="preview-title">
        <div className={styles.sectionHead}>
          <h2 id="preview-title">Извлечённый текст</h2>
          {highlight && (
            <span className={styles.legend}>
              <span className={styles.legendOn}>заменить</span>
              <span className={styles.legendOff}>оставить</span>
            </span>
          )}
        </div>
        <div className={styles.text} tabIndex={0}>
          {highlight
            ? segments.map((segment, i) =>
                segment.finding ? (
                  <mark
                    key={segment.finding.id}
                    className={styles.mark}
                    data-category={segment.finding.category}
                    data-selected={selected.has(segment.finding.id) || undefined}
                    role="checkbox"
                    tabIndex={0}
                    aria-checked={selected.has(segment.finding.id)}
                    aria-label={`${categoryTitle(segment.finding.category)}: ${segment.text}`}
                    onClick={() => focusRow(segment.finding!.id)}
                    onKeyDown={(event) => handleMarkKey(event, segment.finding!.id)}
                    title={`${categoryTitle(segment.finding.category)} → ${segment.finding.label}`}
                  >
                    {segment.text}
                  </mark>
                ) : (
                  <span key={i}>{segment.text}</span>
                ),
              )
            : text}
        </div>
      </section>

      <section className={styles.findings} aria-labelledby="findings-title">
        <div className={styles.sectionHead}>
          <h2 id="findings-title">Находки</h2>
          <div className={styles.bulk}>
            <Button size="sm" variant="ghost" onClick={() => setMany(visibleIds, true)} disabled={allChecked}>
              {filtered ? 'Выбрать показанные' : 'Выбрать все'}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setMany(visibleIds, false)} disabled={!someChecked}>
              {filtered ? 'Снять показанные' : 'Снять все'}
            </Button>
          </div>
        </div>

        <div className={styles.toolbar}>
          <div className={styles.chips} role="group" aria-label="Фильтр по типу">
            {categoryCounts.map(({ category, count }) => (
              <button
                key={category}
                type="button"
                className={styles.chip}
                data-category={category}
                aria-pressed={categories.has(category)}
                onClick={() => toggleCategory(category)}
              >
                {categoryTitle(category)}
                <span className={styles.chipCount}>{count}</span>
              </button>
            ))}
          </div>
          <input
            type="search"
            className={styles.search}
            placeholder="Поиск по значению или контексту"
            aria-label="Поиск по находкам"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>

        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th className={styles.colCheck}>
                  <span className="visually-hidden">Заменить</span>
                </th>
                <th>Тип</th>
                <th>Найденное значение</th>
                <th>Контекст</th>
                <th>Место</th>
              </tr>
            </thead>
            <tbody>
              {visible.length === 0 && (
                <tr>
                  <td colSpan={5} className={styles.noMatch}>
                    По фильтру ничего не найдено.{' '}
                    <button type="button" className={styles.linkButton} onClick={resetFilters}>
                      Сбросить фильтры
                    </button>
                  </td>
                </tr>
              )}
              {visible.map((finding) => {
                const checked = selected.has(finding.id)
                const sameValue = idsByValue.get(finding.value) ?? []
                const allSame = sameValue.every((id) => selected.has(id))
                return (
                  <tr
                    key={finding.id}
                    ref={(node) => {
                      if (node) rowRefs.current.set(finding.id, node)
                      else rowRefs.current.delete(finding.id)
                    }}
                    data-checked={checked || undefined}
                    data-active={activeId === finding.id || undefined}
                  >
                    <td className={styles.colCheck}>
                      <input
                        type="checkbox"
                        className={styles.checkbox}
                        checked={checked}
                        onChange={() => toggle(finding.id)}
                        aria-label={`Заменить ${finding.value}`}
                      />
                    </td>
                    <td>
                      <CategoryTag category={finding.category} />
                    </td>
                    <td className={styles.value}>
                      <span>{finding.value}</span>
                      <span className={styles.label}>→ {finding.label}</span>
                      {sameValue.length > 1 && (
                        <button
                          type="button"
                          className={styles.linkButton}
                          onClick={() => setMany(sameValue, !allSame)}
                          aria-label={`${allSame ? 'Снять' : 'Выбрать'} все вхождения значения ${finding.value}`}
                        >
                          {allSame ? 'Снять' : 'Выбрать'} все вхождения ({sameValue.length})
                        </button>
                      )}
                    </td>
                    <td className={styles.context}>{finding.context}</td>
                    <td className={styles.location}>{finding.location}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>

      {error && <Alert tone="error">{error}</Alert>}

      {confirmingBack ? (
        <div className={styles.bar} role="alertdialog" aria-labelledby="back-confirm">
          <span id="back-confirm" className={styles.count}>
            Отметки будут сброшены, загруженный файл удалится. Вернуться к загрузке?
          </span>
          <div className={styles.barActions}>
            <Button variant="ghost" onClick={() => setConfirmingBack(false)} autoFocus>
              Остаться
            </Button>
            <Button variant="danger" onClick={onBack}>
              Вернуться
            </Button>
          </div>
        </div>
      ) : (
        <div className={styles.bar}>
          <span className={styles.count} aria-live="polite">
            {selected.size === 0
              ? 'Не выбрано ни одной замены'
              : `К замене ${selected.size} из ${findings.length}`}
          </span>
          <div className={styles.barActions}>
            <Button variant="ghost" onClick={handleBack} disabled={loading}>
              Назад к загрузке
            </Button>
            <Button
              variant="primary"
              onClick={() => onConfirm(allIds.filter((id) => selected.has(id)))}
              disabled={selected.size === 0}
              loading={loading}
            >
              Подтвердить замены
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
