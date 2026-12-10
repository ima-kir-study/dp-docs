import { useRef, useState } from 'react'
import { ApiError, api, errorMessage, type AnalyzeResponse, type MaskResponse } from './api'
import { Layout, type Step } from './components/Layout/Layout'
import { saveBlob } from './lib/download'
import { ResultScreen } from './screens/Result/ResultScreen'
import { ReviewScreen } from './screens/Review/ReviewScreen'
import { UploadScreen } from './screens/Upload/UploadScreen'

type Pending = 'analyze' | 'mask' | 'download' | 'delete' | null

function isAbort(error: unknown) {
  return error instanceof DOMException && error.name === 'AbortError'
}

function isGone(error: unknown) {
  return error instanceof ApiError && (error.status === 404 || error.status === 410)
}

export function App() {
  const [step, setStep] = useState<Step>('upload')
  const [file, setFile] = useState<File | null>(null)
  const [dictionary, setDictionary] = useState('')
  const [analysis, setAnalysis] = useState<AnalyzeResponse | null>(null)
  const [result, setResult] = useState<MaskResponse | null>(null)
  const [pending, setPending] = useState<Pending>(null)
  const [error, setError] = useState<string | null>(null)
  const analyzeController = useRef<AbortController | null>(null)

  async function run(kind: Exclude<Pending, null>, action: () => Promise<void>) {
    setPending(kind)
    setError(null)
    try {
      await action()
    } catch (e) {
      if (!isAbort(e)) setError(errorMessage(e))
    } finally {
      setPending(null)
    }
  }

  function analyze() {
    if (!file) return
    const controller = new AbortController()
    analyzeController.current = controller
    run('analyze', async () => {
      const response = await api.analyze(file, dictionary, controller.signal)
      if (controller.signal.aborted) return
      setAnalysis(response)
      setStep('review')
    })
  }

  function cancelAnalyze() {
    analyzeController.current?.abort()
    analyzeController.current = null
  }

  function backToUpload() {
    if (analysis) api.remove(analysis.document_id).catch(() => undefined)
    setAnalysis(null)
    setResult(null)
    setError(null)
    setStep('upload')
  }

  function confirm(selectedIds: string[]) {
    if (!analysis) return
    run('mask', async () => {
      setResult(await api.mask(analysis.document_id, selectedIds))
      setStep('result')
    })
  }

  function download() {
    if (!result) return
    run('download', async () => {
      const downloaded = await api.download(result.document_id)
      saveBlob(downloaded.blob, downloaded.filename ?? result.filename)
    })
  }

  function restart() {
    if (!analysis) return
    run('delete', async () => {
      try {
        await api.remove(analysis.document_id)
      } catch (e) {
        if (!isGone(e)) throw e
      }
      setAnalysis(null)
      setResult(null)
      setFile(null)
      setDictionary('')
      setStep('upload')
    })
  }

  return (
    <Layout step={step}>
      {step === 'upload' && (
        <UploadScreen
          file={file}
          dictionary={dictionary}
          loading={pending === 'analyze'}
          error={error}
          onFileChange={(next) => {
            setFile(next)
            setError(null)
          }}
          onDictionaryChange={setDictionary}
          onSubmit={analyze}
          onCancel={cancelAnalyze}
        />
      )}
      {step === 'review' && analysis && (
        <ReviewScreen
          key={analysis.document_id}
          analysis={analysis}
          loading={pending === 'mask'}
          error={error}
          onBack={backToUpload}
          onConfirm={confirm}
        />
      )}
      {step === 'result' && analysis && result && (
        <ResultScreen
          originalName={analysis.filename}
          result={result}
          expiresAt={analysis.expires_at}
          downloading={pending === 'download'}
          deleting={pending === 'delete'}
          error={error}
          onDownload={download}
          onRestart={restart}
        />
      )}
    </Layout>
  )
}
