import { useEffect, useState } from 'react'
import type { MaskResponse } from '../../api/types'
import { Alert } from '../../components/Alert/Alert'
import { Button } from '../../components/Button/Button'
import { CategoryTag } from '../../components/CategoryTag/CategoryTag'
import { categoryOrder } from '../../lib/categories'
import styles from './ResultScreen.module.css'

interface ResultScreenProps {
  originalName: string
  result: MaskResponse
  expiresAt?: string | null
  downloading: boolean
  deleting: boolean
  error: string | null
  onDownload: () => void
  onRestart: () => void
}

function minutesLeft(expiresAt: string, now: number) {
  const time = Date.parse(expiresAt)
  if (Number.isNaN(time)) return null
  return Math.max(0, Math.ceil((time - now) / 60000))
}

export function ResultScreen({
  originalName,
  result,
  expiresAt,
  downloading,
  deleting,
  error,
  onDownload,
  onRestart,
}: ResultScreenProps) {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    if (!expiresAt) return
    const timer = setInterval(() => setNow(Date.now()), 30_000)
    return () => clearInterval(timer)
  }, [expiresAt])

  const kept = result.total_findings - result.applied
  const byCategory = categoryOrder
    .map((category) => ({ category, count: result.by_category[category] ?? 0 }))
    .filter((row) => row.count > 0)
  const minutes = expiresAt ? minutesLeft(expiresAt, now) : null

  return (
    <div className={styles.screen}>
      <header className={styles.head}>
        <h1>Документ обработан</h1>
        <dl className={styles.files}>
          <dt>Исходный файл</dt>
          <dd>{originalName}</dd>
          <dt>Результат</dt>
          <dd>{result.filename}</dd>
        </dl>
      </header>

      <dl className={styles.stats}>
        <div className={styles.stat}>
          <dt>Найдено вхождений</dt>
          <dd>{result.total_findings}</dd>
        </div>
        <div className={styles.stat}>
          <dt>Подтверждено замен</dt>
          <dd>{result.applied}</dd>
        </div>
        <div className={styles.stat}>
          <dt>Оставлено без изменений</dt>
          <dd>{kept}</dd>
        </div>
      </dl>

      {byCategory.length > 0 && (
        <section>
          <h2 className={styles.subhead}>Замены по категориям</h2>
          <ul className={styles.categories}>
            {byCategory.map(({ category, count }) => (
              <li key={category}>
                <CategoryTag category={category} />
                <span className={styles.dots} aria-hidden="true" />
                <span className={styles.categoryCount}>{count}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {error && <Alert tone="error">{error}</Alert>}

      <div className={styles.actions}>
        <Button variant="primary" onClick={onDownload} loading={downloading} disabled={deleting}>
          Скачать документ
        </Button>
        <Button variant="danger" onClick={onRestart} loading={deleting} disabled={downloading}>
          Удалить файлы и начать заново
        </Button>
      </div>

      <p className={styles.note}>
        Исходный файл не изменён.{' '}
        {minutes !== null
          ? `Файлы будут удалены с сервера автоматически через ${minutes} мин.`
          : 'Файлы будут удалены с сервера автоматически.'}
      </p>
    </div>
  )
}
