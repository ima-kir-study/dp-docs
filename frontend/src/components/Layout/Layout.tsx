import { useEffect, useRef, type ReactNode } from 'react'
import styles from './Layout.module.css'

export type Step = 'upload' | 'review' | 'result'

const steps: { id: Step; title: string }[] = [
  { id: 'upload', title: 'Загрузка' },
  { id: 'review', title: 'Проверка' },
  { id: 'result', title: 'Результат' },
]

interface LayoutProps {
  step: Step
  children: ReactNode
}

export function Layout({ step, children }: LayoutProps) {
  const current = steps.findIndex((s) => s.id === step)
  const mainRef = useRef<HTMLElement>(null)
  const firstRender = useRef(true)

  useEffect(() => {
    document.title = `${steps[current].title} — DPdocs`
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    window.scrollTo({ top: 0 })
    const heading = mainRef.current?.querySelector('h1')
    if (heading) {
      heading.setAttribute('tabindex', '-1')
      heading.focus({ preventScroll: true })
    }
  }, [current])

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.inner}>
          <div className={styles.brand}>
            <span className={styles.logo}>DPdocs</span>
            <span className={styles.tagline}>обезличивание документов</span>
          </div>
          <nav aria-label="Этапы">
            <ol className={styles.steps}>
              {steps.map((s, i) => (
                <li
                  key={s.id}
                  className={styles.step}
                  data-state={i < current ? 'done' : i === current ? 'current' : 'next'}
                  aria-current={i === current ? 'step' : undefined}
                >
                  <span className={styles.stepNum}>{String(i + 1).padStart(2, '0')}</span>
                  <span className={styles.stepTitle}>{s.title}</span>
                </li>
              ))}
            </ol>
          </nav>
        </div>
      </header>
      <main className={styles.main} ref={mainRef}>
        <div className={styles.inner}>{children}</div>
      </main>
      <footer className={styles.footer}>
        <div className={styles.inner}>
          Учебный прототип. Используйте только синтетические документы.
        </div>
      </footer>
    </div>
  )
}
