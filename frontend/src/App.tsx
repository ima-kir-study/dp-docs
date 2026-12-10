import { useState } from 'react'
import { api, errorMessage, type AnalyzeResponse } from './api'
import { Layout, type Step } from './components/Layout/Layout'
import { UploadScreen } from './screens/Upload/UploadScreen'

export function App() {
  const [step, setStep] = useState<Step>('upload')
  const [file, setFile] = useState<File | null>(null)
  const [dictionary, setDictionary] = useState('')
  const [analysis, setAnalysis] = useState<AnalyzeResponse | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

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
      {step === 'review' && analysis && <h1>{analysis.filename}</h1>}
    </Layout>
  )
}
