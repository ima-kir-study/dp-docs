import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { Alert } from '../../components/Alert/Alert'
import { Button } from '../../components/Button/Button'
import { mergeDictionary, parsePhrases, validateDictionaryFile } from '../../lib/dictionary'
import { fileExtension, formatSize, validateFile } from '../../lib/files'
import styles from './UploadScreen.module.css'

interface UploadScreenProps {
  file: File | null
  dictionary: string
  loading: boolean
  error: string | null
  onFileChange: (file: File | null) => void
  onDictionaryChange: (value: string) => void
  onSubmit: () => void
  onCancel: () => void
}

export function UploadScreen({
  file,
  dictionary,
  loading,
  error,
  onFileChange,
  onDictionaryChange,
  onSubmit,
  onCancel,
}: UploadScreenProps) {
  const [fileError, setFileError] = useState<string | null>(null)
  const [dragOver, setDragOver] = useState(false)
  const [dictionaryError, setDictionaryError] = useState<string | null>(null)
  const dictionaryInputRef = useRef<HTMLInputElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const dictionaryId = useId()
  const hintId = useId()

  function pick(next: File | undefined) {
    if (!next) return
    const problem = validateFile(next)
    setFileError(problem)
    onFileChange(problem ? null : next)
  }

  function clear() {
    setFileError(null)
    onFileChange(null)
    if (inputRef.current) inputRef.current.value = ''
  }

  const dropHandler = useRef<(file: File | undefined) => void>(() => {})
  useEffect(() => {
    dropHandler.current = (next) => {
      if (!loading) pick(next)
    }
  })

  useEffect(() => {
    let depth = 0
    const hasFiles = (event: globalThis.DragEvent) => event.dataTransfer?.types.includes('Files') ?? false

    function onEnter(event: globalThis.DragEvent) {
      if (!hasFiles(event)) return
      depth += 1
      setDragOver(true)
    }
    function onLeave(event: globalThis.DragEvent) {
      if (!hasFiles(event)) return
      depth = Math.max(0, depth - 1)
      if (depth === 0) setDragOver(false)
    }
    function onOver(event: globalThis.DragEvent) {
      if (hasFiles(event)) event.preventDefault()
    }
    function onDrop(event: globalThis.DragEvent) {
      if (!hasFiles(event)) return
      event.preventDefault()
      depth = 0
      setDragOver(false)
      dropHandler.current(event.dataTransfer?.files[0])
    }

    window.addEventListener('dragenter', onEnter)
    window.addEventListener('dragleave', onLeave)
    window.addEventListener('dragover', onOver)
    window.addEventListener('drop', onDrop)
    return () => {
      window.removeEventListener('dragenter', onEnter)
      window.removeEventListener('dragleave', onLeave)
      window.removeEventListener('dragover', onOver)
      window.removeEventListener('drop', onDrop)
    }
  }, [])

  async function loadDictionary(next: File | undefined) {
    if (dictionaryInputRef.current) dictionaryInputRef.current.value = ''
    if (!next) return
    const problem = validateDictionaryFile(next)
    if (problem) {
      setDictionaryError(problem)
      return
    }
    try {
      onDictionaryChange(mergeDictionary(dictionary, await next.text()))
      setDictionaryError(null)
    } catch {
      setDictionaryError('Не удалось прочитать файл словаря')
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (file && !loading) onSubmit()
  }

  const phrases = parsePhrases(dictionary).length
  const shownError = fileError ?? error

  return (
    <div className={styles.grid}>
      {dragOver && (
        <div className={styles.overlay} aria-hidden="true">
          <div className={styles.overlayBox}>
            <span className={styles.overlayTitle}>Отпустите файл, чтобы загрузить</span>
            <span className={styles.dropHint}>TXT, DOCX или PDF до 10 МБ</span>
          </div>
        </div>
      )}
      <form className={styles.form} onSubmit={handleSubmit} noValidate>
        <div className={styles.intro}>
          <h1>Загрузка документа</h1>
          <p className={styles.lead}>
            Сервис найдёт email, телефоны, ФИО, пароли, токены и фразы из вашего словаря. Ничего
            не заменяется без вашего подтверждения.
          </p>
        </div>

        {file ? (
          <div className={styles.fileRow}>
            <span className={styles.ext}>{fileExtension(file.name) || '—'}</span>
            <div className={styles.fileMeta}>
              <span className={styles.fileName}>{file.name}</span>
              <span className={styles.fileSize}>{formatSize(file.size)}</span>
            </div>
            <Button variant="ghost" size="sm" onClick={clear} disabled={loading}>
              Убрать
            </Button>
          </div>
        ) : (
          <label
            className={styles.drop}
            data-active={dragOver || undefined}
          >
            <input
              ref={inputRef}
              type="file"
              accept=".txt,.docx,.pdf"
              className="visually-hidden"
              aria-describedby={hintId}
              onChange={(event) => pick(event.target.files?.[0])}
            />
            <span className={styles.dropTitle}>
              Перетащите файл сюда или <span className={styles.link}>выберите на компьютере</span>
            </span>
            <span className={styles.dropHint} id={hintId}>
              TXT, DOCX или PDF до 10 МБ
            </span>
          </label>
        )}

        {shownError && <Alert tone="error">{shownError}</Alert>}

        <div className={styles.field}>
          <div className={styles.fieldHead}>
            <label htmlFor={dictionaryId}>Словарь чувствительных фраз</label>
            <div className={styles.fieldTools}>
              <span className={styles.counter}>{phrases > 0 ? `${phrases} шт.` : 'необязательно'}</span>
              <Button size="sm" variant="ghost" onClick={() => dictionaryInputRef.current?.click()} disabled={loading}>
                Загрузить из .txt
              </Button>
              <input
                ref={dictionaryInputRef}
                type="file"
                accept=".txt,text/plain"
                className="visually-hidden"
                tabIndex={-1}
                aria-label="Файл словаря"
                onChange={(event) => loadDictionary(event.target.files?.[0])}
              />
            </div>
          </div>
          <textarea
            id={dictionaryId}
            className={styles.textarea}
            rows={5}
            value={dictionary}
            onChange={(event) => onDictionaryChange(event.target.value)}
            placeholder={'Север-42\nПроект «Маяк»'}
            spellCheck={false}
          />
          <span className={styles.help}>
            Одна фраза на строку. Ищется точное совпадение, замена — <code>[CONFIDENTIAL]</code>.
          </span>
          {dictionaryError && <Alert tone="error">{dictionaryError}</Alert>}
        </div>

        <div className={styles.actions}>
          <Button type="submit" variant="primary" disabled={!file} loading={loading}>
            {loading ? 'Ищем совпадения…' : 'Найти чувствительные данные'}
          </Button>
          {loading && (
            <Button variant="ghost" onClick={onCancel}>
              Отменить
            </Button>
          )}
        </div>
      </form>

      <aside className={styles.aside}>
        <section className={styles.panel}>
          <h2>Поддерживаемые файлы</h2>
          <dl className={styles.specs}>
            <dt>TXT</dt>
            <dd>в кодировке UTF-8</dd>
            <dt>DOCX</dt>
            <dd>основной текст и простые таблицы</dd>
            <dt>PDF</dt>
            <dd>с текстовым слоем, до 20 страниц</dd>
            <dt>Размер</dt>
            <dd>до 10 МБ, один файл</dd>
          </dl>
        </section>

        <section className={styles.panel}>
          <h2>Ограничения</h2>
          <ul className={styles.limits}>
            <li>Сканы и текст на изображениях не распознаются.</li>
            <li>Документы с паролем не поддерживаются.</li>
            <li>
              В DOCX не обрабатываются колонтитулы, комментарии, исправления, текстовые поля и
              метаданные.
            </li>
            <li>
              Поиск идёт по заданным правилам. Отсутствие находок не значит, что в документе нет
              чувствительных данных.
            </li>
          </ul>
        </section>
      </aside>
    </div>
  )
}
