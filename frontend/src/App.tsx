import { useState } from 'react'
import { api, errorMessage, type AnalyzeResponse, type MaskResponse } from './api'
import { Layout, type Step } from './components/Layout/Layout'
import { ReviewScreen } from './screens/Review/ReviewScreen'
import { UploadScreen } from './screens/Upload/UploadScreen'

export function App() {
  const [step, setStep] = useState<Step>('upload')
  const [file, setFile] = useState<File | null>(null)
  const [dictionary, setDictionary] = useState('')
  const [analysis, setAnalysis] = useState<AnalyzeResponse | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<MaskResponse | null>(null)

  async function analyze() {
    if (!file) return
    setBusy(true)
    setError(null)
    try {
      setAnalysis(await api.analyze(file, dictionary))
      setStep('review')
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  async function backToUpload() {
    if (analysis) api.remove(analysis.document_id).catch(() => undefined)
    setAnalysis(null)
    setResult(null)
    setError(null)
    setStep('upload')
  }

  async function confirm(selectedIds: string[]) {
    if (!analysis) return
    setBusy(true)
    setError(null)
    try {
      setResult(await api.mask(analysis.document_id, selectedIds))
      setStep('result')
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Layout step={step}>
      {step === 'upload' && (
        <UploadScreen
          file={file}
          dictionary={dictionary}
          loading={busy}
          error={error}
          onFileChange={(next) => {
            setFile(next)
            setError(null)
          }}
          onDictionaryChange={setDictionary}
          onSubmit={analyze}
        />
      )}
      {step === 'review' && analysis && (
        <ReviewScreen
          key={analysis.document_id}
          analysis={analysis}
          loading={busy}
          error={error}
          onBack={backToUpload}
          onConfirm={confirm}
        />
      )}
      {step === 'result' && result && <h1>{result.filename}</h1>}
    </Layout>
  )
}
